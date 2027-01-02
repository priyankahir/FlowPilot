# Security

Every control on this page exists in the code today. What is missing is listed at the end.

## Controls

| Control | Where |
| --- | --- |
| Environment validated at startup; errors name variables, never values | `backend/src/config/env.ts` |
| Security headers, with HTTPS only where the public address has it | Helmet on the API, `next.config.ts` on the frontend |
| Content Security Policy with a nonce for every answer: no inline script, no `eval`, no scripts of other websites except the payment window, no other frames | `frontend/src/proxy.ts`, `frontend/src/lib/contentSecurityPolicy.ts` |
| Global rate limit per IP | `backend/src/middleware/rateLimiter.ts` |
| JSON bodies limited to 100 KB | `backend/src/app.ts` |
| Body validation that drops unknown fields | `backend/src/middleware/validateRequest.ts` |
| Unexpected errors logged, generic message returned | `backend/src/middleware/errorHandler.ts` |
| Request logs hold method, path and status only, never headers or query strings | `backend/src/app.ts` |
| Passwords hashed with bcrypt, cost 12. Passwords over 72 bytes are rejected because bcrypt ignores the rest | `backend/src/modules/auth/password.ts`, `auth.validation.ts` |
| Tokens only in `HttpOnly`, `SameSite=Lax` cookies, `Secure` in production; the refresh cookie is limited to `/api/v1/auth` | `backend/src/modules/auth/auth.cookies.ts` |
| Refresh tokens stored as hashes and replaced on every use; reuse ends the session | `backend/src/modules/auth/refresh-session.service.ts` |
| Reset links are single-use, expire after 30 minutes and end every session | `backend/src/modules/auth/password-reset.service.ts` |
| Login and forgot-password give the same answer whether or not an account exists | `backend/src/modules/auth/` |
| CSRF: every request other than GET must have the frontend's `Origin`. Only the payment webhook is exempt: it uses a signature, not cookies | `backend/src/middleware/verifyOrigin.ts` |
| Stricter limits for sign-in, registration and password reset per IP, and for failed sign-ins and reset emails per address | `backend/src/middleware/rateLimiter.ts` |
| Sign-in returns only to pages under `/dashboard` and `/admin`, never to another site, and only to pages of the user's role | `frontend/src/lib/loginRedirect.ts`, `frontend/src/features/auth/roleAreas.ts` |
| Without a payment, a user can only lower the plan; the check is part of the database update | `backend/src/modules/subscriptions/subscription.service.ts` |
| Payment confirmations and all webhooks, also those about plan changes, need a valid HMAC-SHA256 signature, compared in constant time; webhooks are checked over the raw body before parsing | `backend/src/integrations/payments/signature.ts`, `razorpay-gateway.ts`, `simulated-gateway.ts` |
| Card details are entered in a frame of Razorpay and never reach FlowPilot. Its script is loaded only when somebody pays, and the policy allows a frame from one address only | `frontend/src/features/billing/razorpay.ts`, `frontend/src/lib/contentSecurityPolicy.ts` |
| Live keys of Razorpay are refused at startup, and the simulated checkout is closed while Razorpay is used | `backend/src/config/env.ts`, `backend/src/modules/payments/payment.service.ts` |
| Prices come from the server, and a webhook's amount and currency must match the stored order | `backend/src/modules/payments/payment.service.ts` |
| A payment counts once, however often it is reported; another user's order is answered with 404 | `backend/src/modules/payments/payment.service.ts` |
| Ownership: website queries always include the user, so another user's website is answered with 404 | `backend/src/modules/websites/website.service.ts` |
| Admin requests ask the database for the role every time, so a removed role ends at once. The token does not contain a role | `backend/src/middleware/authenticate.ts` |
| Nobody can change the access of their own account, so the last admin cannot lock everybody out | `backend/src/modules/admin/change-user.service.ts` |
| What admins change is written to an activity log. For changes of users this happens in the same transaction, so there is no change without an entry | `backend/src/modules/admin/admin-action.service.ts` |
| Admins see on which devices a user is signed in, and can end those sessions. Session ids are not part of the answer | `backend/src/modules/admin/user-admin.service.ts` |
| Deactivating an account ends all of its sessions and its scheduled audits | `backend/src/modules/admin/change-user.service.ts`, `backend/src/modules/audits/dispatch.service.ts` |
| Plan limits are checked by the API in a transaction, so parallel requests cannot exceed them | `backend/src/modules/websites/website-limits.service.ts` |
| Questions to the AI are counted before they are asked, in one conditional update, so parallel requests cannot exceed the daily limit | `backend/src/modules/assistant/daily-limit.ts` |
| Website addresses must be domain names on the default ports, without credentials. IP addresses are refused in every notation | `backend/src/modules/websites/website-url.ts` |
| `.env` files ignored; only templates are tracked | `.gitignore` |

