# FlowPilot

FlowPilot is a subscription SaaS that audits public websites on a schedule and turns the results into prioritised, AI-assisted recommendations.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png">
  <img src="docs/images/home-light.png" alt="FlowPilot home page showing live API and database status">
</picture>

## Status

The project is built in phases, and this README describes only what works today.

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Foundation | Both applications, design system, error handling, tests | Done |
| 2. Authentication | Accounts, rotating refresh sessions, roles, dashboard layout | Next |
| 3. Billing | Free, Pro and Business plans with enforced limits | Planned |
| 4. Audits | SSRF-safe crawler, transparent scoring, scheduled jobs | Planned |
| 5. AI recommendations | Validated suggestions from the audit report | Planned |
| 6. Dashboard and admin | Audit history, reports, admin area | Planned |

Details are in the [roadmap](docs/IMPLEMENTATION_ROADMAP.md).

## Architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js]
  Next -->|"/api/v1 rewrite"| API[Express API]
  API --> DB[(MongoDB)]
  Worker["Audit worker (planned)"] --> DB
  Worker --> Sites[Public websites]
  Worker --> AI[AI provider]
```

The browser only talks to one origin, so cookies stay first-party and CORS is not needed. Audits will run in a separate worker process, so a slow website cannot slow down the API.

## Where to look first

| Topic | File |
| --- | --- |
| Request pipeline: security headers, rate limit, logging, errors | [backend/src/app.ts](backend/src/app.ts) |
| Startup and graceful shutdown | [backend/src/server.ts](backend/src/server.ts) |
| One error format, with internal details never exposed | [backend/src/middleware/errorHandler.ts](backend/src/middleware/errorHandler.ts) |
| Environment validation that never prints secret values | [backend/src/config/env.ts](backend/src/config/env.ts) |
| API errors mapped to user messages and form fields | [frontend/src/lib/apiError.ts](frontend/src/lib/apiError.ts) |
| Accessible form components | [frontend/src/components/ui/form.tsx](frontend/src/components/ui/form.tsx) |
| Why each choice was made | [DECISIONS.md](DECISIONS.md) |

## Technology

| Area     | Choice                                                                                       |
| -------- | -------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, React Hook Form, Yup |
| Backend  | Node.js, Express 5, TypeScript (ESM), Mongoose 9, Zod, Pino                                  |
| Database | MongoDB                                                                                      |
| Testing  | Vitest, Testing Library, Supertest, mongodb-memory-server-core                                  |

Agenda, Cheerio, JWT, bcrypt and Zustand are part of the chosen stack. Each is installed in the phase that first uses it.

## Prerequisites

- Node.js 22.13 or later
- Yarn 1.22.22, selected automatically by Corepack (`corepack enable`)
- MongoDB: nothing to install for local development, see below. On Windows the bundled server needs the [Microsoft Visual C++ Redistributable (x64)](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist)

## Setup

Run in `backend/` and in `frontend/`:

```bash
yarn install
```

Then create the environment files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

The example values work for local development as they are. Both applications validate their environment on startup and name any variable that is missing or invalid.

### Database

Choose one:

- **Bundled local database.** `yarn db:local` in `backend/` runs a real MongoDB on port 27017 and keeps its data in `backend/.data`. The first run downloads the MongoDB binary (about 900 MB on Windows) into `~/.cache/mongodb-binaries`, and `yarn test` reuses it.
- **MongoDB Atlas.** Set `MONGODB_URI` in `backend/.env` to the connection string of a free cluster.
- **Your own server.** It must be a replica set, because payment and plan changes will use transactions.

If `yarn db:local` or `yarn test` stops with exit code `3221225781`, the Visual C++ Redistributable is missing or outdated.

## Running

Use three terminals, or two if you use Atlas and skip `yarn db:local`:

| Directory   | Command         | Serves                       |
| ----------- | --------------- | ---------------------------- |
| `backend/`  | `yarn db:local` | MongoDB on port 27017        |
| `backend/`  | `yarn dev`      | http://localhost:4000/api/v1 |
| `frontend/` | `yarn dev`      | http://localhost:3000        |

The home page shows live API and database status. For production, run `yarn build` and `yarn start` in each application.

## Quality checks

Both applications provide the same scripts:

| Command             | Purpose                      |
| ------------------- | ---------------------------- |
| `yarn verify`       | Everything below, in order   |
| `yarn type-check`   | TypeScript in strict mode    |
| `yarn lint`         | ESLint, warnings fail        |
| `yarn format-check` | Prettier (`yarn format` fixes) |
| `yarn test`         | Vitest                       |

## Demo account

Not available yet. A seed script for a demo user and an admin is planned with the authentication phase.

## Documentation

- [CONTRIBUTING.md](CONTRIBUTING.md): branches, commits and pull requests
- [DECISIONS.md](DECISIONS.md): why things are the way they are
- [SECURITY.md](SECURITY.md): security model and known limitations
- [System architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [API design](docs/API_DESIGN.md)
- [Authentication flow](docs/AUTHENTICATION_FLOW.md)
- [Background jobs](docs/BACKGROUND_JOBS.md)
- [Website audit engine](docs/WEBSITE_AUDIT_ENGINE.md)
- [AI integration](docs/AI_INTEGRATION.md)
- [Implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md)
