# FlowPilot

FlowPilot is a subscription SaaS that audits public websites on a schedule and turns the results into prioritised, AI-assisted recommendations.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png">
  <img src="docs/images/home-light.png" alt="FlowPilot home page with a preview of the websites page">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img src="docs/images/dashboard-light.png" alt="FlowPilot dashboard with the plan, its limits and the newest websites">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/report-dark.png">
  <img src="docs/images/report-light.png" alt="Audit report with the overall score, four category scores and AI recommendations that compare the current search result with the suggested one">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/admin-dark.png">
  <img src="docs/images/admin-light.png" alt="Admin overview with revenue, new users and audits of the last 30 days, users by plan and the state of the service">
</picture>

## Status

The project is built in phases, and this README describes only what works today.

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Foundation | Both applications, design system, error handling, tests | Done |
| 2. Authentication | Accounts, rotating refresh sessions, roles, dashboard layout | Done |
| 3. Billing | Free, Pro and Business plans, simulated checkout, webhooks | Done |
| 4. Audits | Websites, SSRF-safe crawler, transparent scoring, scheduled jobs, reports | Done |
| 5. AI recommendations | An action plan with finished texts for each page, checked by our own code, and the points it is worth | Done |
| 6. Admin area | Trends and charts, control over users, plans, websites and audits, activity log | Done |
| 7. Hardening | Content Security Policy, isolated audits, browser tests, CI, deployment guide | Done |

Details are in the [roadmap](docs/IMPLEMENTATION_ROADMAP.md).

## Architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js]
  Next -->|"/api/v1 rewrite"| API[Express API]
  API --> DB[(MongoDB)]
  Worker[Audit worker] --> DB
  Worker --> Sites[Public websites]
  Worker --> AI["Gemini API"]
