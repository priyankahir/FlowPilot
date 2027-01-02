# System architecture

```mermaid
flowchart LR
  Browser -->|"pages and /api/v1"| Next[Next.js]
  Next -->|rewrite| API[Express API]
  API -->|orders| Gateway["Razorpay, or a simulation"]
  Gateway -->|signed webhook| API
  API --> DB[(MongoDB)]
  API -->|questions| AI["Gemini API"]
  Worker[Audit worker] --> DB
  Worker --> Sites[Public websites]
  Worker -->|recommendations| AI
```

The website, the API, the worker and the database exist today. Razorpay takes the payments in test mode. Without its keys, a simulation inside the API does, and reports them through the same signed webhook. Gemini writes the recommendations and answers questions about a report. It is optional.

## Processes

| Process | Responsibility |
| --- | --- |
| Next.js | Rendering, navigation guards, forwarding API calls |
| API | Validation, authorisation, business rules, queueing work, and passing on the answers of the AI while they are written |
| Worker | Planning and running audits, and asking the AI for recommendations. Same codebase as the API with its own entry point, so a slow audit cannot slow down a request |

## Backend layers

`routes → middleware → controller → service → model`

- **Routes** declare paths and middleware.
- **Controllers** translate between HTTP and services. They contain no business rules.
- **Services** hold business rules and know nothing about Express.
- **Models** define schemas and indexes.
- **Integrations** wrap external systems behind an interface owned by FlowPilot.

A module calls another module through its service, never through its model.

```text
backend/
├── scripts/                Local MongoDB, demo accounts and the server for the browser tests
├── src/
│   ├── config/             Environment and logger
│   ├── constants/          Error codes
│   ├── database/           Connection and health probe
│   ├── integrations/       External systems: email, payments and the AI
│   ├── middleware/         Authentication, validation, rate limiting, errors
│   ├── jobs/               Job queue and its definitions
│   ├── modules/            One folder per domain: auth, users, subscriptions, payments, websites, audits, recommendations, assistant, admin, health
│   ├── utils/              AppError, response bodies, event streams, pagination, random tokens, processes with limits
│   ├── routes.ts           Mounts modules under /api/v1
│   ├── app.ts              Builds the Express app, without side effects
│   └── server.ts           Startup and graceful shutdown
└── tests/
```

## Frontend structure

The browser tests are in `frontend/e2e`.

```text
frontend/src/
├── app/            Routes, layouts and error pages
├── components/
│   ├── ui/         Design-system primitives
│   ├── common/     Shared application components
│   ├── layout/     Frames of the public pages and the dashboard, navigation
│   └── feedback/   Toasts and full-page messages
├── features/       One folder per domain: views, hooks, API calls, schemas
├── config/         Environment validation
├── constants/      Route paths, query keys
├── hooks/          Shared hooks
├── lib/            API client, event streams, error mapping, sign-in redirects
├── proxy.ts        Content Security Policy, redirects for signed-out and signed-in visitors
├── providers/      Query, theme and tooltip providers
├── styles/         Design tokens, motion and the look of two packages
└── types/          API contracts
```

State has one home each: server data in TanStack Query, form state in React Hook Form, filters in the address. No other state is shared between pages, so there is no store.

## Routes

| Area | Paths |
| --- | --- |
| Public | `/`, `/pricing`, `/login`, `/register`, `/forgot-password`, `/reset-password` |
| Dashboard | `/dashboard`, `/dashboard/websites`, `/dashboard/websites/new`, `/dashboard/websites/[websiteId]`, `/dashboard/websites/[websiteId]/audits/[auditId]`, `/dashboard/billing`, `/dashboard/billing/checkout`, `/dashboard/settings` |
| Admin | `/admin`, `/admin/users`, `/admin/users/[userId]`, `/admin/plans`, `/admin/websites`, `/admin/audits`, `/admin/payments`, `/admin/activity` |

`proxy.ts`, the Next.js 16 name for middleware, redirects signed-out visitors. `roleAreas.ts` says which pages belong to one role only, and `RoleGuard` leads everybody else to their own pages. The API remains the authority on access.
