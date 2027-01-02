# FlowPilot

FlowPilot audits websites on a schedule and shows what to fix first. An AI turns each report into a plan with finished texts and answers questions about it.

**[Open the live demo](https://flowpilot-audits.vercel.app)** · [Decisions](DECISIONS.md) · [Security](SECURITY.md) · [Run it locally](#run-it-locally)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png">
  <img src="docs/images/home-light.png" alt="FlowPilot home page with a preview of the websites page">
</picture>

## Try it

1. [Create an account](https://flowpilot-audits.vercel.app/register). The Free plan starts at once.
2. Open **Billing** and choose **Pro** or **Business**. Payments run in test mode, so no money moves.
3. In the payment window, choose **Cards** and enter the test card below. Then choose **Success** on the page of the test bank.
4. Open **Websites** and add a public website. The first report is ready in about two minutes.
5. Open the report. Create the AI recommendations, or click **Ask AI** and ask a question.

| Test card | Expiry date | CVV |
| --- | --- | --- |
| `4100 2800 0000 1007` | Any date in the future | Any three digits |

Reviewers get ready-made accounts, including one for the admin panel, with the submission. Passwords are not kept in this repository.

## What it does

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/report-dark.png">
        <img src="docs/images/report-light.png" alt="Audit report with the overall score, four category scores and AI recommendations">
      </picture>
      <p><strong>Audit reports.</strong> Scores for SEO, performance, accessibility and technical health, with the most urgent problem first.</p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/assistant-dark.png">
        <img src="docs/images/assistant-light.png" alt="Ask AI next to the report, with two questions and their answers">
      </picture>
      <p><strong>AI.</strong> Finished titles, descriptions and code for each page, and answers that appear while they are written.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
        <img src="docs/images/dashboard-light.png" alt="Dashboard with the plan, its limits and the newest websites">
      </picture>
      <p><strong>Dashboard.</strong> The plan, its limits, all websites and their newest scores. Payments have a PDF receipt.</p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/admin-dark.png">
        <img src="docs/images/admin-light.png" alt="Admin overview with revenue, new users, audits and customers by plan">
      </picture>
      <p><strong>Admin panel.</strong> Revenue, users, plans, audits and payments, with a log of every change.</p>
    </td>
  </tr>
</table>

| Plan | Price for 30 days | Websites | Shortest audit interval | AI |
| --- | --- | --- | --- | --- |
| Free | ₹0 | 1 | 24 hours | No |
| Pro | ₹999 | 10 | 1 hour | Yes |
| Business | ₹2,999 | Unlimited | 15 minutes | Yes, and audits run first |

The server enforces these limits, not only the website.

## How it works

```mermaid
flowchart LR
  Browser --> Next["Website<br/>Next.js on Vercel"]
  Next -->|"/api/v1"| API["API<br/>Express on Render"]
  API --> DB[("MongoDB Atlas")]
  Worker["Audit worker<br/>on Render"] --> DB
  Worker --> Sites["Public websites"]
  API --> AI["Gemini"]
  Worker --> AI
  API <--> Pay["Razorpay<br/>test mode"]
```

1. The browser talks only to the website, which passes API requests on. So the session cookies stay first-party, and JavaScript cannot read them.
2. The API checks the user, the role and the limits of the plan, and saves the work to do in MongoDB.
3. The worker takes each audit that is due, reads up to six pages in a separate process, calculates the scores and saves the report.
4. On paid plans, Gemini writes the recommendations. Our own code checks them before they are saved.
5. A payment starts the plan only after its signature is checked, and counts once, even if it is reported twice.

## Technology

| Area | Choice |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, TanStack Query, React Hook Form |
| Backend | Node.js, Express 5, TypeScript, Mongoose, Zod, Agenda, Axios, Cheerio |
| Services | MongoDB Atlas, Razorpay in test mode, Google Gemini, Brevo |
| Tests | Vitest, Testing Library, Supertest, Playwright |
| Hosting | Vercel and Render, on free plans |

## Run it locally

You need Node.js 22.13 or later, Yarn 1 (`corepack enable`) and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

1. Install everything and create the environment files:

   ```bash
   yarn setup
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env.local
   ```

2. In `backend/.env`, set `MONGODB_URI`, and give `JWT_ACCESS_SECRET`, `PAYMENT_KEY_SECRET` and `PAYMENT_WEBHOOK_SECRET` a random value each. This prints three:

   ```bash
   node -e "for (let i = 0; i < 3; i++) console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

3. Start the website, the API and the worker:

   ```bash
   yarn dev
   ```

Open http://localhost:3000. Without keys for Razorpay, payments are simulated. Without a key for Gemini, only the AI is missing.

The [local development guide](docs/LOCAL_DEVELOPMENT.md) covers a database without Atlas, the optional keys, demo accounts and problems that can occur.

## Tests

| Command | What it runs |
| --- | --- |
| `yarn verify` | Types, lint, formatting and more than 500 tests of both applications |
| `yarn e2e` | 28 browser tests, from the sign-up to the finished audit |

GitHub Actions runs both on every push.

## Where to look first

| Topic | File |
| --- | --- |
| Session tokens that rotate, and the detection of stolen ones | [refresh-session.service.ts](backend/src/modules/auth/refresh-session.service.ts) |
| Payments that count once | [payment.service.ts](backend/src/modules/payments/payment.service.ts), [payments.test.ts](backend/tests/payments.test.ts) |
| Plan limits that hold when requests race | [website-limits.service.ts](backend/src/modules/websites/website-limits.service.ts), [websites.test.ts](backend/tests/websites.test.ts) |
| Hostile pages that cannot stop the worker | [crawl-isolated.ts](backend/src/modules/audits/engine/crawl-isolated.ts), [network-guard.ts](backend/src/modules/audits/engine/network-guard.ts) |
| AI texts that are checked before they are saved | [ask-ai.ts](backend/src/modules/recommendations/ask-ai.ts), [check-fix.ts](backend/src/modules/recommendations/check-fix.ts) |
| Answers of the AI that are shown while they are written | [assistant.service.ts](backend/src/modules/assistant/assistant.service.ts) |
| Session renewal shared by simultaneous requests | [apiClient.ts](frontend/src/lib/apiClient.ts) |
| Pages by role, and a strict Content Security Policy | [proxy.ts](frontend/src/proxy.ts), [contentSecurityPolicy.ts](frontend/src/lib/contentSecurityPolicy.ts) |

## Documentation

| Document | Content |
| --- | --- |
| [DECISIONS.md](DECISIONS.md) | What was built and skipped, the trade-offs and how it would scale |
| [SECURITY.md](SECURITY.md) | The protection in place and the known limitations |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branches, commits and pull requests |
| [Local development](docs/LOCAL_DEVELOPMENT.md) | Setup in detail, commands and demo accounts |
| [Deployment](docs/DEPLOYMENT.md) | How the live version is set up, step by step |
| [System architecture](docs/SYSTEM_ARCHITECTURE.md) | The parts and how they work together |
| [API](docs/API_DESIGN.md), [database](docs/DATABASE_DESIGN.md) | Endpoints, collections and indexes |
| [Authentication](docs/AUTHENTICATION_FLOW.md) | Sign-in, sessions and password reset |
| [Audit engine](docs/WEBSITE_AUDIT_ENGINE.md), [background jobs](docs/BACKGROUND_JOBS.md) | Crawling, scoring and scheduling |
| [AI](docs/AI_INTEGRATION.md) | Prompts, checks and limits |
| [Design system](docs/DESIGN_SYSTEM.md) | Colours, spacing and components |
| [Roadmap](docs/IMPLEMENTATION_ROADMAP.md) | The phases in which it was built |
