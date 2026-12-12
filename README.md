# ApplyTrack

A job application tracker built with the MERN stack. It keeps track of where you applied, what stage each application is at and when you need to follow up.

![Dashboard](docs/screenshots/dashboard.png)

## Why this app

Applying to a lot of companies at once gets messy fast. Notes and spreadsheets work for a while. Then you forget to follow up with someone, or lose track of which applications are still alive. ApplyTrack gives each user their own pipeline, plus a dashboard that shows what needs attention today.

## Features

- Sign up, log in and log out. The session is a JWT stored in an httpOnly cookie, and passwords are hashed with bcrypt.
- Add, edit and delete applications. Each one has a company, role, status, location, work mode, job link, applied date, follow-up date and notes.
- Six statuses: wishlist, applied, interviewing, offer, rejected and withdrawn. Every status change is saved, so each application has its own timeline.
- Change an application's status from the list or from its detail page.
- Search, filter by status, sort and paginate. Filters stay in the URL, so refreshing the page or pressing back keeps them.
- The dashboard shows:
  - totals and response rate,
  - a breakdown of the pipeline by status,
  - follow-ups due this week and overdue ones,
  - recently updated applications.
- Validation runs in the browser and again on the server. Errors appear next to the field they belong to.
- Works on mobile, and switches to dark mode with the system setting.

## Tech stack

- **Frontend:** React 19, React Router 7, Vite, plain CSS
- **Backend:** Node.js 22, Express 5, Zod (validation), jsonwebtoken, bcryptjs, Helmet, express-rate-limit
- **Database:** MongoDB with Mongoose
- **Testing:** Vitest, Supertest, mongodb-memory-server, React Testing Library, Playwright
- **Tooling:** npm workspaces, ESLint, Prettier, GitHub Actions

## Project structure

```
applytrack/
├── server/                Express API
│   ├── src/
│   │   ├── routes/        URL → middleware → controller
│   │   ├── middleware/    auth, request validation, error handling
│   │   ├── validators/    Zod schemas for every request
│   │   ├── controllers/   request/response handling only
│   │   ├── services/      business logic and database queries
│   │   ├── models/        Mongoose schemas
│   │   ├── app.js         builds the Express app (used by tests)
│   │   └── server.js      connects to MongoDB and starts listening
│   ├── tests/             API tests
│   └── scripts/           seed data, in-memory demo mode
├── client/                React app
│   └── src/
│       ├── api/           fetch wrapper and API calls
│       ├── context/       auth and toast providers
│       ├── hooks/         useApiQuery, useAuth, useToast
│       ├── components/    form, pipeline bar, dialogs, etc.
│       ├── pages/         one file per screen
│       └── utils/         validation, dates and small helpers
└── e2e/                   Playwright tests
```

On the server, each request goes through `route → requireAuth → validate(schema) → controller → service → model`. Any error ends up in a single error handler, which always returns the same shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are invalid",
    "details": [{ "field": "company", "message": "Company is required" }]
  }
}
```

On the client, `api/http.js` turns that shape into an `HttpError`, so forms can show `details` next to the matching inputs.

### Design choices

- **The server is the source of truth for validation.** The client repeats the same rules only so users get feedback faster. Request schemas are strict, so a client can't slip in fields like `user` or `statusHistory`.
- **Every database query is filtered by the logged-in user.** Requesting someone else's application returns 404, not 403, so the API doesn't even confirm that it exists.
- **The token lives in an httpOnly cookie instead of localStorage.** JavaScript can't read it, and that includes an injected script. In development, Vite proxies `/api`, so the browser only ever talks to one origin.
- **Dates like "applied on" are calendar days, not moments in time.** They're stored as midnight UTC and also displayed in UTC. Otherwise users west of UTC would see the previous day.
- **`useApiQuery` aborts the previous request when its inputs change.** A slow response for page 1 can never overwrite page 2.
- **Express 5 forwards errors from async handlers automatically,** so there are no try/catch wrappers in the routes. `req.query` is read-only in Express 5, so validated values go on `req.valid` instead.

### Data model

```js
User        { name, email (unique, lowercase), passwordHash (hidden by default), timestamps }

Application { user → User, company, position,
              status: wishlist | applied | interviewing | offer | rejected | withdrawn,
              location, workMode: onsite | hybrid | remote | null, jobUrl (http/https only),
              appliedAt, followUpAt, notes (max 2000 chars),
              statusHistory: [{ status, changedAt }], timestamps }