```

The browser only talks to one origin, so cookies stay first-party and CORS is not needed. Audits run in a separate worker process, so a slow website cannot slow down the API.

## Where to look first

| Topic | File |
| --- | --- |
| Request pipeline: security headers, rate limit, logging, errors | [backend/src/app.ts](backend/src/app.ts) |
| Startup and graceful shutdown | [backend/src/server.ts](backend/src/server.ts) |
| One error format, with internal details never exposed | [backend/src/middleware/errorHandler.ts](backend/src/middleware/errorHandler.ts) |
| Environment validation that never prints secret values | [backend/src/config/env.ts](backend/src/config/env.ts) |
| Refresh token rotation and reuse detection | [backend/src/modules/auth/refresh-session.service.ts](backend/src/modules/auth/refresh-session.service.ts) |
| Authentication tests against a real database | [backend/tests/auth.test.ts](backend/tests/auth.test.ts) |
| API errors mapped to user messages and form fields | [frontend/src/lib/apiError.ts](frontend/src/lib/apiError.ts) |
| Session renewal shared by simultaneous requests | [frontend/src/lib/apiClient.ts](frontend/src/lib/apiClient.ts) |
| Route protection and safe return after sign-in | [frontend/src/proxy.ts](frontend/src/proxy.ts), [loginRedirect.ts](frontend/src/lib/loginRedirect.ts) |
| Design tokens, both themes and the rules for using them | [frontend/src/styles/variables.css](frontend/src/styles/variables.css), [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) |
| Plan limits, defined once and checked in one service | [backend/src/modules/subscriptions/plans.ts](backend/src/modules/subscriptions/plans.ts), [entitlement.service.ts](backend/src/modules/subscriptions/entitlement.service.ts) |
| Payments that count once, whichever report arrives first | [backend/src/modules/payments/payment.service.ts](backend/src/modules/payments/payment.service.ts), [payments.test.ts](backend/tests/payments.test.ts) |
| Plan limits that hold when requests race and when a plan expires | [backend/src/modules/websites/website-limits.service.ts](backend/src/modules/websites/website-limits.service.ts), [websites.test.ts](backend/tests/websites.test.ts) |
| Simulated payment gateway with signed messages | [backend/src/integrations/payments/simulated-gateway.ts](backend/src/integrations/payments/simulated-gateway.ts) |
| Audit report: scores, problems grouped over the pages, live progress | [frontend/src/features/audits](frontend/src/features/audits) |
| AI answers that are checked, sent back once with their mistakes, and only then saved | [ask-ai.ts](backend/src/modules/recommendations/ask-ai.ts), [check-fix.ts](backend/src/modules/recommendations/check-fix.ts), [recommendations.test.ts](backend/tests/recommendations.test.ts) |
| Admin rights asked from the database on every request | [authenticate.ts](backend/src/middleware/authenticate.ts), [change-user.service.ts](backend/src/modules/admin/change-user.service.ts), [admin.test.ts](backend/tests/admin.test.ts) |
| Admin panel: trends, filters in the address, one dialog for all actions | [frontend/src/features/admin](frontend/src/features/admin) |
| Strict Content Security Policy with a nonce for every answer | [proxy.ts](frontend/src/proxy.ts), [contentSecurityPolicy.ts](frontend/src/lib/contentSecurityPolicy.ts) |
| Hostile pages that cannot stop the worker | [crawl-isolated.ts](backend/src/modules/audits/engine/crawl-isolated.ts), [crawl-isolated.test.ts](backend/tests/crawl-isolated.test.ts) |
| Browser tests from sign-up to the finished audit | [frontend/e2e](frontend/e2e) |
| Accessible form components | [frontend/src/components/ui/form.tsx](frontend/src/components/ui/form.tsx) |
| Why each choice was made | [DECISIONS.md](DECISIONS.md) |

## Technology

| Area     | Choice                                                                                       |
| -------- | -------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, React Hook Form, Yup |
| Backend  | Node.js, Express 5, TypeScript (ESM), Mongoose 9, Zod, Pino                                  |
| Database | MongoDB                                                                                      |
| Testing  | Vitest, Testing Library, Supertest, Playwright, mongodb-memory-server-core                      |

Audits use Agenda for jobs, Axios for requests and Cheerio for reading HTML.

## Prerequisites

- Node.js 22.13 or later
- Yarn 1.22.22, selected automatically by Corepack (`corepack enable`)
- MongoDB: nothing to install for local development, see below. On Windows the bundled server needs the [Microsoft Visual C++ Redistributable (x64)](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist)

## Setup

Run every command from the main folder. This installs both applications:

```bash
yarn setup
```

Then create the environment files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Set `JWT_ACCESS_SECRET`, `PAYMENT_KEY_SECRET` and `PAYMENT_WEBHOOK_SECRET` in `backend/.env`, each to its own random value:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

For the AI recommendations, create a free key at [Google AI Studio](https://aistudio.google.com/apikey) and set `GEMINI_API_KEY`. Without it, everything else works.

The other example values work for local development. Both applications validate their environment on startup and name any variable that is missing or invalid.

### Database

Choose one:

- **Bundled local database.** `yarn db:local` runs a real MongoDB on port 27017 and keeps its data in `backend/.data`. The first run downloads the MongoDB binary (about 900 MB on Windows) into `~/.cache/mongodb-binaries`, and `yarn test` reuses it.
- **MongoDB Atlas.** The faster choice if the download above takes too long. Set `MONGODB_URI` in `backend/.env` to the connection string of a free cluster. Add your IP address to its access list. A home connection gets a new address from time to time, so if the API suddenly cannot connect, add the current one.
- **Your own server.** It must be a replica set, because payments use transactions.

Tests use the bundled database unless `TEST_MONGODB_URI` is set. Its database name must end in `_test`, because every run empties it.

If `yarn db:local` or `yarn test` stops with exit code `3221225781`, the Visual C++ Redistributable is missing or outdated.

## Running

```bash
yarn dev
```

This starts the website on http://localhost:3000, the API on http://localhost:4000/api/v1 and the audit worker. Lines in the output start with `[web]`, `[api]` or `[worker]`, and Ctrl+C stops them all. If you use the bundled database, run `yarn db:local` in a second terminal first.

The footer of the home page shows live API and database status.

Before building for production, set `SITE_URL` in `frontend/.env.local` to the public address. The sitemap, `robots.txt`, canonical addresses and shared links use it.

| Command | Purpose |
| --- | --- |
| `yarn setup` | Install the dependencies of both applications |
| `yarn dev` | Run the website, the API and the worker with automatic reload |
| `yarn build` | Build both for production |
| `yarn start` | Run all production builds |
| `yarn seed` | Create the demo accounts |
| `yarn db:local` | Run the bundled database |
| `yarn start:backend` | Run only the API and the worker, for a host that has the website elsewhere |
| `yarn verify` | Run every check in both applications |
| `yarn e2e` | Run the browser tests |

Each part can also be run on its own: `yarn dev` in `backend/` or `frontend/`, and `yarn dev:worker` in `backend/`.

## Quality checks

`yarn verify` in the main folder checks both applications. Inside `backend/` or `frontend/` these scripts are available:

| Command             | Purpose                      |
| ------------------- | ---------------------------- |
| `yarn verify`       | Everything below, in order   |
| `yarn type-check`   | TypeScript in strict mode    |
| `yarn lint`         | ESLint, warnings fail        |
| `yarn format-check` | Prettier (`yarn format` fixes) |
| `yarn test`         | Vitest                       |

### Browser tests

`yarn e2e` builds the website, starts everything on ports 3100 and 4100 with a database of its own, and drives the installed Chrome. `E2E_BROWSER=msedge` takes Edge instead. Two tests look up real addresses and one of them audits `example.com`, so they need the internet.

`yarn dev` can keep running. The production build is replaced by one for the tests, so run `yarn build` again before `yarn start`.

The same checks are described in [ci.yml](.github/workflows/ci.yml) for GitHub Actions.

## Demo account

Set `SEED_PASSWORD` in `backend/.env`, then run `yarn seed`. It creates or resets two accounts with that password:

| Email | Role |
| --- | --- |
| `demo@flowpilot.test` | User |
| `admin@flowpilot.test` | Admin |

Sign in at http://localhost:3000/login. The admin sees the admin pages in the sidebar, below the normal ones. The script refuses to run in production.

Payments are simulated: any account can buy a plan on the billing page, and no money moves. The checkout can also simulate a declined payment.

No email is sent. After using "Forgot password?", copy the reset link from the backend log.

## Documentation

- [CONTRIBUTING.md](CONTRIBUTING.md): branches, commits and pull requests
- [DECISIONS.md](DECISIONS.md): why things are the way they are
- [SECURITY.md](SECURITY.md): security model and known limitations
- [System architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [API design](docs/API_DESIGN.md)
- [Authentication flow](docs/AUTHENTICATION_FLOW.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Background jobs](docs/BACKGROUND_JOBS.md)
- [Website audit engine](docs/WEBSITE_AUDIT_ENGINE.md)
- [AI integration](docs/AI_INTEGRATION.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md)
