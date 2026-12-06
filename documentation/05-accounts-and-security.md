# 5. Accounts and security

Each person has a private account. Every table that holds user data carries a `user_id`, and the server filters and stamps it in one place, so one user can never read another's rows.

## Account lifecycle

| Step | What happens |
| --- | --- |
| Create account | Email plus password (at least 10 characters). The password is hashed with scrypt and a per-password salt. A session starts immediately. |
| Sign in | Credentials are checked; an unknown email takes as long to reject as a wrong password, so timing does not reveal which emails exist. |
| Session | A random token is sent in an HttpOnly, SameSite=Lax cookie (Secure and `__Host-` prefixed in production). The database stores only its SHA-256 hash. Default lifetime 14 days. |
| Forgot password | A single-use token is emailed. Only its hash is stored. The link expires after 30 minutes and the reply never reveals whether the email has an account. |
| Reset password | Sets the new password, marks the token used, and ends every session for that user. |
| Change password | Needs the current password. Ends the user's other sessions and issues a fresh cookie for this one. Limited to 5 attempts per minute. |
| Profile | Display name and an optional picture. |
| Delete account | Needs the password. Erases the user, their data and their sessions. |

## Reset email delivery

The server tries, in order: Resend over HTTPS (`RESEND_API_KEY` and `MAIL_FROM`), then SMTP, then, only if `PASSWORD_RESET_LOG_LINKS` is on, a link written to the server log. The mailer never raises, so a mail failure cannot break the request. The sign-in config endpoint reports `reset_email_enabled`, and the Forgot password page shows an honest "not set up" notice when it is false.

## Protections in place

- **Per-user isolation.** A database session hook adds the signed-in user's filter to every read and stamps every write. Single-row lookups re-check ownership and hand-written SQL filters explicitly. Idempotency keys are per user. Tests cover cross-user reads, writes, jobs and reset.
- **Cross-site requests.** The cookie is SameSite=Lax, and requests that change data have their `Origin` checked against the site and the allowed origins.
- **Rate limits.** Sign-up and sign-in use `AUTH_RATE_LIMIT` per visitor address; password change is 5 per minute; upload and webhook routes are limited too.
- **Untrusted files.** Size cap, extension and MIME allow-list, row cap, safe filenames, and CSV formula prefixing on export.
- **Profile pictures.** Only PNG, JPEG and WebP, checked by their leading bytes rather than the filename; at most 512 KB; served with `nosniff` and a restrictive content security policy.
- **Webhooks.** Outbound posts carry `X-Orbit-Signature` (HMAC-SHA256). URLs must be http(s) and must not resolve to private, loopback or link-local addresses.
- **Headers.** Responses send `X-Content-Type-Options`, frame denial and a content security policy.
- **No secrets.** The UI states "Public addresses & CSV only". No private keys or exchange API secrets are ever requested.
- **Single-user mode.** With `AUTH_REQUIRED=false`, the account, profile and onboarding endpoints answer 404 because there are no accounts.

## Operations

- **Close sign-ups.** Set `ALLOW_REGISTRATION=false` and restart. Existing users can still sign in.
- **Sign everyone out.** Run `DELETE FROM auth_session;`. Data is untouched.
- **Remove a user.** Ask them to use Settings, Delete my account.

[Back to the documentation index](README.md)