// Indexes: { user, status, updatedAt } for the list, { user, followUpAt } for the dashboard
```

### API

Everything under `/api/applications` needs a session. That means the cookie, or an `Authorization: Bearer <token>` header.

| Method | Endpoint                  | What it does                                                                   |
| ------ | ------------------------- | ------------------------------------------------------------------------------ |
| POST   | `/api/auth/register`      | Create an account and log in                                                   |
| POST   | `/api/auth/login`         | Log in                                                                         |
| POST   | `/api/auth/logout`        | Clear the session cookie                                                       |
| GET    | `/api/auth/me`            | Get the current user                                                           |
| GET    | `/api/applications`       | List applications. Query: `status`, `search`, `sort`, `page`, `limit` (max 50) |
| POST   | `/api/applications`       | Create an application                                                          |
| GET    | `/api/applications/stats` | Get the dashboard numbers                                                      |
| GET    | `/api/applications/:id`   | Get one application                                                            |
| PATCH  | `/api/applications/:id`   | Update some fields; a status change is added to the history                    |
| DELETE | `/api/applications/:id`   | Delete an application                                                          |
| GET    | `/api/health`             | Health check                                                                   |

`sort` accepts `recent`, `oldest`, `applied`, `followUp` or `company`.

Status codes:

| Code | Meaning                                        |
| ---- | ---------------------------------------------- |
| 400  | Validation error or malformed JSON             |
| 401  | Not logged in, or the session expired          |
| 404  | Not found, including other users' applications |
| 409  | Email already registered                       |
| 413  | Request body too large                         |
| 429  | Too many login attempts                        |
| 500  | Unexpected error                               |

## Getting started

You need Node.js 22.9 or newer.

```bash
git clone https://github.com/VishakhaSahu05/applytrack.git
cd applytrack
npm install
```

### Quickest way: no MongoDB needed

```bash
npm run dev:demo
```

This starts:

- an in-memory MongoDB with demo data,
- the API on http://localhost:5050,
- the app on http://localhost:5173.

Log in with `demo@applytrack.dev` / `Password123`. The data resets when you stop the server. The first run downloads a MongoDB binary, so it can take a few minutes.

### With your own MongoDB (local, Docker or Atlas)

1. Start MongoDB. With Docker, run `docker compose up -d`.
2. Copy `server/.env.example` to `server/.env`. Fill in `MONGODB_URI` and a `JWT_SECRET` of at least 32 characters. To generate a secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Optional: load demo data with `npm run seed`.
4. Start the API and the client together:
   ```bash
   npm run dev
   ```
   Then open http://localhost:5173.

### Environment variables (`server/.env`)

| Variable           | Required | Default                 | Notes                                                                            |
| ------------------ | -------- | ----------------------- | -------------------------------------------------------------------------------- |
| `MONGODB_URI`      | yes      |                         | MongoDB connection string                                                        |
| `JWT_SECRET`       | yes      |                         | At least 32 characters                                                           |
| `PORT`             | no       | `5050`                  | Not 5000, because macOS uses that port for AirPlay                               |
| `SESSION_TTL_DAYS` | no       | `7`                     | How long a login lasts                                                           |
| `CLIENT_ORIGIN`    | no       | `http://localhost:5173` | Allowed CORS origin, if the client is served from somewhere else                 |
| `TRUST_PROXY`      | no       | off                     | Set this behind a reverse proxy: a proxy count (`1`) or the proxies' IPs/subnets |
| `NODE_ENV`         | no       | `development`           | `production` turns on Secure cookies and serves the built client                 |

The server checks these when it starts. If one is missing or wrong, it exits with a message saying which.

### Production build

```bash
npm run build
NODE_ENV=production npm start
```

Express then serves both the API and the React build on one port. In Windows PowerShell, use `$env:NODE_ENV='production'; npm start` instead.

### Scripts

Run these from the project root:

| Command               | What it does                                     |
| --------------------- | ------------------------------------------------ |
| `npm run dev`         | API and client in development mode               |
| `npm run dev:demo`    | Same, but with an in-memory, seeded MongoDB      |
| `npm test`            | Server and client tests                          |
| `npm run test:e2e`    | Playwright tests                                 |
| `npm run lint`        | ESLint                                           |
| `npm run format`      | Prettier                                         |
| `npm run seed`        | Reset the demo account's data                    |
| `npm run screenshots` | Regenerate the screenshots in `docs/screenshots` |

