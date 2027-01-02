# Local development

The short version is in the [README](../README.md#run-it-locally). Run every command from the main folder.

## Environment

`backend/.env` and `frontend/.env.local` are copies of the `.env.example` files next to them. Both applications check their values when they start and name any that is missing or wrong.

| Variable in `backend/.env` | Needed | Value |
| --- | --- | --- |
| `MONGODB_URI` | Yes | See [Database](#database) |
| `JWT_ACCESS_SECRET`, `PAYMENT_KEY_SECRET`, `PAYMENT_WEBHOOK_SECRET` | Yes | A different random value for each |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | No | Test keys from the [Razorpay dashboard](https://dashboard.razorpay.com), which need no business verification. Without them, payments are simulated |
| `GEMINI_API_KEY` | No | A free key from [Google AI Studio](https://aistudio.google.com/apikey). Without it, there are no recommendations and no Ask AI |
| `BREVO_API_KEY`, `EMAIL_FROM` | No | A key of [Brevo](https://app.brevo.com) and a verified sender, for the password reset emails |
| `SEED_PASSWORD` | No | The password of the [demo accounts](#demo-accounts) |
| `TEST_MONGODB_URI` | No | Another database for the tests |

The other example values work as they are.

## Database

Choose one:

- **MongoDB Atlas.** Create a free cluster, set `MONGODB_URI` to its connection string and add your IP address to its access list. A home connection gets a new address from time to time, so if the API suddenly cannot connect, add the current one.
- **Bundled database.** Run `yarn db:local` in a second terminal. It is a real MongoDB on port 27017 that keeps its data in `backend/.data`. The first run downloads about 900 MB on Windows.
- **Your own server.** It must be a replica set, because payments use transactions.

## Commands

| Command | Purpose |
| --- | --- |
| `yarn setup` | Install the dependencies of both applications |
| `yarn dev` | Run the website, the API and the worker with automatic reload |
| `yarn seed` | Create or reset the demo accounts |
| `yarn db:local` | Run the bundled database |
| `yarn verify` | Types, lint, formatting and tests of both applications |
| `yarn e2e` | Browser tests |
| `yarn build`, `yarn start` | Build and run the production version |
| `yarn start:backend` | Run only the API and the worker, as on the live server |

The website runs on http://localhost:3000. http://localhost:4000/api/v1/health answers with the state of the API and the database.

In `backend/` and `frontend/`, `yarn type-check`, `yarn lint`, `yarn format` and `yarn test` run one check on its own.

## Demo accounts

Set `SEED_PASSWORD` in `backend/.env` and run `yarn seed`. Both accounts get this password:

| Email | Role |
| --- | --- |
| `demo@flowpilot.test` | User |
| `admin@flowpilot.test` | Admin |

The script refuses to run in production. Without a key for Brevo no email is sent: after "Forgot password?", copy the link from the log of the API.

## Tests

- **Backend tests** use the bundled database, or the one of `TEST_MONGODB_URI`. Its name must end in `_test`, because every run empties it.
- **Browser tests** build the website and use ports 3100 and 4100 with a database of their own, so `yarn dev` can keep running. They drive the installed Chrome, or Edge with `E2E_BROWSER=msedge`. Three of them need the internet. None needs a key for Gemini or Razorpay.
- They replace the production build of the website, so run `yarn build` again before `yarn start`.

## Problems

| Problem | Solution |
| --- | --- |
| The API cannot connect to Atlas | Add your current IP address to the access list |
| `yarn db:local` or `yarn test` stops with exit code `3221225781` | Install the [Microsoft Visual C++ Redistributable (x64)](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist), or use Atlas |
| A variable is reported as missing or invalid | Compare the file with its `.env.example` |
| Every form answers with 403 | Open the website at the address in `FRONTEND_ORIGIN` |
