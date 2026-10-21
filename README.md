# TreeOrbit

**Map trees. Report their needs. Help cities keep them thriving.**

TreeOrbit is a community and municipal tree-monitoring application. Citizens and volunteers can discover registered trees and submit photo-backed condition reports; municipal officers review those reports and use verified tree-health data to guide care.

## The problem and objectives

Urban tree records and follow-up observations can be fragmented. Communities may not know where trees are or which ones need attention, while municipal teams need a traceable way to review observations.

TreeOrbit aims to:

- Keep a searchable, map-based record of registered trees.
- Let authenticated community members submit condition observations with photos.
- Ensure only authorized municipal officers verify reports and update the public tree condition.
- Provide role-appropriate views for citizens, volunteers, and officers.
- Keep adoptions, notifications, and report activity tied to real persisted records.

## Proposed solution and features

- Public tree map, server-side species/ID search and status filters, paginated results, and tree detail pages.
- Citizen registration and login. New accounts are citizens; an operator must grant volunteer/officer roles.
- Volunteer/officer tree registration with generated QR identifiers and image uploads.
- Authenticated condition reporting, QR-camera scanning or manual ID entry, and officer review.
- Verified report history and current tree status.
- Optional tree stewardship/adoption records and user-scoped notifications.
- Profile statistics and recent activity; volunteer report history.
- Officer dashboard with real status totals, recent monthly plantings, trees needing attention, and pending report review.
- Maintenance tasks officers can create, assign, and review, with volunteers able to report and revise completed work.

## Target users and roles

| Role | Capabilities |
|---|---|
| Public visitor | Browse and search registered trees and view tree details |
| Citizen | Submit reports, adopt a tree, view their profile and notifications |
| Volunteer | Citizen capabilities plus tree registration and submitted-report dashboard |
| Municipal officer | Volunteer capabilities plus municipal statistics and condition-report review |

Role enforcement is performed by the backend. The frontend route guards are not an authorization boundary.

## Technology stack

- Frontend: React 19, React Router 7, Vite 8, Tailwind CSS 4, Axios, Recharts, Google Maps JavaScript API, and `html5-qrcode`.
- Backend: Node.js, Express 5, Mongoose 9, MongoDB, JSON Web Tokens, bcryptjs, Helmet, CORS, Multer, and the built-in Node test runner.
- Development: npm workspaces are not used; frontend and backend have separate package manifests and lockfiles.

## Architecture overview

The React single-page application calls the Express JSON API under `/api`. Vite proxies `/api` and `/uploads` to the backend in local development. The API authenticates bearer tokens, applies role checks, validates request data, and persists users, trees, reports, adoptions, notifications, and maintenance tasks in MongoDB. Tree photos and report photos are written to local backend disk storage in the current implementation.

The report path is: citizen submits a report â†’ report is stored as pending â†’ officers review it â†’ a verified report changes current tree status â†’ the submitter is notified. A failed notification is reported as a warning when the core action has already been persisted.

See [architecture](docs/ARCHITECTURE.md), [API documentation](docs/API_DOCUMENTATION.md), and [database schema](docs/DATABASE_SCHEMA.md).

## Project structure

```text
backend/
  config/       Environment and MongoDB connection configuration
  controllers/  HTTP request handlers
  middlewares/  Authentication, role checks, and error responses
  models/       Mongoose schemas
  routes/       API route and authorization wiring
  scripts/      Operator utilities, including role promotion
  services/     Shared application services
  tests/        Unit, HTTP, and optional MongoDB integration tests
  utils/        Validation and image signature helpers
frontend/
  src/components/ Shared UI components
  src/context/    Authentication context and hooks
  src/pages/      Route-level screens
  src/utils/      API client and upload helper
docs/             Setup, API, schema, testing, security, and audit documents
```

## Prerequisites

- Node.js 20.19+ or 22.12+ (required by Vite 8), with npm.
- A MongoDB version supported by Mongoose 9. MongoDB must be reachable by the backend.
- A Google Maps API key restricted to the deployed site origins and required Maps APIs for interactive maps.
- For browser QR scanning in deployment, a secure HTTPS context and user-granted camera access. Localhost is permitted for development.

## Installation and local setup

Use two PowerShell terminals from the repository root.

### Backend

```powershell
Set-Location .\backend
npm ci
Copy-Item .env.example .env
```

Edit `backend/.env`:

```dotenv
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/treeorbit
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters-long
CORS_ORIGINS=http://localhost:5173
```

Replace the JWT placeholder with a unique random secret of at least 32 characters. Keep the value private and never commit `.env`.

Start the API:

```powershell
npm run dev
```

The API validates configuration, connects to MongoDB, and only then listens. `GET http://localhost:5000/api/health` returns `200` when the database is connected and `503` otherwise.

### MongoDB

For a local MongoDB Community Server installation, start the Windows MongoDB service from an elevated PowerShell if it is not already running:

```powershell
Start-Service MongoDB
```

Alternatively, use a MongoDB Atlas URI in `MONGO_URI` and configure network access and a least-privilege database user. Integration tests require a separate disposable database; see [testing](docs/TESTING.md). Never point tests at a development or production database.

### Frontend

