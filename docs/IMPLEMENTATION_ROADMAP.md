# Implementation roadmap

A phase is finished when its checks pass, its behaviour is verified in the running application, and its documentation is updated.

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Foundation | Both applications, design tokens, error handling, tests, documentation | Done |
| 2. Authentication | Users, sessions, password reset, route protection, dashboard layout, demo seed | Done |
| 3. Billing | Plans, entitlement service, checkout, webhooks, downgrade rules | In progress: plans, limits, pricing page and downgrades done |
| 4. Audits | Websites, SSRF-safe fetching, crawler, scoring, worker, scheduling | |
| 5. AI recommendations | Provider interface, validated output, retry | |
| 6. Dashboard and admin | Audit history, report views, admin area, marketing page | |
| 7. Hardening | Content Security Policy, end-to-end checks, deployment, final documentation | |

Billing comes before audits because website limits and audit intervals depend on the plan.

## Needed from outside the code

| Phase | Item |
| --- | --- |
| 2 | None. JWT secrets are generated locally and email goes to the log |
| 3 | None. Payments are simulated, see [DECISIONS.md](../DECISIONS.md) |
| 5 | API key from the chosen AI provider |
| 7 | MongoDB Atlas cluster and hosting accounts, if the project will be deployed |
