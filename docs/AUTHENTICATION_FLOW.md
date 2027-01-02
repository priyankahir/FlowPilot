# Authentication flow

**Status: built.**

## Tokens

| Token | Form | Lifetime | Cookie path |
| --- | --- | --- | --- |
| Access (`fp_access`) | Signed JWT with the user id | 15 minutes | `/` |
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

1. `frontend/src/proxy.ts` runs before a page is rendered. Without an access cookie, `/dashboard` and `/admin` redirect to `/login?next=…`. With one, `/login` and `/register` redirect to `/dashboard`. It checks only that the cookie exists.
2. `CurrentUserProvider` loads the user from the API and shows a page only when that succeeds. If the session has ended it goes to the sign-in page and remembers the current one; if the API is unreachable it offers a retry instead.
3. `RoleGuard` leads a user away from pages of another role, with a short message. It never shows them.
4. After signing in, `next` is followed only if it is a page under `/dashboard` or `/admin`, so a crafted link cannot lead to another website. If the page belongs to another role, the user gets their own page instead.

One table in `frontend/src/features/auth/roleAreas.ts` says which pages belong to one role. The guard, the sidebar and the sign-in form all read it:

| Pages | Role | Everybody else goes to |
| --- | --- | --- |
| `/admin` and everything below | Admin | `/dashboard` |
| `/dashboard/billing` and everything below | User | `/admin/plans`, because admins need no plan |

**Changing the account.** Signing out forgets the page, because the next person on this computer can be somebody else. The browser asks for the account again when its window gets the focus and after every 401 or 403. So another account, a removed role or an ended session also takes effect in tabs that were open before.

These steps are for navigation. The API checks every request itself.

## Other flows

- **Logout** revokes the session and clears both cookies.
- **Forgot password** always gives the same response. If the account exists, a single-use link valid for 30 minutes is created and older links stop working. Brevo sends it by email. Without a key for Brevo, the link is written to the log in development.
- **Reset password** deletes the token, changes the password and revokes every session in one transaction.
- **Invitation:** an admin adds a user and gets a single-use link valid for 24 hours. It opens the same page as a reset, where the user chooses the first password. The account cannot sign in before that.
- **Change password** needs the current password, revokes every session and starts a new one for the current device.
- **Deactivated users** cannot sign in or refresh, so access ends within 15 minutes.
