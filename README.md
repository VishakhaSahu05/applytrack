# ApplyTrack: job application tracker (MERN)

ApplyTrack is a full-stack MERN app for job seekers. It keeps every application, its current stage, its follow-up date and its history in one place, and shows a dashboard of where the search stands.

![Dashboard](docs/screenshots/dashboard.png)

---

## The problem

Applying for jobs means running many conversations at once: different companies, stages and deadlines. Most people track this in scattered notes or a spreadsheet. That makes it easy to:

- forget to follow up with a recruiter,
- lose track of which stage each application is at,
- have no idea how the search is going overall (how many responses or interviews).

ApplyTrack gives each user a private pipeline. They add applications, move each one through its stages, set follow-up reminders and see what needs attention today.

## Features

**Accounts and security**

- Register, log in and log out. Passwords are hashed with bcrypt.
- The session is a JWT in an **httpOnly, SameSite=Lax cookie** (in production it is also marked Secure), so it can't be read from JavaScript.
- Every data query is scoped to the logged-in user. Another user's record returns **404**, so the API never confirms that it exists.
- Login and registration are rate limited. Helmet sets the security headers.

**Applications**

- Create, view, edit and delete applications. Each one has company, position, status, location, work mode, job URL, applied date, follow-up date and notes.
- A six-stage pipeline: Wishlist → Applied → Interviewing → Offer, plus the closing states Rejected and Withdrawn.
- **Status history:** every status change is recorded and shown as a timeline.
- Quick status change from the list and from the detail page.
- Moving an application to "Applied" without a date fills in today's date automatically.

**Finding things**

- Search across company, position and location. Input is debounced and regex characters are escaped.
- Filter by status, sort by five options, and paginate.
- Filters live in the **URL**, so they survive a refresh, work with the back button and can be shared.

**Dashboard (MongoDB aggregation)**

- Totals, active applications, interviews, offers and **response rate**.
- A pipeline bar with a clickable legend that opens the filtered list.
- Follow-ups due in the next 7 days, plus a count of overdue ones.
- The five most recently updated applications.

**User experience**

- Validation on the client gives instant feedback. The same rules are enforced again on the server.
- Server field errors appear next to the matching input, and focus moves to the first invalid field.
- Loading, empty, error-with-retry and not-found states on every page. Toast notifications. A confirmation dialog before deleting.
- Responsive layout (the table turns into cards on phones), automatic dark mode, keyboard-accessible controls and labelled form fields.

## Technologies

| Layer    | Technology                                                                                    |
| -------- | --------------------------------------------------------------------------------------------- |
| Frontend | React 19, React Router 7, Vite 8, plain CSS with design tokens (no UI framework)              |
| Backend  | Node.js 22, Express 5, Zod 4 (validation), jsonwebtoken, bcryptjs, Helmet, express-rate-limit |
| Database | MongoDB with Mongoose 9                                                                       |
| Testing  | Vitest, Supertest, mongodb-memory-server, React Testing Library, Playwright                   |
| Tooling  | npm workspaces, ESLint 10 (flat config, React Hooks rules), Prettier, GitHub Actions CI       |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["React SPA<br/>pages → components → api/http.js"]
  end
  subgraph "Node.js (Express 5)"
    R[Routes] --> MW["Middleware<br/>requireAuth · validate(Zod)"]
    MW --> C[Controllers]
    C --> S["Services<br/>business rules"]
    S --> M[Mongoose models]
    EH[Central error handler]
  end
  DB[(MongoDB)]

  UI -- "fetch /api/* + httpOnly cookie" --> R
  M --> DB
  C -. errors .-> EH
