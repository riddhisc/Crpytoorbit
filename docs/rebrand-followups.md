# Rebrand follow-ups (manual)

The product is now **Orbit Ledger** in user-facing text. These items were deliberately left alone
because changing them in code would break links, deploys, or integrations.

## Do these by hand

- [ ] Rename the GitHub repository (currently `riddhisc/Crpytoorbit`, which has a typo). GitHub
      redirects old URLs, but update the CI badge and links in `README.md` afterwards.
- [ ] Rename the Render service (`crypto-orbit` in `render.yaml`). This changes the public URL, so
      update `CORS_ORIGINS`, bookmarks, and any webhook receivers at the same time.
- [ ] Confirm domain and trademark availability for "Orbit Ledger" before any public launch.
- [ ] Have a qualified tax professional review the tax rules before anyone relies on the estimates.
- [ ] Decide whether the LICENSE copyright holder should be a person or company name rather than a
      product name.

## Left unchanged on purpose

| Item | Why |
| --- | --- |
| Python package name `crypto-orbit` (`pyproject.toml`) and `crypto_orbit.egg-info` in `.dockerignore` | Renaming it breaks `pip install -e .` for existing checkouts and CI caches. |
| npm package name `crypto-orbit-web` | Internal only; no benefit to renaming now. |
| `orbit` CLI command | Required to keep working. |
| Outbound webhook test message `"Crypto Orbit test event"` (`app/routers/webhooks.py`) | It is part of what receivers see. Changing it is an integration-visible change, so it is a separate decision. |
| GitHub URLs containing `Crpytoorbit` in `README.md` | The typo is in the real repository URL; fixing the text would break the links. |

## Added during the redesign

- [ ] Regenerate `docs/openapi.json` and `web/src/api/schema.ts` (`python scripts/export_openapi.py`).
      They were last generated before the new routes were added, and could not be regenerated in the
      authoring environment.
- [ ] Regenerate the README screenshots: `cd web && npm run screenshots`.
- [ ] Decide whether to add cess, surcharge and a loss-offset switch to the tax engine
      (see `docs/tax-rules.md`).

## Password reset email (manual setup)

"Forgot password?" is built, but no email leaves the server until you give it a mail account. Set these
environment variables on Render (service, Environment):

| Variable | Example |
| --- | --- |
| `PUBLIC_BASE_URL` | `https://crypto-orbit.onrender.com` (required: the link in the email is built from it, and no email is sent without it on a secure host) |
| `SMTP_HOST` / `SMTP_PORT` | `smtp-relay.brevo.com` / `587` (STARTTLS) |
| `SMTP_USER` / `SMTP_PASSWORD` | the credentials your mail provider gives you |
| `SMTP_FROM` | `Orbit Ledger <no-reply@your-domain>` |

Stop-gap while there is no mail account: set `PASSWORD_RESET_LOG_LINKS=true`. The reset link is then written
to the Render log (search for `password_reset_link`). Anyone who can read the log can reset any account, so
turn it off once email works. Links last 30 minutes (`PASSWORD_RESET_MINUTES`), work once, and sign the
account out everywhere when used. Migration `0004_password_reset` adds the table.
