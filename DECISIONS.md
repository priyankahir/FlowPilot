# Decisions

The first part answers the main questions. The entries after it give the reasons in detail, each marked **Built** (in the code today) or **Planned** (agreed design, not yet implemented).

- [Built and skipped](#built-and-skipped)
- [The three hardest trade-offs](#the-three-hardest-trade-offs)
- [How the critical parts work](#how-the-critical-parts-work): idempotency, token rotation, webhook sync
- [How the score is made](#how-the-score-is-made)
- [Mocked services](#mocked-services) and [changes from the preferred stack](#changes-from-the-preferred-stack)
- [Scaling to 10,000 users and the first bottleneck](#scaling-to-10000-users-planned)

## Built and skipped

**Built.** Accounts with roles, three plans with limits on the server, checkout and webhooks, website audits on a schedule, AI recommendations, answers of the AI to questions about a report, run history, reports and an admin panel.

| Skipped | Why | What it costs |
| --- | --- | --- |
| Payments with real money | They need a verified business. Razorpay runs in test mode, and a simulation takes its place where no keys are set | Nobody can really pay. See [Mocked services](#mocked-services) |
| Sending email | It needs a provider and a verified domain. Only the password reset needs it today | On the live version a forgotten password cannot be reset |
| Email alerts, such as "your score dropped" | They depend on sending email | The owner has to open the dashboard |
| PageSpeed Insights and Core Web Vitals | Optional in the assignment. A made-up result in a report would mislead the owner, so there is no mock | Speed is judged by response time and HTML size only, and the report says so |
| Running the pages in a browser | It needs far more memory than a free host offers | Content that only JavaScript creates is not seen |
| Automatic renewal | It needs the subscriptions of Razorpay, with stored cards and a mandate of the customer | The user buys the next 30 days by hand |

**Tried with real websites.** The results on 1 January 2027, which change when the websites do:

| Website | Pages | Score | Issues |
| --- | --- | --- | --- |
| nodejs.org | 6 | 92 | 9 |
| www.mozilla.org | 6 | 80 | 19 |
| example.com | 1 | 64 | 6 |

## The three hardest trade-offs

**1. A separate process for every audit.** A hostile page of 100 KB can keep an HTML parser busy for minutes, and JavaScript cannot interrupt itself. A worker thread would be lighter, but when it ran out of memory in our test, it took the whole worker down with it. So each audit starts its own process with a limit of time and memory. It costs start-up time and memory per audit, and one strange page can no longer stop the audits of every customer.

**2. Plan limits are applied when websites are used, not when the plan changes.** Changing everything at the moment of a downgrade is easier to follow, but a plan can also simply expire, which is not an event, and a missed event would leave a Free user with 40 active websites. One function compares the websites with the plan in force, whenever they are read and before every scheduled audit. It costs a query each time, and no path can be forgotten. Business with 40 websites that moves to Free keeps the oldest one active. The other 39 are paused, not deleted.

**3. MongoDB as the queue.** Agenda needs no Redis, and the run, the report and the job state live in one database. It costs throughput, because workers ask the database for work, and Agenda alone does not promise that a job runs only once. So the protection against duplicates is in our own data, which also makes a later change to BullMQ smaller.

## How the critical parts work

**Idempotency of audits.** Three rules in the database, not in the code that happens to run:

1. A unique index allows one active run per website, and another one run per scheduled time. Two dispatchers cannot create the same audit.
2. A worker takes a run with one conditional update from `pending` to `processing`, which also raises its attempt number. The same job started twice finds nothing to take.
3. The report, the run and the score are saved in one transaction, only if the attempt number is still the same. After a crash, another worker takes over after five minutes, and the late result of the first one is dropped.

Temporary failures are repeated up to three times, about 1 and 4 minutes later. More in [BACKGROUND_JOBS.md](docs/BACKGROUND_JOBS.md).

**Token rotation.** The access token is a JWT for 15 minutes. The refresh token is a session id with a random secret, and only the hash of the secret is stored. Each refresh replaces the hash with one conditional update, so of two simultaneous requests only one wins. An old token that comes back counts as stolen, and the session ends. The exception is the first 10 seconds, because two tabs can refresh together. Logout revokes the session, and a new password revokes all of them. More in [AUTHENTICATION_FLOW.md](docs/AUTHENTICATION_FLOW.md).

**Webhook sync.** The signature is checked over the raw body before anything is parsed.

| Event | Effect |
| --- | --- |
| `payment.succeeded` | The order is paid and its plan starts. Amount and currency must match our order |
| `payment.failed` | The plan stays as it is, and the order can be paid again |
| `subscription.changed` | The lower plan starts |
| `subscription.cancelled` | The paid plan ends |

These are our own names. Razorpay sends `payment.captured` and `payment.failed`, which the gateway translates. Lower plans are not known to Razorpay, so our API reports them to its own webhook, with a signature of its own.

The id of the event is saved under a unique index, in the same transaction as its effect. A repeated delivery changes nothing, and a failed one starts again from the beginning. The browser also reports payments and plan changes, and both ways end in the same functions, so their order does not matter. An event that arrives after a newer purchase does not end that purchase.

## How the score is made

Each check gives 0 to 1. The score of a category is the weighted average of its checks, and the overall score is the weighted average of the categories, from 0 to 100.

| Category | Weight | Checks, with their part in the category |
| --- | --- | --- |
| SEO | 40 | Title 3, meta description 2, main heading 2, structured data 1, internal links 1, robots.txt 1, sitemap 1 |
| Performance | 20 | Response time 1, HTML size 1 |
| Accessibility | 20 | Images with alternative text 2, order of headings 1 |
| Technical | 20 | HTTPS 1, HTTP status 1 |

Checks of single pages are averaged over all crawled pages. What cannot be checked, such as images on a page without any, is left out instead of counting as a failure. Example: a title of 70 characters gets half of its points. With everything else correct, SEO is (1.5 + 8) / 11 = 86 and the overall score 95. The limits of every check are in [WEBSITE_AUDIT_ENGINE.md](docs/WEBSITE_AUDIT_ENGINE.md#checks-and-weights).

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

### Fixed versions below cheerio (Built)

`cheerio` 1.2.0 asks for versions of `parse5` and `css-what` with known weaknesses. `resolutions` in `backend/package.json` raises both to the fixed versions. Before and after the change, an audit read the same from 4,000 generated pages and 22 saved ones. The entries can go when a new `cheerio` asks for these versions itself. `domutils` cannot be raised, see [SECURITY.md](SECURITY.md#known-limitations).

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
| Long lists of a report scroll in an area of their own | The report stays short, and the scores next to the list stay in view |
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

**One table says which role opens which page.** The guard of the pages, the sidebar and the way after sign-in read the same few lines, so they cannot contradict each other. Anybody else is led to a page of their own instead of reading that a page is not for them. This is orientation only, because the API checks every request.

Details: [AUTHENTICATION_FLOW.md](docs/AUTHENTICATION_FLOW.md).

## Payments (Built)

**Razorpay in test mode, and a simulation without keys.** Both follow the same steps (order, payment window, signed callback, signed webhook) behind one interface, so the rest of the code does not know which one is used. The simulation lets everybody run the project and its tests without an account. Its webhook is a real HTTP request to the API's own endpoint, so it passes the same signature check as one from outside. The checkout states clearly that no money moves, and live keys are refused, so that this stays true.

**Its REST API, not its SDK.** One request creates an order, and two signatures are checked with `node:crypto`. That does not justify a package.

**The event id comes from what was signed.** Razorpay sends an id in a header, but its signature covers only the body. The type and the id of the payment are in the body and just as unique.

**Events about unknown orders are accepted and ignored.** One Razorpay account can serve a local and a deployed version, and each webhook gets the events of both. An error would make Razorpay repeat them and finally switch the webhook off.

**Receipts are drawn when somebody asks.** Everything on them is in the database, so no files are stored. `pdfkit` draws them without a browser. Its built-in fonts have no rupee sign and only Western European letters, so a receipt says "INR", and leaves out a name in another script. The email address is always there.

**Popups may stay connected.** `Cross-Origin-Opener-Policy: same-origin` cut the payment window off from the page of the bank, and every card payment failed. `same-origin-allow-popups` still keeps other websites away from our window.

**One order, one period.** Each order buys 30 days. There is no recurring charge, so renewal is manual, which the interface states. Buying the current plan again adds 30 days to it. Buying a higher plan starts its 30 days today, and the remaining days of the old plan are not carried over or credited. The checkout says so before payment.

**One open order per user.** Starting an order for another plan cancels the open one. Otherwise someone could open a Pro order, upgrade to Business and then pay the old order. A partial unique index keeps the rule when requests race.

**Webhook synchronisation.** The browser callback and the webhook can arrive in either order, or only one may arrive. Both call the same idempotent function, which for a payment moves a payment from `created` to `paid` with one conditional update. The payment, the plan and the webhook event are saved in one transaction. If anything fails, nothing is saved and the next delivery starts again. Webhook event ids are stored under a unique index.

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

**Scoring.** Every check has a fixed weight and a documented rule, so a score can be explained line by line. See [How the score is made](#how-the-score-is-made).

**A request before a website is saved (Built).** A typing mistake should show up in the form, not in a failed audit a minute later. So the API opens the address first, with the same protection as an audit. Unknown domains, invalid certificates, private addresses and missing pages are refused. A website that answers with 403 or 500 is accepted, because it exists and the cause can be temporary. The user waits for the answer, 15 seconds at most.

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

## Ask AI (Built)

**Why it exists.** A report says what is wrong. Its owner then wants to know what to do first, why, and how exactly on their own pages. The assignment did not ask for this, but it is where an AI helps more than a longer report.

**Server-sent events, not a WebSocket.** Only the server has something to send, and each answer belongs to one request. So an ordinary route is enough, with the same cookies, checks and error format as all others. The browser reads it with `fetch`, because its `EventSource` can only send GET requests.

**JSON, although the answer is streamed.** One request returns the answer, the checks that it is about and the next questions. A small function reads the text out of the unfinished JSON. Plain text would have needed a second request for the rest.

**The whole report as context, no vector database.** A report needs about 1,900 tokens. A search for the right parts of it would be one more service and could miss the problem in question.

**Counted first, given back after a failure.** All users share one free quota at Gemini, so a limit has to hold when twenty questions arrive at once. Counting after the answer could not do that.

**Our own display of the answer.** About 150 lines turn paragraphs, lists, bold words and code into React elements. A Markdown library would also support links, images and HTML, which an answer about the pages of strangers must not contain.

**Code decides the alphabet.** The small model sometimes answered Hindi or Gujarati in Latin letters with another alphabet, and a rule in the instructions did not stop it. One line that our code adds to such a question did, in all later trials.

**One more try, because somebody is waiting.** A job can wait for minutes, a reader cannot. If Gemini is busy for a moment or its answer breaks off, the API tries once more within the same 28 seconds.

Details: [AI_INTEGRATION.md](docs/AI_INTEGRATION.md#ask-ai).

## Admin area (Built)

**The role is not in the token.** A token is valid for 15 minutes, and a removed admin would keep their rights for that time. Admin requests are rare, so one more database query costs nothing that matters.

**Nobody changes their own access.** There is always one admin left this way, without counting admins. Changes by the same admin wait for each other, and so does a change of two admins to each other.

**Admins do not pay.** They run the service, so a purchase would only put invented money into the statistics. They have every feature without a plan, and the API refuses a purchase or a plan for them. They are not counted as customers. A plan that somebody had before they became an admin keeps running and applies again when the role is removed. Instead of Billing they have a page with all plans that shows how often each one was purchased, its revenue and its customers now. The last number can differ from the first: one customer can buy several times, paid time ends, and an admin can give a plan without a payment. To try the checkout, an admin adds a normal user.

**Admins add users and other admins through a link.** An admin could also type a first password, but then two people know it. Instead the account starts without one, and a link that works once within 24 hours lets its owner choose it. The admin passes the link on, because no email is sent. Somebody who has an account already is made an admin with one click.

**Deactivate, not delete.** The account can come back with its websites and payments. Until then it gets no scheduled audits, because nobody can read them.

**One layout for both roles.** An admin can also have websites. They see all pages in one sidebar and do not have to change between two areas. Only Billing is replaced by Plans. What an admin may do is decided by the API, never by the sidebar.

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

**Payments.** Without Razorpay keys, `simulated-gateway.ts` takes the place of the provider, and `/payments/simulated-checkout` that of its window. With keys, this address answers 404. A real provider also repeats failed webhooks; the simulation sends each one once. The messages about a lower plan are simulated in both cases.

**Email.** No email is sent. An admin sees the link for a new user and passes it on. In development the password reset link is written to the log. In production an error is logged without the link, so on the live version password reset waits for a real provider in `email.service.ts`.

## Changes from the preferred stack

The preferred stack is used: Next.js with the App Router and Tailwind, Express in layers (routes, controllers, services, models), MongoDB with Mongoose, Agenda, Axios with Cheerio, and Gemini. The two mocked services are described above.