```

**Backend layers.** Each layer has one job:

| Layer                  | Responsibility                                                                                                        | Example                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `routes/`              | URL + HTTP method → middleware chain                                                                                  | `application.routes.js`                     |
| `middleware/`          | Cross-cutting concerns: authentication, request validation, errors                                                    | `auth.js`, `validate.js`, `errorHandler.js` |
| `validators/`          | Zod schemas: the contract for every request body, query and parameter                                                 | `application.schemas.js`                    |
| `controllers/`         | Translate HTTP ↔ service calls (status codes, cookies). No business logic.                                            | `application.controller.js`                 |
| `services/`            | Business rules and database access (ownership checks, status history, statistics)                                     | `application.service.js`                    |
| `models/`              | Mongoose schemas, indexes, serialisation                                                                              | `Application.js`, `User.js`                 |
| `app.js` / `server.js` | `app.js` builds the app (imported by tests). `server.js` connects to the database, listens and shuts down gracefully. |                                             |

**Frontend structure.**

```
client/src/
├── api/          http.js (fetch wrapper → HttpError, 401 handling), auth.js, applications.js
├── context/      AuthProvider (session restore, login/logout), ToastProvider
├── hooks/        useApiQuery (fetch + abort + race-safe loading state), useAuth, useToast
├── components/   ApplicationForm, PipelineBar, StatusBadge, ConfirmDialog, FormField, RouteGuards…
├── pages/        Dashboard, Applications (list), ApplicationDetail, New/Edit, Login, Register, NotFound
├── utils/        validation, dates, form mapping, redirect helper (all unit-tested)
└── constants/    statuses, work modes, sort options
```

**Key design decisions**

- **Validation is done twice, on purpose.** Zod schemas on the server are the source of truth. The client repeats the rules only so users get instant feedback. Strict schemas reject unknown keys, which prevents mass-assignment (for example, a client sending `user` or `statusHistory`).
- **One error format.** Every failure returns `{ error: { code, message, details? } }`. The client turns this into an `HttpError` and can show `details` next to the matching form fields. Unexpected errors are logged on the server and returned as a generic 500, so no stack traces leak.
- **The cookie is safer than localStorage.** An XSS bug can't read an httpOnly token. In development, the Vite proxy makes API calls same-origin, so no cross-site cookie setup is needed.
- **Calendar dates are stored as UTC midnight and displayed in UTC.** Dates like "applied on" are calendar days, not moments in time. Displaying them in local time would show the previous day for users west of UTC.
- **Race-safe data fetching.** `useApiQuery` aborts requests that have been superseded, so a slow page-1 response can never overwrite page 2. Previous data stays visible while a refresh is in flight.
- **Express 5.** Errors from async handlers reach the error handler automatically, so no `asyncHandler` wrappers are needed. `req.query` is read-only in Express 5, so validated values go on `req.valid`.

### Data model

```js
User        { name, email (unique, lowercase), passwordHash (select: false), timestamps }

Application { user → User (indexed), company, position,
              status: wishlist | applied | interviewing | offer | rejected | withdrawn,
              location, workMode: onsite | hybrid | remote | null, jobUrl (http/https only),
              appliedAt, followUpAt, notes (≤ 2000 chars),
              statusHistory: [{ status, changedAt }], timestamps }
// Indexes: { user, status, updatedAt } for the list; { user, followUpAt } for the dashboard
```

### API reference

All `/api/applications` routes require authentication (the cookie, or `Authorization: Bearer <token>`).

| Method | Endpoint                  | Description                                                                                                            | Success |
| ------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------- |
| POST   | `/api/auth/register`      | Create an account and start a session                                                                                  | 201     |
| POST   | `/api/auth/login`         | Log in                                                                                                                 | 200     |
| POST   | `/api/auth/logout`        | Clear the session cookie                                                                                               | 204     |
| GET    | `/api/auth/me`            | Current user                                                                                                           | 200     |
| GET    | `/api/applications`       | List. Query: `status`, `search`, `sort` (`recent`, `oldest`, `applied`, `followUp`, `company`), `page`, `limit` (≤ 50) | 200     |
| POST   | `/api/applications`       | Create                                                                                                                 | 201     |
| GET    | `/api/applications/stats` | Dashboard statistics                                                                                                   | 200     |
| GET    | `/api/applications/:id`   | Get one                                                                                                                | 200     |
| PATCH  | `/api/applications/:id`   | Partial update (records status changes)                                                                                | 200     |
| DELETE | `/api/applications/:id`   | Delete                                                                                                                 | 204     |
| GET    | `/api/health`             | Health check                                                                                                           | 200     |

Example error response (400):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are invalid",
    "details": [
      { "field": "company", "message": "Company is required" },
      { "field": "jobUrl", "message": "Enter a valid http(s) URL" }
    ]
  }
}
```