In a second PowerShell terminal:

```powershell
Set-Location .\frontend
npm ci
Copy-Item .env.example .env
```

Set the browser-restricted key in `frontend/.env`:

```dotenv
VITE_API_PROXY_TARGET=http://localhost:5000
VITE_GOOGLE_MAPS_API_KEY=your-browser-restricted-key
```

Start Vite:

```powershell
npm run dev
```

Open the local URL Vite prints (normally `http://localhost:5173`). `VITE_` variables are public build-time configuration, not secrets.

## Trusted role promotion

Public registration always creates a citizen. An authorized operator can promote an existing account from `backend/`:

```powershell
npm run set-user-role -- user@example.com volunteer
npm run set-user-role -- officer@example.com officer
```

Use this utility only with trusted backend access and the intended database configured.

## Tests and quality checks

```powershell
# Backend unit and HTTP checks
Set-Location .\backend
npm test

# Optional MongoDB-backed integration suite: use a disposable database name
# beginning with treeorbit_test_ (never a real development/production DB).
$testDatabase = "treeorbit_test_$([guid]::NewGuid().ToString('N'))"
$env:TREEORBIT_TEST_MONGO_URI = "mongodb://127.0.0.1:27017/$testDatabase"
try {
  npm run test:integration
  if ($LASTEXITCODE -ne 0) { throw "Integration tests failed." }
} finally {
  Remove-Item Env:TREEORBIT_TEST_MONGO_URI
}

# Frontend
Set-Location ..\frontend
npm run lint
npm run build
```

The integration test suite drops only the uniquely named database supplied in `TREEORBIT_TEST_MONGO_URI`. Review [testing documentation](docs/TESTING.md) before running it.

## API and database overview

Authenticated route groups include `/users`, `/trees`, `/uploads`, `/adoptions`, `/notifications`, and `/maintenance`; the QR scanner only supplies a validated tree identifier to these normal API workflows.

All routes are prefixed with `/api`; authenticated routes use `Authorization: Bearer <token>`. Main route groups are `/users`, `/trees`, `/uploads`, `/adoptions`, and `/notifications`; readiness is at `/health`. Tree list results are paginated objects, not arrays. Details and request shapes are documented in the [API reference](docs/API_DOCUMENTATION.md).

MongoDB collections are `users`, `trees`, `conditionreports`, `adoptions`, `notifications`, and `maintenancetasks`. Reports reference trees, submitting users, and reviewing officers; adoptions reference trees and adopters; notifications are owned by a user. See [database schema](docs/DATABASE_SCHEMA.md).

## Security notes

- `.env` files are ignored; `.env.example` files contain placeholders only.
- Passwords are hashed, registration cannot assign privileged roles, and backend routes enforce access.
- Uploads are restricted by size/type and checked against file signatures; storage is local disk for now.
- The prior tracked JWT credential has been rotated locally and removed from the current index, but may remain in Git history. Coordinate history cleanup before publishing; rotation alone does not erase old commits.
- Browser tokens currently use `localStorage`; review the CSP/XSS and session-storage trade-offs before public production.

See [security notes](docs/SECURITY.md) for deployment requirements and remaining risks.

## Deployment

No deployment has been performed or verified. Before deployment:

1. Provision MongoDB and a least-privilege database account; configure `MONGO_URI`.
2. Set a unique high-entropy `JWT_SECRET`, `NODE_ENV=production`, `PORT`, and exact comma-separated `CORS_ORIGINS`.
3. Build the frontend with the production `VITE_API_PROXY_TARGET` and a restricted `VITE_GOOGLE_MAPS_API_KEY`.
4. Serve the frontend over HTTPS and route `/api` and `/uploads` to the backend.
5. Provide durable shared object storage for uploaded images (the current local disk storage is not suitable for ephemeral or horizontally scaled servers).
6. Configure backups, monitoring, request limits, and a production CSP compatible with Maps and the QR camera.

Details are in [setup and deployment documentation](docs/SETUP_GUIDE.md).

## Known limitations

- MongoDB integration tests require a disposable test database and may not run in every environment.
- Report review and maintenance verification span multiple MongoDB documents and are not yet protected by a transaction/outbox. Compensating updates and explicit warnings cover detected failures, but cannot eliminate crash windows.
- Local uploads need durable shared/object storage for production; orphaned-file cleanup is not implemented.
- The frontend now lazy-loads route pages; review bundle output after future dependency or routing changes.
- Contact and privacy routes need owner-provided support/legal content before production.
- Physical-camera QR behavior and responsive layouts require manual testing on actual supported devices.

## Future improvements

- Add transactional/outbox handling for multi-document actions where deployment topology supports it.
- Add durable image storage and orphan cleanup.
- Improve production CSP and browser session protection.
- Complete real support/privacy content and conduct device-level accessibility testing.

## Screenshots

No verified screenshots are currently maintained. Add screenshots here after capturing the running application; do not treat build output as visual verification.

## Contribution and licensing

Keep changes focused, run the relevant backend/frontend checks, and never commit secrets, local databases, uploads, or build artifacts. The package manifests currently declare ISC, but a repository-level `LICENSE` file is not present; confirm licensing with the project owner before redistribution.
