# Deployment

FlowPilot needs three things: a host for the website, a host for the API and the worker, and a MongoDB replica set. This guide uses the free plans of Vercel, Render and MongoDB Atlas. Any other host for Node.js works the same way.

**Status.** The production builds, the start commands and the settings below were run on a local computer in production mode. The project has not been deployed to these services yet.

```mermaid
flowchart LR
  Browser --> Vercel["Vercel: website"]
  Vercel -->|"/api/v1 rewrite"| Render["Render: API and worker"]
  Render --> Atlas[("MongoDB Atlas")]
```

The browser only knows the address of the website. That keeps the cookies first-party, and CORS is not needed.

## Before you start

- **Payments run in test mode.** Everybody who signs up can take a paid plan without paying.
- **No email is sent.** In production the reset link is not written to the log either, so a forgotten password cannot be reset until [email.service.ts](../backend/src/integrations/email/email.service.ts) uses a real provider.
- **The free plan of Render sleeps** after 15 minutes without a visitor, and then the worker sleeps too. Audits that became due in the meantime run after the next visit, which itself waits about a minute. For audits that are always on time, use a paid instance.
- **The free plan of Vercel** is for personal, non-commercial projects.

## 1. Database

1. Create a free cluster in MongoDB Atlas. It is a replica set already, which the transactions need.
2. Create a database user with a generated password and the role `readWrite` on the database `flowpilot` only.
3. Allow the addresses of the API host under **Network Access**. Render lists its outbound addresses in the dashboard of the service.

## 2. API and worker

Create a **Web Service** from the repository.

| Setting | Value |
| --- | --- |
| Root directory | Empty, the main folder |
| Build command | `yarn install --production=false && yarn --cwd backend install --production=false && yarn --cwd backend build` |
| Start command | `yarn start:backend` |
| Health check path | `/api/v1/health` |

`yarn start:backend` runs both processes in one service, because free plans have no separate workers. If one of them stops, the other one stops too, and the host starts both again. Where a worker service is available, run `yarn --cwd backend start` and `yarn --cwd backend start:worker` in two services.

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | The connection string, with `/flowpilot` as the database |
| `FRONTEND_ORIGIN` | The address of the website, such as `https://flowpilot.vercel.app` |
| `JWT_ACCESS_SECRET`, `PAYMENT_KEY_SECRET`, `PAYMENT_WEBHOOK_SECRET` | Three new random values, not those of your computer |
| `TRUST_PROXY_HOPS` | See [below](#the-number-of-proxies) |
| `AUDIT_CONCURRENCY` | `1` on an instance with 512 MB |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Optional, test keys. Without them, payments are simulated |
| `RAZORPAY_WEBHOOK_SECRET` | See [the webhook](#4-the-webhook-of-razorpay) |
| `GEMINI_API_KEY` | Optional. Without it there are no recommendations and no answers to questions |

The host sets `PORT`. If a variable is missing or wrong, the service stops and names it in the log.

## 3. Website

Import the same repository in Vercel.

| Setting | Value |
| --- | --- |
| Root directory | `frontend` |
| Framework | Next.js, with the default commands |
| `API_ORIGIN` | The address of the API service, without a path |
| `SITE_URL` | The public address of the website |

Both are read while the website is built, so build it again after changing one. With an `https` address in `SITE_URL`, browsers are also told to use HTTPS only.

If the address of the website was not known in step 2, set `FRONTEND_ORIGIN` now. Until both match, every sign-in is refused with 403.

## 4. The webhook of Razorpay

Only with Razorpay keys. Without the webhook, a plan starts only if the browser comes back after the payment.

1. Create a random secret: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
2. In the Razorpay dashboard, in test mode, open **Account & Settings > Webhooks** and add a webhook.
3. URL: the address of the API service with `/api/v1/payments/webhook`. Secret: the one from step 1. Events: `payment.captured` and `payment.failed`.
4. Set `RAZORPAY_WEBHOOK_SECRET` to the same secret and start the API again.

The delivery list of the webhook shows the status 200 after a test payment.

## The number of proxies

Rate limits count requests for each visitor, so the API must know their address. `TRUST_PROXY_HOPS` says how many servers in front of it add to `X-Forwarded-For`. It depends on the hosts, so measure it:

1. Start with `1`.
2. Open `/api/v1/health` of the website on a computer, several times, and look at the response header `RateLimit`. The number after `r=` goes down.
3. Open it once on a phone with mobile data. If its count starts from the top, the value is right.
4. If both share one count, the API sees a proxy instead of the visitor. Add one and try again.

Do not set it higher than needed. Then visitors could invent an address for every request and would have no limit.

## The first admin

`yarn seed` refuses to run in production. Sign up on the website, then change `role` of this account from `user` to `admin` in the `users` collection with Atlas or Compass. It applies to the next request. From then on, admins add others under **Users** in the admin panel.

## Accounts for reviewers

Use passwords that you use nowhere else:

1. A **test user**, who signs up on the live website. Take the Business plan at the checkout. With Razorpay keys, pay with the test card that the page shows, otherwise with one click. Add two real websites, so that reports and recommendations are there from the start.
2. An **admin** of their own, added under **Users**, if reviewers should see the admin panel. Admins can change every account, so deactivate this one after the review.

Send the passwords with the submission. Do not write them into the repository.

## Checklist

- [ ] `/api/v1/health` of the website answers with `"database":"up"`.
- [ ] Signing up works, and the cookies are marked `Secure` and `HttpOnly`.
- [ ] A new website gets its first report within about two minutes.
- [ ] An answer of Ask AI appears piece by piece. If it comes all at once, a proxy in between collects it first.
- [ ] `/robots.txt` and `/sitemap.xml` name the public address.
- [ ] The rate limit counts two visitors apart.
