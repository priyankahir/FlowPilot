# Implementation roadmap

A phase is finished when its checks pass, its behaviour is verified in the running application, and its documentation is updated.

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Foundation | Both applications, design tokens, error handling, tests, documentation | Done |
| 2. Authentication | Users, sessions, password reset, route protection, dashboard layout, demo seed | Done |
| 3. Billing | Plans, entitlement service, checkout, webhooks, downgrade rules | Done |
| 4. Audits | Websites, SSRF-safe fetching, crawler, scoring, worker, scheduling, audit history and report pages | Done |
| 5. AI | Action plan with checked texts for each page, points, progress, other versions, retry. Ask AI: questions about a report, answered live | Done |
| 6. Admin area | Trends, users with plan and access, websites, audits, payments, activity log | Done |
| 7. Hardening | Content Security Policy, isolated audits, browser tests, CI | Done |
| 8. Deployment | [Live](https://flowpilot-audits.vercel.app) on Vercel, Render and MongoDB Atlas | Done |

Billing comes before audits because website limits and audit intervals depend on the plan.

## Needed from outside the code

| Phase | Item |
| --- | --- |
| 2 | Optional: a free key of Brevo. Without it the password reset link goes to the log |
| 3 | Optional: free test keys of Razorpay. Without them payments are simulated, see [DECISIONS.md](../DECISIONS.md) |
| 5 | Optional: a free Gemini API key. Without it only the recommendations and the answers are missing |
| 8 | Accounts at Vercel, Render and MongoDB Atlas. Free plans are enough |