Status codes used: `400` validation or malformed JSON, `401` not logged in or session expired, `404` not found (including other users' data), `409` email already registered, `413` body too large, `429` too many login attempts, `500` unexpected error.

## Setup and installation

**Prerequisites:** Node.js **22.9 or newer**, npm 10, and one of the following:

- **no database at all** (demo mode, below),
- a local MongoDB,
- Docker,
- a free MongoDB Atlas cluster.

```bash
git clone <your-repo-url> applytrack
cd applytrack
npm install          # installs the server and client (npm workspaces)
```

### Option A: quick demo, no MongoDB needed

```bash
npm run dev:demo
```

This starts an **in-memory MongoDB** with a seeded demo account, the API on <http://localhost:5050> and the React app on <http://localhost:5173>.

Log in with **`demo@applytrack.dev` / `Password123`**. Data is reset every time the server restarts.

> The first run downloads a MongoDB binary for `mongodb-memory-server` (about 880 MB on Windows, much smaller on Linux and macOS). It is cached afterwards.

### Option B: with your own MongoDB

1. Start MongoDB, either locally or with Docker: `docker compose up -d`. For Atlas, copy your connection string.
2. Create the server environment file:
   ```bash
   cp server/.env.example server/.env      # Windows: copy server\.env.example server\.env
   ```
   Set `MONGODB_URI` and a random `JWT_SECRET`. You can generate a secret with:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Optionally load the demo data: `npm run seed`.
4. Run the API and the client together:
   ```bash
   npm run dev
   ```
   Then open <http://localhost:5173>.

### Environment variables (`server/.env`)

| Variable           | Required | Default                 | Description                                                                                   |
| ------------------ | -------- | ----------------------- | --------------------------------------------------------------------------------------------- |
| `MONGODB_URI`      | yes      | –                       | MongoDB connection string                                                                     |
| `JWT_SECRET`       | yes      | –                       | At least 32 characters; signs session tokens                                                  |
| `PORT`             | no       | `5050`                  | API port (5000 is avoided because macOS AirPlay uses it)                                      |
| `SESSION_TTL_DAYS` | no       | `7`                     | Session and cookie lifetime                                                                   |
| `CLIENT_ORIGIN`    | no       | `http://localhost:5173` | Allowed CORS origin when the client is served separately                                      |
| `TRUST_PROXY`      | no       | off                     | Set behind a reverse proxy so rate limiting sees client IPs: proxy count (`1`) or IPs/subnets |
| `NODE_ENV`         | no       | `development`           | `production` enables Secure cookies and serves `client/dist`                                  |

The server validates these at startup and exits with a clear message if any are missing or invalid.

### Production build

```bash
npm run build                 # builds client/dist
NODE_ENV=production npm start # Express serves the API and the built React app on one port
```

On Windows PowerShell, use `$env:NODE_ENV='production'; npm start` instead, or set `NODE_ENV=production` in `server/.env`.

## Scripts

Run these from the repository root.

| Command               | What it does                                                               |
| --------------------- | -------------------------------------------------------------------------- |
| `npm run dev`         | API (auto-restart on changes) and Vite dev server                          |
| `npm run dev:demo`    | Same, with an in-memory, seeded MongoDB                                    |
| `npm test`            | All server and client tests                                                |
| `npm run test:e2e`    | Playwright end-to-end tests against the real stack (uses installed Chrome) |
| `npm run lint`        | ESLint for the server and client                                           |
| `npm run format`      | Prettier                                                                   |
| `npm run seed`        | Reset the demo account's data in the configured database                   |
| `npm run screenshots` | Regenerate the images in `docs/screenshots`                                |

## Testing

| Suite                                            | Tools                                      | Count | What it checks                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------ | ------------------------------------------ | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API integration (`server/tests`)                 | Vitest, Supertest, in-memory MongoDB       | 33    | Register, login, logout and session (including tampered and orphaned tokens); create, read, update and delete; validation errors per field; mass-assignment rejection; malformed JSON; user isolation (404 for other users' data); search with regex characters; filters, sorting and pagination; status history; statistics aggregation; database state after each operation |
| Client unit/component (`client/src/**/*.test.*`) | Vitest, React Testing Library, jsdom       | 29    | Form validation and payload mapping; server field errors shown on inputs; login flow, wrong password and offline errors; date and time-zone helpers; `useApiQuery` race and abort behaviour; post-login redirect                                                                                                                                                              |
| End-to-end (`e2e/`)                              | Playwright + Chrome, real API and database | 5     | Full journey (register → empty state → validation → create → change status → edit → search → delete); dashboard counts match the filtered list; protected route redirect and return; wrong password; unknown id → not-found page                                                                                                                                              |

To check that the tests actually catch bugs, two regressions were introduced on purpose: removing the user filter from a query, and removing regex escaping. The suite failed on both, and passed again once the code was restored.

```bash
npm test            # 62 unit + API tests
npm run test:e2e    # 5 browser tests
```

### Bugs found and fixed during development

| Bug                                                                                                                    | How it was found                    | Fix                                                                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| After logging in, users went to the dashboard instead of the protected page they originally requested                  | Playwright E2E test                 | The login guard re-rendered and redirected before the page's own redirect ran. Both now use one shared `postLoginPath()` helper that keeps the query string. A unit test was added. |
| The seed script deleted the _new_ demo user's applications instead of the old user's (which would leave orphaned data) | Code review before the first run    | Find the old account, delete its applications, then delete the account itself                                                                                                       |
| An error message in one form column stretched the input in the neighbouring column                                     | Reviewing the screenshots           | `align-content: start` on form fields                                                                                                                                               |
| Calendar dates could show one day early for users west of UTC                                                          | Time-zone analysis plus unit tests  | Store calendar dates as UTC midnight and always format them in UTC                                                                                                                  |
| An "applied today" date could be rejected as being in the future for users ahead of UTC (for example, India)           | Reasoning about the validation rule | The server allows one day of tolerance; the client compares against the local calendar day                                                                                          |
| The unique email index wasn't built yet when the first test ran, so duplicate emails could slip through                | Test setup review                   | Call `Model.init()` before the tests. The service also checks for duplicates first, and the index remains as a backstop                                                             |

## Screenshots

| Applications list                                  | Application detail and history                         |
| -------------------------------------------------- | ------------------------------------------------------ |
| ![Applications](docs/screenshots/applications.png) | ![Detail](docs/screenshots/application-detail.png)     |
| **Validation**                                     | **Dark mode**                                          |
| ![Form](docs/screenshots/form-validation.png)      | ![Dark dashboard](docs/screenshots/dashboard-dark.png) |
| **Login**                                          | **Mobile**                                             |
| ![Login](docs/screenshots/login.png)               | ![Mobile](docs/screenshots/mobile-applications.png)    |

## Known limitations

- **No email verification, password reset or account management** (profile edit, account deletion).
- **The rate limiter keeps its counts in memory**, per process. Running several instances would need a shared store such as Redis.
- **Search uses a case-insensitive regex**, which can't use an index. That's fine for one user's data, but a large dataset would need a text index or Atlas Search. Pagination uses offset (`skip`) rather than cursors, for the same reason.
- **The server decides "overdue" by the UTC calendar day**, while the client uses the local day. Near midnight the two can disagree by one day.
- **CSRF protection relies on `SameSite=Lax` plus a JSON-only API.** If the client and API were deployed on different sites, this would need `SameSite=None` and CSRF tokens.
- **Status values are defined twice**, once on the server and once on the client. A shared package would remove the duplication.
- **Production mode sets Secure cookies, so it expects HTTPS.** Modern browsers treat `localhost` as secure, so local runs still work.
- **E2E tests run in Chrome only.** There's no cross-browser test matrix.
- **The demo mode database is in memory**, so data is lost when the server restarts.

## AI development experience: Code0

> **TODO (author):** Replace this section with your own experience of using the
> [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0).
> Describe 3–5 real activities. For each one, say what you asked Code0, how it helped,
> what you checked yourself, and the final outcome.

| #   | Activity | How Code0 helped | What I verified independently | Outcome |
| --- | -------- | ---------------- | ----------------------------- | ------- |
| 1   | _TODO_   | _TODO_           | _TODO_                        | _TODO_  |
| 2   | _TODO_   | _TODO_           | _TODO_                        | _TODO_  |
| 3   | _TODO_   | _TODO_           | _TODO_                        | _TODO_  |

**Overall reflection:** _TODO: where AI assistance sped things up, where its suggestions needed correcting, and how tests and manual checks were used to validate them._

## Possible next steps

- Password reset by email and email verification
- Calendar (`.ics`) export or email reminders for follow-ups
- Contacts per application (recruiter, interviewer) and interview rounds
- Attach the CV version used for each application
- Charts of applications per week