## SSRF

The audit engine fetches addresses supplied by users, which makes this the highest-risk feature. The code is in `network-guard.ts` and `fetch-resource.ts` in `backend/src/modules/audits/engine`.

- When a website is added, the form of its address is checked and one request is made to it. That is not enough, because a domain name can point to another address later. So every request is checked, this one and those of each audit.
- Every resolved address must be public. Loopback, private, link-local (including cloud metadata), carrier-grade NAT, multicast and reserved ranges are rejected, for IPv4, IPv6 and IPv4 inside IPv6.
- The check is the DNS lookup of the connection itself, so DNS cannot change between check and use.
- Redirects are followed one by one and every destination is checked again. Only HTTP and HTTPS on their default ports are allowed.
- Time, size and redirect limits apply to each request. The size counts after decompression.
- Proxies from the environment are ignored, because they would look up the address themselves.

## Pages that attack the parser

A page of 100 KB with thousands of nested elements keeps an HTML parser busy for many seconds, and one of 2 MB for minutes. JavaScript cannot interrupt itself, so one such page would stop the audits of every customer. A long `robots.txt` has the same effect.

Every visit therefore runs in a process of its own, in `crawl-isolated.ts`, with a limit for time and memory. A process that exceeds them is stopped, its audit fails with a clear reason and is not repeated, and the other audits go on. `tests/crawl-isolated.test.ts` tries it with such pages.

## Authorisation

Express checks the role and the ownership on every request. The redirects of the website, for visitors and for pages of another role, are only for orientation: no page contains protected data when the server sends it. Signing out removes all loaded data from the browser's memory, so the next user never sees it.

An admin who adds a user never knows their password. The user chooses it through a link that works once within 24 hours and is stored as a hash only. A new link can be made only while there is no password, so an admin cannot take over an account.

## AI

Page text can contain instructions aimed at the model. It is passed as data, output must match a schema, and results are displayed as text. In our trials the model ignored such an instruction. That is no guarantee, so the limits do not depend on it:

- The model has no tools and no access to the database. It gets only the reports of the user who asks.
- An answer to a question can contain paragraphs, lists, bold words and code. Links, images and HTML stay plain text, so a hostile page cannot use an answer to lead its reader somewhere.
- What users ask is stored with the report and deleted with its website. The admin panel does not show it.

## Known limitations

- Payments run in test mode, so any signed-in user can get a paid plan without paying. Selling needs live keys, which the configuration refuses on purpose, and a way to refund.
- If the browser loses the connection right after a payment at Razorpay, only the webhook can start the plan. On a local computer there is no webhook, because Razorpay needs a public address.
- Registration reveals that an email already has an account. Hiding this needs email verification.
- An access token stays valid until it expires, up to 15 minutes after logout, a password change or a reset. `/users/me` and the admin area check the account itself, so a deactivated user loses them at once.
- Ten failed sign-ins block an email for 15 minutes, so someone can deliberately block another person's sign-in for that time.
- Rate-limit counters are held in memory, so they reset on restart and are not shared between instances.
- `TRUST_PROXY_HOPS` must match the deployment. The live API can also be reached directly at Render, and such a client can forge its address and avoid the limits for each address. The limit of failed sign-ins counts for each email, so it still holds.
- The Content Security Policy allows inline styles, because the charts and the toast package use them. Scripts are strict.
- `yarn audit` reports weaknesses, two of them rated high, in `domutils`, which `cheerio` uses to read HTML. The fixed version does not work with the newest `cheerio`, 1.2.0. They are about pages and feeds that take too much time or memory or are nested too deeply, which the separate process above contains.
- Password reset emails go through Brevo, so Brevo can see the link. Without its key no email is sent in production, and the link is not logged.
