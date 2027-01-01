# Decisions

Each entry is marked **Built** (in the code today) or **Planned** (agreed design, not yet implemented).

## Platform

### Next.js and Express as separate applications (Built)

Audits take many seconds and run on a schedule, so the backend needs a long-lived process that request-scoped Next.js handlers do not provide. Express owns all business logic; Next.js owns rendering. The cost is two deployments.

### Same-origin API through a Next.js rewrite (Built)

The browser calls `/api/v1/*` on the frontend and Next.js forwards it to Express. Cookies stay first-party and CORS is not needed. The cost is one extra hop, and the API origin is fixed when the frontend is built.

### MongoDB and Agenda (Built)

An audit report is a nested document that is written once and read whole, which suits MongoDB. Agenda stores jobs in the same database, so no Redis is required. Its throughput is lower than a Redis queue; see [Scaling](#scaling-to-10000-users-planned).

### ES modules on the backend (Built)

Agenda 6 is published only as ES modules. Its MongoDB backend accepts driver versions 6 and 7, which matches the driver used by Mongoose 9.

### TypeScript 6.0 and ESLint 9 (Built)

Newer majors exist, but `typescript-eslint` and `eslint-config-next` currently support TypeScript below 6.1, and the React lint plugin used by Next.js targets ESLint 9. ESLint 9 no longer receives updates, so both should move to 10 as soon as `eslint-config-next` supports it.

### Local MongoDB through mongodb-memory-server-core (Built)

Tests and `yarn db:local` run a real MongoDB server without a manual installation. Setting `TEST_MONGODB_URI` runs the tests against another server instead; its database name must end in `_test`, because the tests empty it. The `-core` package is used because the standard one downloads a large binary during every `yarn install`, including in CI jobs that never need it.

### jsdom 29 (Built)

Later versions require Node.js 24.15, which is newer than the minimum this project declares.

### Startup fails without a database (Built)

The API exits with a clear message if MongoDB is unreachable at startup, instead of serving requests that cannot succeed. If the database drops later, the process stays up, the driver reconnects, and `/health` returns 503.

### Dropdown from react-multiselect-ui (Built)

Its single-choice mode gives a searchable list that works with keyboard and screen readers. `components/ui/select.tsx` is the only file that knows the package, so it can be replaced in one place. The wrapper also covers what version 2.1.0 lacks: types, a connection to labels and error messages, and search by label. The version is pinned exactly, because the package is young and has a single maintainer. It brings its own copies of Radix Popover, cmdk and tailwind-merge, which adds about 34 KB (compressed) to the pages that use it.

### Long keep-alive between Next.js and the API (Built)

Next.js reuses its connections to the API. Node.js closes idle ones after 5 seconds by default, so a request sent at that moment failed when the website was busy. The API now keeps them open for 65 seconds.

## Frontend design (Built)

Several patterns are adapted from an earlier Next.js project: design tokens, `class-variance-authority` variants, a view component paired with a `useX` hook, and TanStack Query hooks in `*.service.ts` files. The look is FlowPilot's own. Its rules are in [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

| Choice | Reason |
| --- | --- |
| Midnight navy and electric blue, defined only as tokens in `variables.css` | The whole theme changes in one file |
| Each colour has one meaning: blue can be clicked, cyan informs, green, amber and red are states | A page can be understood at a glance |
| Filled buttons use a deeper blue than the primary colour in dark mode | White text on the lighter blue reaches only 3.7:1; WCAG AA asks for 4.5:1 |
| Glass only on what floats: header, menus, dialogs, tooltips, toasts | It shows that the page goes on behind them. Cards stay solid, so text on them is easy to read |
| Dashboard pages follow the width of their container, not of the window | The sidebar can be collapsed, so the window does not say how much room a page has |
| The sidebar state is an attribute on `<html>`, set by a small inline script | The server cannot know the choice. Reading it later would move the page after it has appeared |
| `features/` folders | Domain code stays together and route files stay thin |
| Server-only `API_ORIGIN` | The browser never needs the backend address |
| The home and pricing pages get the plans on the server | Search engines read the prices in the HTML, and the page shows them without a loading state |
| Visitors cause no API request on the home page | The server sees that there is no session cookie, so the code that talks to the API is not needed |
| Each page gives only its title and description; the layout derives the canonical address and the sharing data | No page can forget them |
| `dark:` follows the theme class | Keeps utilities in step with the theme switch |
| Plain English strings, no i18n library | Only one language is required |

## Authentication (Built)

Access and refresh tokens both live in HTTP-only cookies. The refresh token is random, stored as a hash, and replaced on every use.

**One document per sign-in.** The token hash is replaced in place instead of inserting a new document for every refresh. Rotation is then one atomic update with no transaction, and the session id inside the token still lets any old token be traced and rejected. The cost is that only the latest replacement is remembered.

**Origin check instead of CSRF tokens.** The frontend and API share one origin, so comparing the `Origin` header is enough and needs no extra state. API tools must send the header themselves.

**The access cookie outlives its token.** Next.js cannot see the refresh cookie, because it is limited to the API's auth path. If the access cookie ended with its token, every visitor returning after 15 minutes would be sent to sign in although the session could be renewed.

Details: [AUTHENTICATION_FLOW.md](docs/AUTHENTICATION_FLOW.md).

## Payments (Built)

**A simulated gateway instead of Razorpay.** Razorpay asked for business verification before the account could be used, which was not possible for this project. The simulation follows the same steps as Razorpay's Orders API (order, checkout, signed callback, signed webhook) behind one interface, so the real gateway can replace it. The checkout states clearly that no money moves. The webhook is a real HTTP request to the API's own endpoint, so it passes the same signature check as one from outside.

**One order, one period.** Each order buys 30 days. There is no recurring charge, so renewal is manual, which the interface states. Buying the current plan again adds 30 days to it. Buying a higher plan starts its 30 days today, and the remaining days of the old plan are not carried over or credited. The checkout says so before payment.

**One open order per user.** Starting an order for another plan cancels the open one. Otherwise someone could open a Pro order, upgrade to Business and then pay the old order. A partial unique index keeps the rule when requests race.

**Webhook synchronisation.** The browser callback and the webhook can arrive in either order, or only one may arrive. Both call the same idempotent activation function, which moves a payment from `created` to `paid` with one conditional update. The payment, the plan and the webhook event are saved in one transaction. If anything fails, nothing is saved and the next delivery starts again. Webhook event ids are stored under a unique index.

## Plans and downgrades (Built)

**One source for limits (Built).** Limits are defined once in `plans.ts`, and one entitlement service answers every plan question: website limit, minimum interval, AI access and job priority. The pricing page describes the limits it receives from the API, so it cannot promise anything else.

**Expiry without a job (Built).** A subscription counts only until its end date, which is compared on every check. An expired plan therefore loses its benefits at once, even if no background job runs.

**Downgrades are immediate (Built).** Business to Pro keeps the remaining days. Moving to Free ends the paid plan. Nothing is refunded, and the interface says so before the user confirms.

**Prices (Built).** The brief sets the limits but not the prices. ₹999 for Pro and ₹2,999 for Business are example values.

**Excess websites (Built).** When a plan allows fewer websites than are active, the oldest stay active and the rest are paused. Nothing is deleted. Intervals shorter than the plan allows are raised to its minimum. An upgrade resumes what a lower plan paused, but not what the user paused.

**Limits are applied when websites are used, not when the plan changes (Built).** Plans change in four ways: payment, webhook, downgrade and expiry, and expiry is not an event. One function compares the stored websites with the plan in force and corrects them. It runs whenever websites are read, and by the audit dispatcher.

**The user decides which websites to keep (Built).** A paused website remembers the plan that paused it and resumes by itself only on a higher plan. A place that becomes free on the same plan stays free, so pausing one website and resuming another works as expected.

**Adding counts every website, resuming counts active ones (Built).** Otherwise a Free user could collect any number of paused websites.

**A website's address cannot change (Built).** Its audits belong to that address. The same address with `http`, `https` or `www` counts as one website.

## Audits and jobs (Built)

**Scoring.** Every check has a fixed weight and a documented rule, so a score can be explained line by line. See [WEBSITE_AUDIT_ENGINE.md](docs/WEBSITE_AUDIT_ENGINE.md).

**Scheduling.** `nextAuditAt` on the website is the source of truth. A dispatcher job runs every minute and queues one Agenda job per due website. One recurring Agenda job per website was rejected because every plan change would have to rewrite stored jobs, and the two could drift apart.

**The plan interval also counts for manual audits.** Otherwise "audit now" would be a way around the limit. After a failed audit the wait is only five minutes, because its owner got nothing for it. Deleting a website and adding it again does start a new audit at once; this is accepted, since it also deletes the history.

**Runs are numbered by attempt.** The number decides which worker owns a run. A worker that was believed lost and returns late cannot overwrite the result of the next one.

**Our own loop follows redirects.** HTTP libraries would follow them without the address check, so every step is a request of its own.

**Races between requests of one user (Built).** Changes that depend on a limit run in a transaction that first updates the user's document. MongoDB lets only one such transaction proceed, so two simultaneous requests cannot both take the last place.

**Idempotency.** Unique indexes, not application checks, guarantee one active run per website and one run per scheduled slot. See [BACKGROUND_JOBS.md](docs/BACKGROUND_JOBS.md).

## AI recommendations (Built)

**Provider.** Gemini, because it has a free tier and keeps its answers to a JSON Schema. It sits behind a small interface, so another service needs one file. It is called with Axios, because one request does not justify an SDK.

**Model.** `gemini-3.5-flash-lite`. It has no announced end date, and the larger model that we tried was overloaded or took about 15 seconds.

**A small model with strict checks.** Language models cannot count characters and sometimes write broken code. So our code checks every suggested text with the limits of the audit itself, parses structured data and robots.txt, and sends the mistakes back once. In our trials one round was almost always enough. What is still wrong is left out.

**Points from the audit, not from the AI.** A model would invent a number. It only names the checks that a change solves, and the scoring of the audit calculates the gain.

**One correction, three other versions.** Both cost a request, so both have a limit.

**Marks start again with each audit.** If the next audit still finds the problem, it was not solved, whatever was marked.

**State apart from the audit.** The recommendations have their own document, attempts and errors. It is created in the transaction that saves the report, so neither can exist without the other.

**Reuse.** An hourly audit of an unchanged website would pay 24 times a day for the same answer. A hash of the problems, titles and descriptions finds the earlier one.

See [AI_INTEGRATION.md](docs/AI_INTEGRATION.md).

## Admin area (Built)

**The role is not in the token.** A token is valid for 15 minutes, and a removed admin would keep their rights for that time. Admin requests are rare, so one more database query costs nothing that matters.

**Nobody changes their own access.** There is always one admin left this way, without counting admins. Changes by the same admin wait for each other, and so does a change of two admins to each other.

**Deactivate, not delete.** The account can come back with its websites and payments. Until then it gets no scheduled audits, because nobody can read them.

**One layout for both roles.** An admin is also a user with websites and a plan. They see all pages in one sidebar and do not have to change between two areas. What an admin may do is decided by the API, never by the sidebar.

**No access to private results.** Admins can pause a website and start an audit, which support needs. They cannot open reports, sign in as a user or delete anything.

**A plan from an admin is not a payment.** It changes the subscription only, so the revenue stays what was paid. The days count from today and replace the old ones, which makes the result of the form predictable.

**An activity log in the database.** Log files are deleted after some time and only developers read them. Entries keep the plan or the name of the website as it was, because both can change later.

**A chart without a library.** Two charts of 30 days need about 200 lines of SVG and CSS. A library would be the largest part of the page.

## Hardening (Built)

**A nonce instead of `unsafe-inline`.** FlowPilot shows text from websites of strangers and from an AI, so a strict policy is worth its price: pages are rendered on request and cannot be cached by a CDN. They hold no data and render in milliseconds, and the links of the sidebar load them ahead.

**A process for every audit.** A newer parser would not have helped, because deep nesting alone is slow. A limit from outside covers the parser, `robots.txt` and whatever is found next. A thread was tried first, but one that ran out of memory ended the whole worker. Starting a process costs about a second, which nobody waits for.

**Few browser tests.** Rules and edge cases are tested in the API and the components, where a test takes milliseconds. The browser covers what only it can show: the whole way from the form to the worker and back, the cookies and the policy. They use the browser that is installed, and a database of their own.

**API and worker in one service, where hosting is free.** They stay two processes, so nothing in the code knows about it.

## Scaling to 10,000 users (Planned)

Illustrative load: 10,000 users with 1,000 on Business, each with five websites audited every 15 minutes, is 480,000 audits a day, or about 5.6 per second. At 10 seconds per audit that needs roughly 56 running at once.

**First expected bottleneck: audit worker concurrency.** Workers run in their own process, so more can be added without touching the API.

Next steps, in order:

1. Add worker processes.
2. Limit report growth with a retention period per plan.
3. Move rate-limit counters to a shared store once the API runs on more than one instance.
4. Replace Agenda with a Redis-backed queue if database polling becomes the limit.

## Mocked services

**Payments.** `simulated-gateway.ts` takes the place of a payment provider. Replacing it needs an object with the same three functions (create an order, check a confirmation, read a webhook), the provider's checkout window in `Checkout.tsx`, and the removal of `/payments/simulated-checkout`. A real provider also repeats failed webhooks; the simulation sends each one once.

**Email.** No email is sent. In development the password reset link is written to the log. In production an error is logged without the link, so password reset needs a real provider in `email.service.ts` before deployment.

## Deviations from the brief

- Module files are named `health.service.ts` rather than `service.ts`, so files are distinguishable in search and editor tabs.
- Stack packages that nothing uses yet are not installed.
- There is no `app/api/` directory, because Express serves the whole API.
- The project root is the existing `FlowPilot` folder rather than a nested `flowpilot/`.
