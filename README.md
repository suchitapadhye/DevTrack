# DevTrack

DevTrack is a collaborative project and task management app for students, developers, and small software teams. It gives project owners and members one place to organize work, assign tasks, follow deadlines, and discuss task details.

## The problem and workflow

Small teams often split plans across chat, notes, and spreadsheets. DevTrack groups that work by project:

1. A user registers or signs in.
2. A user creates a project and invites teammates by account email.
3. Project members create tasks, assign eligible members, set priorities and due dates, and update status.
4. Members use the task list or Kanban board and discuss work in task comments.
5. The dashboard summarizes only projects available to the signed-in user.

## Features

- JWT registration, login, session restoration, and protected routes.
- Project creation, editing, membership management, and owner-only deletion.
- Task creation, editing, assignment, status and priority, due dates, filters, search, sorting, and pagination.
- List and Kanban project views, with an assigned-to-me board filter.
- Task comments with author and project-owner deletion rules.
- User-scoped dashboard statistics, project progress, recent task updates, and upcoming or overdue deadlines.
- Responsive React interface with loading, error, empty, confirmation, and toast states.

## Technology

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, React Context, Lucide React, React Hot Toast.
- **Backend:** Node.js (ES modules), Express, MongoDB, Mongoose, JWT, bcryptjs, Zod, Helmet, CORS, express-rate-limit.
- **Testing:** Node.js built-in test runner (`node:test`) and Node's built-in `fetch` for HTTP integration checks against a dedicated MongoDB test database.

## Architecture

The repository separates the Vite application in `client/` from the Express API in `server/`.

### Backend

- `routes/` declares endpoints and attaches authentication and Zod validation.
- `controllers/` translates HTTP requests to service calls and standard API responses.
- `services/` contains authentication, project, task, dashboard, membership, and comment business logic.
- `models/` defines Mongoose schemas, references, timestamps, and indexes.
- `middleware/` handles authentication, request validation, and centralized errors.
- `config/` and `utils/` hold database connection and shared response/error helpers.

### Frontend

- `pages/` holds routed screens; `layouts/` provides the protected app shell.
- `components/` holds shared forms, project/task cards, the Kanban board, and dashboard panels.
- `services/` contains Axios API calls; `hooks/` manages page-level data loading; `context/` holds authentication state.
- `styles.css` and the Tailwind configuration keep the visual system consistent.

The browser calls the API through the Axios services and sends the JWT as a Bearer token. Express authenticates and validates requests, then services apply project membership and ownership rules before reading or updating Mongoose documents. Dashboard totals are calculated by a MongoDB aggregation scoped to the user's accessible project IDs.

## Prerequisites

- Node.js 20.19 or newer and npm.
- A MongoDB connection string. MongoDB Atlas is suitable; local MongoDB also works for development.

## Install and run

From the repository root:

```bash
npm install
npm --prefix server install
npm --prefix client install
```

Copy `server/.env.example` to `server/.env`, then set `MONGODB_URI` and a randomly generated `JWT_SECRET` with at least 32 characters. Keep the credentials in the local ignored `.env` file. Do not commit it or paste secrets into issue reports or chat.

The client API URL defaults to `http://localhost:5000/api`. To use another API origin, copy `client/.env.example` to `client/.env.local` and set `VITE_API_URL`.

Start both development processes at the root:

```bash
npm run dev
```

The Vite client is served at `http://localhost:5173` and the API at `http://localhost:5000`. The API's `CLIENT_URL` must match the browser origin. You can also run either process separately with `npm run dev:client` or `npm run dev:server`.

Build the client with `npm run build`. Start the API with `npm start` after configuring its environment.

## MongoDB Atlas setup

1. Create an Atlas cluster and a database user with access only to the DevTrack database(s) needed for this app.
2. Allow the development machine's IP in the Atlas network access list. Avoid broad `0.0.0.0/0` access for a real deployment.
3. Copy the Atlas application connection string into `server/.env` as `MONGODB_URI`; replace the Atlas placeholders locally and URL-encode special characters in the password.
4. For tests, create a **separate test database**, preferably on a separate test cluster/user. Its database name must end in `_test` or `-test`, for example `devtrack_test`.
5. Set `MONGODB_TEST_URI` only in the local test shell or CI secret store. The test suite refuses database names without the test suffix and never falls back to `MONGODB_URI`.

The test suite clears its User, Project, Task, and Comment collections before each integration case. Never point `MONGODB_TEST_URI` at a development or production database.

### Run tests against the isolated test database

From `server/`, set the environment variable in your terminal (using your own test-only Atlas connection string) and run:

```powershell
$env:MONGODB_TEST_URI = 'mongodb+srv://<test-user>:<encoded-test-password>@<test-cluster>/<devtrack_test>?retryWrites=true&w=majority'
npm test
Remove-Item Env:MONGODB_TEST_URI
```

Replace the placeholders locally. Do not send the URI or password in chat. The suite validates the database name before connecting and deleting test records.

## API

All responses use `{ success, message, data }` or `{ success: false, message, errors? }`. Routes marked **Bearer** require `Authorization: Bearer <token>`. Project and task data are scoped to the authenticated user's project access.