## Testing

```bash
npm test           # 79 tests: 50 server + 29 client
npm run test:e2e   # 5 browser tests (uses the installed Google Chrome)
```

**API (50 tests).** These run against an in-memory MongoDB and check the database after each operation. They cover:

- register, login, logout and sessions,
- create, read, update and delete,
- validation errors, blocked extra fields and bad JSON,
- users not being able to see each other's data,
- search with special characters, filters, sorting and pagination,
- status history,
- dashboard stats and their edge cases,
- the `TRUST_PROXY` config.

**Client (29 tests).** These cover:

- form validation, and server errors shown on the right field,
- the login flow, including a wrong password and the server being down,
- date helpers,
- `useApiQuery` handling out-of-order responses,
- going back to the right page after login.

**End-to-end (5 tests, Playwright in Chrome):**

- the full flow: register, add an application, change its status, edit it, search for it and delete it,
- dashboard numbers matching the list,
- going back to the requested page after logging in,
- a wrong password,
- an unknown application id showing the 404 page.

To make sure the tests actually catch bugs, the code was broken on purpose three times:

- the user filter was removed from a query,
- regex escaping was removed from search,
- `offer` was removed from the statuses that count as a response.

Each time some tests failed, and they all passed again after the change was reverted.

GitHub Actions runs lint, tests and the build on every push.

### Bugs found along the way

- **Redirect after login went to the dashboard instead of the page you came from.** An E2E test caught it. The guard on the login route redirected before the login page could. Both now use one shared `postLoginPath()` helper.
- **The seed script deleted the applications of the wrong (newly created) demo user.** Caught in review before it ever ran.
- **An error message in one form column stretched the input next to it.** Spotted in the screenshots and fixed with `align-content: start`.
- **Calendar dates could be off by a day.** Users west of UTC could see the previous day. For users ahead of UTC (like India), "applied today" could be rejected as a future date. Fixed by keeping calendar dates in UTC, with one day of tolerance on the server.
- **The unique email index wasn't built when the first test ran.** Fixed by calling `Model.init()` in the test setup.
- **`trust proxy` wasn't set,** so behind a proxy every user would share one rate-limit bucket. Found with Code0, see below.

## Screenshots

| Applications                                       | Application detail                                     |
| -------------------------------------------------- | ------------------------------------------------------ |
| ![Applications](docs/screenshots/applications.png) | ![Detail](docs/screenshots/application-detail.png)     |
| **Form validation**                                | **Dark mode**                                          |
| ![Form](docs/screenshots/form-validation.png)      | ![Dark dashboard](docs/screenshots/dashboard-dark.png) |
| **Login**                                          | **Mobile**                                             |
| ![Login](docs/screenshots/login.png)               | ![Mobile](docs/screenshots/mobile-applications.png)    |

## Known limitations

- **No email verification, password reset, profile editing or account deletion.**
- **Logging out clears the cookie but doesn't revoke the token.** A copied token keeps working until it expires. Fixing that would need a server-side denylist or session store.
- **The rate limiter keeps its counts in memory.** With more than one server instance, it would need a shared store like Redis.
- **Search uses a case-insensitive regex,** which can't use an index. Pagination uses `skip`. Both are fine for one person's applications, but wouldn't scale to large data.
- **"Overdue" can be a day out near midnight.** The server decides it by the UTC day, while the browser uses the local day.
- **CSRF protection relies on `SameSite=Lax` and a JSON-only API.** If the client and API were hosted on different sites, this would need CSRF tokens.
- **The list of statuses is defined in two places,** once on the server and once on the client.
- **Production mode uses Secure cookies, so it needs HTTPS.** Localhost still works in modern browsers.
- **E2E tests only run in Chrome.**
- **Demo mode data is lost** when the server stops.

## Using Code0

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) (Code-Zero agent, Claude Sonnet model) for four tasks. Each one followed from the one before: understanding the code turned up a bug, then came a refactor, then better tests. Commits from this work have a `Co-authored-by: Code-Zero` line.

| #   | Task                                        | Type                      | Commit    |
| --- | ------------------------------------------- | ------------------------- | --------- |
| 1   | Explain the login and authentication flow   | Understanding the code    | –         |
| 2   | Fix the rate limiter behind a reverse proxy | Debugging / configuration | `66d81bf` |
| 3   | Extract a reusable `ErrorAlert` component   | Refactoring               | `fb276b1` |
| 4   | Add edge-case tests for the stats endpoint  | Testing                   | `5eb654d` |

