# Security

- Untrusted files: size cap, extension and MIME allow-list, row cap, safe filenames, and CSV formula prefixing on export.
- No private keys: the UI says "Public addresses & CSV only". Connectors never ask for secrets. Etherscan uses a public address and an optional key.
- Webhook signing: outbound posts carry `X-Orbit-Signature` (HMAC-SHA256). Receivers should verify it.
- SSRF: webhook URLs must be http(s) and must not resolve to private, loopback, or link-local addresses.
- Accounts: passwords are hashed with scrypt and a per-password salt. The browser holds a random token in an HttpOnly, SameSite=Lax cookie (Secure and `__Host-` prefixed in production); the database stores only a SHA-256 hash of it. Sign-in, sign-up, and account deletion are rate limited, and an unknown email takes as long to reject as a wrong password. Browser requests that change data are rejected when their Origin is another site.
- Isolation: every user-data table has a `user_id`. A database session hook adds the signed-in user's filter to every read and stamps every write, single-row lookups re-check ownership, and hand-written SQL filters explicitly. Idempotency keys and uniqueness rules are per user. Tests in `tests/test_auth.py` cover cross-user reads, writes, jobs, and reset.
- Retention: users can reset or permanently delete their own data. Use Postgres behind the app. Rate limits cover upload and webhook routes. CORS is the configured origin list. Responses send `X-Content-Type-Options`, a frame denial, and a content security policy.
