# Security

**Built** controls exist in the code today. **Planned** controls are requirements for the phase that introduces the feature.

## Built

| Control | Where |
| --- | --- |
| Environment validated at startup; errors name variables, never values | `backend/src/config/env.ts` |
| Security headers | Helmet on the API, `next.config.ts` on the frontend |
| Global rate limit per IP | `backend/src/middleware/rateLimiter.ts` |
| JSON bodies limited to 100 KB | `backend/src/app.ts` |
| Body validation that drops unknown fields | `backend/src/middleware/validateRequest.ts` |
| Unexpected errors logged, generic message returned | `backend/src/middleware/errorHandler.ts` |
| Request logs hold method, path and status only, never headers or query strings | `backend/src/app.ts` |
| `.env` files ignored; only templates are tracked | `.gitignore` |

## Planned

### Passwords and sessions

- bcrypt with a cost of 12. Passwords over 72 bytes are rejected, because bcrypt ignores the rest.
- Login and forgot-password give the same answer whether or not an account exists.
- Refresh and password-reset tokens are random 256-bit values stored as SHA-256 hashes. Reset tokens are single-use and expire after 30 minutes.
- A password reset revokes every session.

### Cookies and CSRF

- `HttpOnly`, `SameSite=Lax`, and `Secure` in production. The refresh cookie is limited to `/api/v1/auth`.
- State-changing requests must carry an `Origin` that matches the frontend. The payment webhook is exempt because it uses a signature instead of cookies.

### Authorisation and ownership

- Express checks roles and ownership on every request. Route protection in Next.js is only for navigation.
- Queries include the owner: `findOne({ _id, userId })`. Another user's resource returns 404, so its existence is not revealed.
- Plan limits are enforced in backend services.

### Rate limiting

Stricter limits on login, registration, password reset and manual audits, by IP and by account.

### SSRF

The audit engine fetches addresses supplied by users, which makes this the highest-risk feature.

- Only HTTP and HTTPS on their default ports, with no credentials in the URL.
- Every resolved address must be public. Loopback, private, link-local (including cloud metadata), carrier-grade NAT, multicast and reserved ranges are rejected, for IPv4, IPv6 and IPv4-mapped IPv6.
- The connection uses the address that was checked, so DNS cannot change between check and use.
- Redirects are followed manually and every destination is checked again.
- Time, size and redirect limits apply to each request.

### Webhooks

The HMAC signature is verified over the raw body with a constant-time comparison before parsing. Event ids are unique, and the amount and currency are compared with the stored order.

### AI

Page text can contain instructions aimed at the model. It is passed as data, output must match a schema, and results are displayed as plain text.

## Known limitations

- Rate-limit counters are held in memory, so they reset on restart and are not shared between instances.
- `TRUST_PROXY_HOPS` must match the deployment. If clients can reach the API directly while it is 1 or more, they can forge their address and avoid rate limits.
- The frontend does not have a Content Security Policy yet. It is scheduled for hardening, because it depends on the payment script.