### 1. Explaining the auth flow

**Asked:** "Explain how login and authentication work in this project, from the login form to the `requireAuth` middleware."

**How it helped:** It read 15 files across the client and server and walked through the flow, with file and line references. Without being asked, it also pointed out three risks:

1. `trust proxy` isn't set, so behind a proxy all users would share one rate-limit bucket.
2. Logging out doesn't revoke the token.
3. CSRF protection depends on `SameSite=Lax`.

**Checked:**

- compared the explanation with `middleware/auth.js` and `controllers/auth.controller.js`,
- confirmed `trust proxy` isn't set anywhere in `server/src`,
- ran the server tests (33 passing).

**Result:** The first risk was a real bug and became task 2. The second is now listed under [Known limitations](#known-limitations). The third was already documented.

![Code0 explaining the auth flow](docs/screenshots/code0-1-explain-auth.png)

### 2. Fixing the rate limiter behind a proxy

**Asked:** Add an optional `TRUST_PROXY` setting, validated in `config/env.js` and applied in `app.js`, with docs and a test.

**How it helped:** Code0 wrote a plan first and didn't touch any code until it was approved. The plan added something I hadn't thought of: it rejects `TRUST_PROXY=true`, because that would let any client fake its IP and get around the limiter. It validated addresses with Node's built-in `net.isIP`, so no new package was needed. After approval it built the change in three steps: the config, 10 new tests, and the docs.

**Checked:**

- read the plan before approving it and went through the diff,
- lint and Prettier pass,
- the server tests went from 33 to 43, all passing,
- CI passed.

Code0 made one commit per step, with messages like `code0: task 6ce477d4`. Those were squashed into one commit with a proper message.

**Result:** `TRUST_PROXY` takes a proxy count or a list of IPs/subnets. If it's not set, nothing changes.

![Code0's plan waiting for approval](docs/screenshots/code0-2-trust-proxy-plan.png)

### 3. Extracting `ErrorAlert`

**Asked:** The "error + Retry" alert was copied into four pages (Dashboard, Applications, Application detail and Edit). Pull it into one component.

**How it helped:** It found all four copies and created `components/ErrorAlert.jsx`. Each 15-line block became a single line, and it removed the `Alert` imports that were no longer used. It kept the import in `DashboardPage`, which still uses `Alert` for the overdue warning.

**Checked:**

- went through the diff (8 lines added, 59 removed),
- lint, Prettier, the 29 client tests and the production build all pass.

**Result:** Load errors now look and behave the same everywhere, and can be changed in one place.

![Code0's summary of the refactor](docs/screenshots/code0-3-error-alert-refactor.png)

### 4. Edge-case tests for `/api/applications/stats`

**Asked:** Add tests for cases like all applications being on the wishlist, or all of them being closed.

**How it helped:** It added 7 tests:

- wishlist only, where the response rate must be 0 and not `NaN`,
- closed applications only,
- an offer counting as both responded and active,
- the edges of the 7-day follow-up window,
- the 5-item limits and their order,
- other users' data being left out.

It also mentioned that the tests passed on the first run, so it hadn't seen them fail.

**Checked:** Because of that, the code was broken on purpose. `'offer'` was removed from `RESPONDED_STATUSES`, and the test "counts an offer as a response that is still active" failed (0% instead of 50%). With the line put back, all 50 tests passed.

**Result:** The dashboard numbers are tested at their edges, and the tests are known to catch a regression.

![Code0's summary of the new tests](docs/screenshots/code0-4-stats-tests.png)

### Takeaways

- **Most useful:** getting a walkthrough of the code with exact file references. In this project, the walkthrough also found a real bug that no test covered.
- **Plan first:** the plan-first mode and "asks first" setting meant nothing changed without a review. The plan raised the `trust proxy = true` security issue before any code was written.
- **Watch the commits:**
  - Code0's per-task commit messages aren't descriptive, so they needed squashing.
  - It also commits whatever else is in the working tree. One unrelated `.gitignore` change ended up in its commit, so it's worth running `git status` before letting it build.
- **Prove the tests:** passing tests don't prove much on their own. Breaking the code on purpose is a quick way to check them.

## Ideas for later

- Password reset and email verification
- Follow-up reminders by email or as calendar (`.ics`) events
- Contacts and interview rounds for each application
- Keep track of which CV version was sent where
- A chart of applications per week
