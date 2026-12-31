# Authentication flow

**Status: design for Phase 2.**

## Tokens

| Token | Form | Lifetime | Cookie path |
| --- | --- | --- | --- |
| Access | Signed JWT with user id and role | 15 minutes | `/` |
| Refresh | Random 256-bit value, stored as a SHA-256 hash | 7 days | `/api/v1/auth` |

Both cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production. JavaScript never sees either token. A fast hash is suitable for the refresh token because it is random; passwords use bcrypt.

## Sign-in and refresh

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant D as MongoDB
  B->>A: POST /auth/login
  A->>D: Check password, create session family
  A-->>B: Access and refresh cookies
  B->>A: Request with expired access token
  A-->>B: 401
  B->>A: POST /auth/refresh
  A->>D: Mark old token rotated, insert new token
  A-->>B: New cookies
  B->>A: Repeat the original request
```

## Rotation and reuse

1. Hash the presented token and find its session.
2. Unknown, expired or revoked: answer 401 and clear the cookies.
3. Current: mark it rotated with one conditional update and issue a successor in the same family.
4. Already rotated: treat it as theft and revoke the whole family.

Two browser tabs can refresh at the same moment, which looks like reuse. The frontend shares a single refresh between requests. In addition, a token rotated less than 10 seconds ago gets a 409 without revoking the family, and the client repeats its request with the cookies the other tab received.

## Other flows

- **Logout** revokes the session family and clears both cookies.
- **Forgot password** always gives the same response. If the account exists, a single-use link valid for 30 minutes is created. In development it is written to the log.
- **Reset password** consumes the token, changes the password and revokes every session in one transaction.
- **Deactivated users** cannot refresh, so access ends within 15 minutes. Admin routes also check the database on each request.
