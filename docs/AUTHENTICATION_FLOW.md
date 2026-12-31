# Authentication flow

**Status: built.**

## Tokens

| Token | Form | Lifetime | Cookie path |
| --- | --- | --- | --- |
| Access (`fp_access`) | Signed JWT with user id and role | 15 minutes | `/` |
| Refresh (`fp_refresh`) | Session id and a random 256-bit secret. Only the SHA-256 hash of the secret is stored | 7 days, renewed on every refresh | `/api/v1/auth` |

The access cookie stays for as long as the session, although the token inside it expires after 15 minutes. This lets the website tell a session worth refreshing from a visitor.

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

The 409 exists because two browser tabs can refresh at the same moment, which looks like reuse.

## In the browser

`frontend/src/lib/apiClient.ts` renews the session, so the rest of the frontend never handles expiry:

1. A request answered with 401 `UNAUTHENTICATED` triggers one refresh, shared by all requests waiting at that moment.
2. After the refresh, each request is repeated once. After a 409 it first waits half a second for the other tab's cookies.
3. If the refresh fails, the caller gets that error. A 401 means the visitor is signed out.

## Protected pages

1. `frontend/src/proxy.ts` runs before a page is rendered. Without an access cookie, `/dashboard` redirects to `/login?next=…`. With one, `/login` and `/register` redirect to `/dashboard`. It checks only that the cookie exists.
2. `CurrentUserProvider` loads the user from the API and shows the dashboard only when that succeeds. If the session is over it goes to the sign-in page; if the API is unreachable it offers a retry instead.
3. After signing in, `next` is followed only if it is a page under `/dashboard`, so a crafted link cannot lead to another website.

These steps are for navigation. The API checks every request itself.

## Other flows

- **Logout** revokes the session and clears both cookies.
- **Forgot password** always gives the same response. If the account exists, a single-use link valid for 30 minutes is created and older links stop working. In development the link is written to the log.
- **Reset password** deletes the token, changes the password and revokes every session in one transaction.
- **Change password** needs the current password, revokes every session and starts a new one for the current device.
- **Deactivated users** cannot sign in or refresh, so access ends within 15 minutes.