| Method | Endpoint | Access and purpose |
|---|---|---|
| POST | `/api/auth/register` | Public; register with `name`, `email`, `password` |
| POST | `/api/auth/login` | Public; login with `email`, `password` |
| GET | `/api/auth/me` | Bearer; current user |
| GET | `/api/dashboard/stats` | Bearer; scoped project/task totals, project progress, recent tasks, deadlines |
| POST | `/api/projects` | Bearer; create project |
| GET | `/api/projects` | Bearer; list owned/member projects |
| GET | `/api/projects/:id` | Bearer; project owner/member |
| PUT | `/api/projects/:id` | Bearer; project owner |
| DELETE | `/api/projects/:id` | Bearer; project owner; cascades tasks and comments |
| POST | `/api/projects/:id/members` | Bearer; project owner; body `{ email }` |
| DELETE | `/api/projects/:id/members/:userId` | Bearer; project owner; unassigns removed member's tasks |
| POST | `/api/projects/:projectId/tasks` | Bearer; project owner/member; create task |
| GET | `/api/projects/:projectId/tasks` | Bearer; project owner/member; supports status, priority, assignee, title search, sort, page, and limit |
| GET | `/api/tasks/:id` | Bearer; project owner/member |
| PUT | `/api/tasks/:id` | Bearer; project owner or task creator |
| PATCH | `/api/tasks/:id/status` | Bearer; project owner, task creator, or current assignee |
| DELETE | `/api/tasks/:id` | Bearer; project owner or task creator; deletes task comments |
| POST | `/api/tasks/:id/comments` | Bearer; project owner/member; body `{ content }` |
| GET | `/api/tasks/:id/comments` | Bearer; project owner/member |
| DELETE | `/api/comments/:id` | Bearer; comment author or project owner |
| GET | `/api/health` | Public; API health response |

Task list query parameters are `status` (`todo`, `in_progress`, `completed`), `priority` (`low`, `medium`, `high`), `assignedTo`, `search`, `sortBy` (`dueDate`, `createdAt`, `updatedAt`, `title`, `priority`), `order` (`asc`, `desc`), `page`, and `limit` (maximum 100).

## Tests and known limitations

The backend test command is `npm test` from `server/`. It always runs database-free HTTP, auth rejection, validation, and error-sanitization checks. Database-backed authentication, project, membership, task, comment, cascade, and dashboard integration cases run only when `MONGODB_TEST_URI` is set to a separate `_test` or `-test` database.

**Current QA run:** 4 tests passed, 0 failed, and the database-backed integration suite was skipped because `MONGODB_TEST_URI` was not available. No MongoDB-backed behavior is claimed as verified. The frontend production build passed. `npm audit` reported 0 vulnerabilities for root, server, and client dependencies after the security updates. No lint script is currently configured.

Task/project cascades run child-first in service code and are intentionally non-transactional to work with standalone local MongoDB. A failure during cleanup stops before deleting the parent, but concurrent task/comment writes racing a cascade are not protected by a multi-document transaction. Member add/remove and task assignment changes use atomic document updates where possible, but there is no transaction serializing a concurrent add/remove/assignment sequence. For strict cross-document atomicity, use a replica-set deployment and add transaction support with corresponding integration coverage.

JWTs are persisted in `localStorage` for the existing Bearer-token approach, so browser JavaScript can access them. The app has no activity-history collection; the dashboard uses actual task `updatedAt` records instead. Browser user flows and responsive layouts still require manual verification (see below).

## Screenshots and manual browser checklist

No screenshots are included because no genuine authenticated app session was available during QA. The `screenshots/` directory contains a capture checklist only. Capture real screens after starting the app with a test database and account:

- Login and registration.
- Dashboard with real project/task records.
- Project details and task list.
- Project Kanban board, including the assigned-to-me filter.
- Task details and comments.

Also check registration/login/logout, project create/edit/delete and membership actions, task create/edit/delete, assignment, status updates (including a denied update), comments, dashboard empty/error states, and navigation at desktop, tablet, and mobile widths. Do not use seeded or fabricated API data in assessment screenshots.

## AI development experience

Codex assisted with the Phase 4 repository review, focused reliability and documentation updates, and running the checks reported above. Code0 activity is documented separately below and is intentionally not inferred from Codex use.

## Code0 usage (complete with genuine activities)

The assessment asks for 3-5 genuine Code0 activities. The following rows are placeholders; replace them with your actual Code0 history before submission. Do not describe Codex work as Code0 work.

| Task | What Code0 helped with | What I independently verified | Outcome |
|---|---|---|---|
| [Activity 1 - confirm actual task] | [Describe actual Code0 assistance] | [Describe your actual review, test, or correction] | [Verified outcome] |
| [Activity 2 - confirm actual task] | [Describe actual Code0 assistance] | [Describe your actual review, test, or correction] | [Verified outcome] |
| [Activity 3 - confirm actual task] | [Describe actual Code0 assistance] | [Describe your actual review, test, or correction] | [Verified outcome] |
| [Optional activity 4] | [Actual assistance] | [Actual verification] | [Verified outcome] |
| [Optional activity 5] | [Actual assistance] | [Actual verification] | [Verified outcome] |

## Submission checklist

- [ ] Configure local server and client environment files; keep credentials untracked.
- [ ] Run the integration suite against a dedicated test database and record its actual result.
- [ ] Complete the manual browser checklist and capture genuine screenshots.
- [ ] Replace the Code0 placeholders with 3-5 genuine activities.
- [ ] Review `git status`, stage only source/docs/lock files, and confirm `.env`, `node_modules`, `dist`, and logs are excluded.
- [ ] Commit and push the finished project to the assessment repository.
