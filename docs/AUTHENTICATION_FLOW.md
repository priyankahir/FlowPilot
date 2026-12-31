# Authentication flow

**Status: the API is built. The sign-in pages are next.**

## Tokens

| Token | Form | Lifetime | Cookie path |
| --- | --- | --- | --- |
| Access (`fp_access`) | Signed JWT with user id and role | 15 minutes | `/` |
| Refresh (`fp_refresh`) | Session id and a random 256-bit secret. Only the SHA-256 hash of the secret is stored | 7 days, renewed on every refresh | `/api/v1/auth` |

Both cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production. JavaScript never sees either token. A fast hash is suitable for the refresh secret because it is random; passwords use bcrypt.

## Sign-in and refresh

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant D as MongoDB
  B->>A: POST /auth/login
  A->>D: Check password, create session
  A-->>B: Access and refresh cookies
  B->>A: Request with expired access token
  A-->>B: 401
  B->>A: POST /auth/refresh
  A->>D: Replace the token hash if it still matches
  A-->>B: New cookies
  B->>A: Repeat the original request
```

## Rotation and reuse

Each sign-in has one session document. A refresh replaces its token hash with a single conditional update, so of several simultaneous requests exactly one succeeds.

| Presented token | Result |
| --- | --- |
| Current | New cookies |
| Session unknown, expired or revoked | 401, cookies cleared |
| Replaced less than 10 seconds ago | 409 `REFRESH_CONFLICT`, session kept |
| Any other token for the session | Treated as theft: session revoked, 401 |

The 409 exists because two browser tabs can refresh at the same moment, which looks like reuse. The client should repeat its request with the cookies the other tab received.

## Other flows

- **Logout** revokes the session and clears both cookies.
- **Forgot password** always gives the same response. If the account exists, a single-use link valid for 30 minutes is created and older links stop working. In development the link is written to the log.
- **Reset password** deletes the token, changes the password and revokes every session in one transaction.
- **Deactivated users** cannot sign in or refresh, so access ends within 15 minutes.
