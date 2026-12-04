"""Sign-in, sessions, and the guarantee that one user never sees another user's data."""

import uuid
from collections.abc import Iterator

import pytest
from app.config import get_settings
from app.db import system_session
from fastapi.testclient import TestClient
from sqlalchemy import text

PASSWORD = "correct horse battery"


@pytest.fixture
def auth_on(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    monkeypatch.setenv("AUTH_REQUIRED", "true")
    monkeypatch.setenv("COOKIE_SECURE", "false")
    monkeypatch.setenv("ALLOW_REGISTRATION", "true")
    get_settings.cache_clear()
    yield


def _browser(client: TestClient) -> TestClient:
    """A separate browser with its own cookie jar, sharing the same app and database."""
    return TestClient(client.app)


def _email() -> str:
    return f"user-{uuid.uuid4().hex[:10]}@example.com"


def _sign_up(browser: TestClient, email: str | None = None) -> str:
    address = email or _email()
    response = browser.post("/api/v1/auth/register", json={"email": address, "password": PASSWORD})
    assert response.status_code == 201, response.text
    return address


def test_single_user_mode_needs_no_sign_in(client: TestClient) -> None:
    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["auth_required"] is False
    assert client.get("/api/v1/summary").status_code == 200


def test_data_routes_reject_anonymous_visitors(client: TestClient, auth_on: None) -> None:
    anonymous = _browser(client)
    for path in ("/api/v1/summary", "/api/v1/ledger", "/api/v1/exceptions", "/api/v1/tax"):
        response = anonymous.get(path)
        assert response.status_code == 401, path
        assert response.json()["error"]["code"] == "UNAUTHORIZED"
    assert anonymous.get("/api/v1/auth/me").status_code == 401
    assert anonymous.get("/health").status_code == 200
    config = anonymous.get("/api/v1/auth/config").json()
    assert config == {"auth_required": True, "allow_registration": True}


def test_register_login_logout(client: TestClient, auth_on: None) -> None:
    browser = _browser(client)
    email = _sign_up(browser)
    assert browser.get("/api/v1/auth/me").json()["email"] == email
    assert browser.get("/api/v1/summary").status_code == 200

    assert browser.post("/api/v1/auth/logout").status_code == 204
    assert browser.get("/api/v1/summary").status_code == 401

    wrong = browser.post(
        "/api/v1/auth/login", json={"email": email, "password": "not the password"}
    )
    unknown = browser.post("/api/v1/auth/login", json={"email": _email(), "password": PASSWORD})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json()["error"]["message"] == unknown.json()["error"]["message"]

    ok = browser.post("/api/v1/auth/login", json={"email": email.upper(), "password": PASSWORD})
    assert ok.status_code == 200
    assert browser.get("/api/v1/summary").status_code == 200


def test_session_cookie_is_httponly_and_token_is_stored_hashed(
    client: TestClient, auth_on: None
) -> None:
    browser = _browser(client)
    response = browser.post("/api/v1/auth/register", json={"email": _email(), "password": PASSWORD})
    header = response.headers["set-cookie"].lower()
    assert "httponly" in header and "samesite=lax" in header
    token = browser.cookies.get("orbit_session")
    assert token
    with system_session() as session:
        stored = session.execute(text("SELECT token_hash FROM auth_session")).scalars().all()
    assert token not in stored
    assert all(len(value) == 64 for value in stored)


def test_credential_rules(client: TestClient, auth_on: None) -> None:
    browser = _browser(client)
    short = browser.post("/api/v1/auth/register", json={"email": _email(), "password": "short"})
    assert short.status_code == 422
    bad_email = browser.post("/api/v1/auth/register", json={"email": "nope", "password": PASSWORD})
    assert bad_email.status_code == 422
    email = _sign_up(browser)
    duplicate = _browser(client).post(
        "/api/v1/auth/register", json={"email": email.upper(), "password": PASSWORD}
    )
    assert duplicate.status_code == 409


def test_registration_can_be_closed(
    client: TestClient, auth_on: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("ALLOW_REGISTRATION", "false")
    get_settings.cache_clear()
    response = _browser(client).post(
        "/api/v1/auth/register", json={"email": _email(), "password": PASSWORD}
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "REGISTRATION_CLOSED"


def test_cross_site_requests_are_blocked(client: TestClient, auth_on: None) -> None:
    browser = _browser(client)
    _sign_up(browser)
    forged = browser.post("/api/v1/reset", headers={"Origin": "https://evil.example"})
    assert forged.status_code == 403
    same_site = browser.post("/api/v1/reset", headers={"Origin": "http://testserver"})
    assert same_site.status_code == 200


def test_users_cannot_see_each_others_data(client: TestClient, auth_on: None) -> None:
    alice, bob = _browser(client), _browser(client)
    _sign_up(alice)
    _sign_up(bob)

    assert alice.post("/api/v1/demo/load").status_code == 200
    alice_ledger = alice.get("/api/v1/ledger").json()["total"]
    assert alice_ledger > 0

    # Bob has nothing, on every read path.
    assert bob.get("/api/v1/ledger").json()["total"] == 0
    assert bob.get("/api/v1/exceptions").json()["total"] == 0
    assert bob.get("/api/v1/summary").json()["total_tx"] == 0
    assert bob.get("/api/v1/tax").json()["assets"] == []
    assert bob.get("/api/v1/audit-log").json()["total"] == 0

    # Bob cannot reach Alice's records by guessing ids.
    alice_exception = alice.get("/api/v1/exceptions?page_size=1").json()["items"][0]["id"]
    assert bob.get(f"/api/v1/exceptions/{alice_exception}").status_code == 404
    patch = bob.patch(
        f"/api/v1/exceptions/{alice_exception}", json={"status": "ignored", "resolution_note": "x"}
    )
    assert patch.status_code == 404
    assert alice.get(f"/api/v1/exceptions/{alice_exception}").json()["status"] == "open"

    # Identical data for both users works: fingerprints are unique per user, not globally.
    assert bob.post("/api/v1/demo/load").status_code == 200
    assert bob.get("/api/v1/ledger").json()["total"] == alice_ledger

    # Erasing one user's desk leaves the other's alone.
    assert alice.post("/api/v1/reset").status_code == 200
    assert alice.get("/api/v1/ledger").json()["total"] == 0
    assert bob.get("/api/v1/ledger").json()["total"] == alice_ledger


def test_jobs_and_idempotency_keys_are_per_user(client: TestClient, auth_on: None) -> None:
    alice, bob = _browser(client), _browser(client)
    _sign_up(alice)
    _sign_up(bob)
    payload = {
        "source": "hook",
        "transactions": [
            {
                "timestamp": "2024-07-01T00:00:00Z",
                "asset": "SOL",
                "quantity": "0.4",
                "kind": "TRANSFER_IN",
                "tx_hash": "0xabc",
            }
        ],
    }
    headers = {"Idempotency-Key": "shared-key"}
    first = alice.post("/api/v1/webhooks/transactions", json=payload, headers=headers)
    second = bob.post("/api/v1/webhooks/transactions", json=payload, headers=headers)
    assert first.status_code == second.status_code == 202
    assert first.json()["job_id"] != second.json()["job_id"]
    assert bob.get(f"/api/v1/imports/{first.json()['job_id']}").status_code == 404


def test_deleting_an_account_removes_its_data(client: TestClient, auth_on: None) -> None:
    browser = _browser(client)
    email = _sign_up(browser)
    browser.post("/api/v1/demo/load")
    with system_session() as session:
        user_id = session.execute(
            text("SELECT id FROM app_user WHERE email = :email"), {"email": email}
        ).scalar_one()
        before = session.execute(
            text("SELECT count(*) FROM canonical_tx WHERE user_id = :id"), {"id": user_id}
        ).scalar_one()
    assert before > 0

    wrong = browser.request("DELETE", "/api/v1/auth/me", json={"password": "not the password"})
    assert wrong.status_code == 401
    assert (
        browser.request("DELETE", "/api/v1/auth/me", json={"password": PASSWORD}).status_code == 204
    )

    with system_session() as session:
        after = session.execute(
            text("SELECT count(*) FROM canonical_tx WHERE user_id = :id"), {"id": user_id}
        ).scalar_one()
        gone = session.execute(
            text("SELECT count(*) FROM app_user WHERE id = :id"), {"id": user_id}
        ).scalar_one()
    assert after == 0 and gone == 0
    assert browser.get("/api/v1/summary").status_code == 401
    login = _browser(client).post("/api/v1/auth/login", json={"email": email, "password": PASSWORD})
    assert login.status_code == 401


def test_password_reset_flow(
    client: TestClient, auth_on: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    sent: list[tuple[str, str]] = []
    monkeypatch.setattr(
        "app.routers.auth.send_reset_email", lambda _settings, to, link: sent.append((to, link))
    )
    browser = _browser(client)
    email = _sign_up(browser)
    assert browser.post("/api/v1/auth/logout").status_code == 204

    asked = browser.post("/api/v1/auth/forgot-password", json={"email": email.upper()})
    assert asked.status_code == 202
    unknown = browser.post("/api/v1/auth/forgot-password", json={"email": _email()})
    assert unknown.status_code == 202 and unknown.json() == asked.json()
    assert len(sent) == 1 and sent[0][0] == email
    token = sent[0][1].split("token=")[1]

    weak = browser.post("/api/v1/auth/reset-password", json={"token": token, "password": "short"})
    assert weak.status_code == 422
    new_password = "a brand new passphrase"
    done = browser.post(
        "/api/v1/auth/reset-password", json={"token": token, "password": new_password}
    )
    assert done.status_code == 204

    reuse = browser.post(
        "/api/v1/auth/reset-password", json={"token": token, "password": "another passphrase"}
    )
    assert reuse.status_code == 400
    assert reuse.json()["error"]["code"] == "INVALID_TOKEN"
    old = browser.post("/api/v1/auth/login", json={"email": email, "password": PASSWORD})
    assert old.status_code == 401
    new = browser.post("/api/v1/auth/login", json={"email": email, "password": new_password})
    assert new.status_code == 200


def test_password_reset_rejects_bad_and_expired_links(
    client: TestClient, auth_on: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    sent: list[str] = []
    monkeypatch.setattr(
        "app.routers.auth.send_reset_email", lambda _settings, _to, link: sent.append(link)
    )
    browser = _browser(client)
    email = _sign_up(browser)
    bogus = browser.post(
        "/api/v1/auth/reset-password", json={"token": "x" * 40, "password": PASSWORD}
    )
    assert bogus.status_code == 400

    browser.post("/api/v1/auth/forgot-password", json={"email": email})
    token = sent[-1].split("token=")[1]
    with system_session() as session:
        session.execute(text("UPDATE password_reset SET expires_at = '2000-01-01 00:00:00'"))
        session.commit()
    expired = browser.post(
        "/api/v1/auth/reset-password", json={"token": token, "password": PASSWORD}
    )
    assert expired.status_code == 400


def test_password_reset_signs_out_other_devices(
    client: TestClient, auth_on: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    sent: list[str] = []
    monkeypatch.setattr(
        "app.routers.auth.send_reset_email", lambda _settings, _to, link: sent.append(link)
    )
    laptop = _browser(client)
    email = _sign_up(laptop)
    assert laptop.get("/api/v1/summary").status_code == 200
    _browser(client).post("/api/v1/auth/forgot-password", json={"email": email})
    token = sent[-1].split("token=")[1]
    _browser(client).post(
        "/api/v1/auth/reset-password", json={"token": token, "password": "a brand new passphrase"}
    )
    assert laptop.get("/api/v1/summary").status_code == 401


def test_reset_request_tidies_used_links_and_expired_sessions(
    client: TestClient, auth_on: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    sent: list[str] = []
    monkeypatch.setattr(
        "app.routers.auth.send_reset_email", lambda _settings, _to, link: sent.append(link)
    )
    old_user = _browser(client)
    email = _sign_up(old_user)
    other = _email()
    _sign_up(_browser(client), other)
    with system_session() as session:
        session.execute(text("UPDATE auth_session SET expires_at = '2000-01-01 00:00:00'"))
        session.commit()

    _browser(client).post("/api/v1/auth/forgot-password", json={"email": email})
    token = sent[-1].split("token=")[1]
    _browser(client).post(
        "/api/v1/auth/reset-password", json={"token": token, "password": "a brand new passphrase"}
    )
    _browser(client).post("/api/v1/auth/forgot-password", json={"email": other})
    with system_session() as session:
        used = session.execute(
            text("SELECT count(*) FROM password_reset WHERE used_at IS NOT NULL")
        ).scalar_one()
    assert used == 0

    # Signing in drops every expired session, not only this person's.
    _browser(client).post("/api/v1/auth/login", json={"email": other, "password": PASSWORD})
    with system_session() as session:
        expired = session.execute(
            text("SELECT count(*) FROM auth_session WHERE expires_at < '2001-01-01 00:00:00'")
        ).scalar_one()
    assert expired == 0


def test_reset_link_address_comes_from_public_base_url(
    client: TestClient, auth_on: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    sent: list[str] = []
    monkeypatch.setattr(
        "app.routers.auth.send_reset_email", lambda _settings, _to, link: sent.append(link)
    )
    email = _sign_up(_browser(client))

    # A secure host with no PUBLIC_BASE_URL must not build the link from the Host header.
    monkeypatch.setenv("COOKIE_SECURE", "true")
    get_settings.cache_clear()
    _browser(client).post(
        "/api/v1/auth/forgot-password", json={"email": email}, headers={"host": "evil.example"}
    )
    assert sent[-1].startswith("/reset-password?token=")

    monkeypatch.setenv("PUBLIC_BASE_URL", "https://orbit.example/")
    get_settings.cache_clear()
    _browser(client).post("/api/v1/auth/forgot-password", json={"email": email})
    assert sent[-1].startswith("https://orbit.example/reset-password?token=")


def test_mailer_refuses_a_link_without_a_site_address(monkeypatch: pytest.MonkeyPatch) -> None:
    import smtplib

    from app.config import Settings
    from app.mailer import send_reset_email

    def boom(*_args: object, **_kwargs: object) -> None:
        raise AssertionError("no email should be sent for a relative link")

    monkeypatch.setattr(smtplib, "SMTP", boom)
    send_reset_email(Settings(smtp_host="smtp.test"), "a@example.com", "/reset-password?token=x")


PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


def test_profile_name_and_avatar(client: TestClient, auth_on: None) -> None:
    browser = _browser(client)
    _sign_up(browser)
    me = browser.get("/api/v1/auth/me").json()
    assert me["display_name"] is None and me["avatar_url"] is None

    named = browser.patch("/api/v1/account/profile", json={"display_name": "  Asha   Rao "})
    assert named.status_code == 200
    assert named.json()["display_name"] == "Asha Rao"
    cleared = browser.patch("/api/v1/account/profile", json={"display_name": "  "})
    assert cleared.json()["display_name"] is None

    assert (
        browser.put("/api/v1/account/avatar", content=b"<svg onload=alert(1)>").status_code == 422
    )
    big = b"\x89PNG\r\n\x1a\n" + b"0" * (512 * 1024)
    assert browser.put("/api/v1/account/avatar", content=big).status_code == 413
    saved = browser.put("/api/v1/account/avatar", content=PNG)
    assert saved.status_code == 200
    url = saved.json()["avatar_url"]
    assert url and url.startswith("/api/v1/account/avatar?v=")
    image = browser.get("/api/v1/account/avatar")
    assert image.status_code == 200 and image.content == PNG
    assert image.headers["content-type"] == "image/png"
    assert image.headers["x-content-type-options"] == "nosniff"

    # Another person's browser cannot see it, and an anonymous one is turned away.
    other = _browser(client)
    assert other.get("/api/v1/account/avatar").status_code == 401
    _sign_up(other)
    assert other.get("/api/v1/account/avatar").status_code == 404

    removed = browser.delete("/api/v1/account/avatar")
    assert removed.json()["avatar_url"] is None
    assert browser.get("/api/v1/account/avatar").status_code == 404


def test_change_password(client: TestClient, auth_on: None) -> None:
    browser = _browser(client)
    email = _sign_up(browser)
    elsewhere = _browser(client)
    assert (
        elsewhere.post(
            "/api/v1/auth/login", json={"email": email, "password": PASSWORD}
        ).status_code
        == 200
    )
    new = "a brand new passphrase"

    wrong = browser.post(
        "/api/v1/account/password", json={"current_password": "nope nope nope", "new_password": new}
    )
    assert wrong.status_code == 401
    same = browser.post(
        "/api/v1/account/password", json={"current_password": PASSWORD, "new_password": PASSWORD}
    )
    assert same.status_code == 422
    short = browser.post(
        "/api/v1/account/password", json={"current_password": PASSWORD, "new_password": "short"}
    )
    assert short.status_code == 422

    done = browser.post(
        "/api/v1/account/password", json={"current_password": PASSWORD, "new_password": new}
    )
    assert done.status_code == 200, done.text
    assert browser.get("/api/v1/auth/me").status_code == 200  # this browser stays signed in
    assert elsewhere.get("/api/v1/auth/me").status_code == 401  # every other one is signed out
    fresh = _browser(client)
    assert (
        fresh.post("/api/v1/auth/login", json={"email": email, "password": PASSWORD}).status_code
        == 401
    )
    assert (
        fresh.post("/api/v1/auth/login", json={"email": email, "password": new}).status_code == 200
    )


def test_account_routes_are_off_in_single_user_mode(client: TestClient) -> None:
    assert client.patch("/api/v1/account/profile", json={"display_name": "x"}).status_code == 404


def test_first_time_tour_is_marked_once(client: TestClient, auth_on: None) -> None:
    browser = _browser(client)
    _sign_up(browser)
    assert browser.get("/api/v1/auth/me").json()["onboarded"] is False
    done = browser.post("/api/v1/account/onboarding")
    assert done.status_code == 200 and done.json()["onboarded"] is True
    assert browser.post("/api/v1/account/onboarding").json()["onboarded"] is True
    assert browser.get("/api/v1/auth/me").json()["onboarded"] is True
    assert _browser(client).post("/api/v1/account/onboarding").status_code == 401


def test_tour_is_not_used_in_single_user_mode(client: TestClient) -> None:
    assert client.get("/api/v1/auth/me").json()["onboarded"] is True
