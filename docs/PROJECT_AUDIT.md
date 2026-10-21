# TreeOrbit Project Audit

**Audit scope:** Stage 1, repository state inspected on 2026-10-21.
**Purpose:** Record verified implementation status and prioritize follow-up work before changing application code.

## Executive summary

> **Historical baseline:** Sections 1â€“13 record the Stage 1 inspection. The implementation follow-up below supersedes those observations where it explicitly records a fix.

TreeOrbit is an existing React/Vite frontend and Express/Mongoose backend, not a blank project. It has a visual shell for tree discovery, account access, tree registration, condition reporting, adoption, notifications, and a municipal dashboard. The current backend persists users and trees and exposes a small set of matching HTTP routes.

Several important screens are still prototypes: some show sample records, simulate submissions, or display static statistics. Condition updates change the tree itself rather than creating a reviewable report. Adoption, durable notifications, profile activity, verification, and maintenance assignment have no backing API/model. Authentication and role enforcement require urgent attention before the application is used with real users.

The frontend production build succeeds, with a large-bundle warning. Frontend lint fails with 21 errors. The backend has no configured automated test suite; `npm test` intentionally exits with an error. Backend JavaScript syntax checks pass.

## 1. Existing features

- React 19, React Router, Vite, Tailwind CSS, Axios, and a Vite `/api` proxy to `localhost:5000`.
- Express API with MongoDB/Mongoose connection code, Helmet, CORS, Morgan, JSON parsing, and centralized not-found/error middleware.
- User model with citizen, volunteer, and officer roles; registration, login, and profile endpoints; bcryptjs password hashing; JWT creation and verification.
- Tree model with species, plantation date, coordinates, location type, status, QR ID, photo URL, planting user, and embedded maintenance history.
- Public tree listing and lookup by QR ID or Mongo ID; authenticated tree registration and condition update routes.
- Frontend route guards for signed-in users and selected roles, plus map, tree details, registration, profile, notification, adoption, and municipal pages.
- A seed script and a one-off HTTP registration script.

These features are present in code; their end-to-end behavior has not been verified against a running MongoDB-backed API.

## 2. Incomplete or prototype features

- **Condition reports:** `ConditionReport.jsx` uses a simulated photo upload and AI analysis, substitutes a mock tree when lookup fails, and simulates submission rather than sending a report. The only backend condition endpoint directly changes the tree status/photo.
- **Tree adoption:** `TreeAdoption.jsx` populates mock data and moves trees between local component state. There is no adoption API or persistence.
- **Notifications:** `Notifications.jsx` combines hard-coded sample alerts with alerts synthesized from the public tree list. There is no notification model or API; dismiss/read state is only in memory.
- **Municipal workflow:** the dashboard derives some counts from the unpaginated tree list, but the yearly planting chart is hard-coded. Review/reject, assignment, and â€œView Allâ€/â€œAssign Taskâ€ actions are not implemented.
- **User profile:** displayed points, adoptions, badges, and activity are hard-coded; only basic profile information has a backend endpoint.
- **Tree photos:** registration sends a fixed placeholder URL. There is no upload workflow, storage integration, or report-photo persistence.
- **QR scan:** the reporting screen's scan button has no scanning behavior. QR generation/search exists only in the unreferenced `TreeDashboard` component.
- **Frontend fallbacks:** map, tree detail, and dashboard error paths can display synthetic sample records or figures as if they were real data.
- No volunteer-specific dashboard or submitted-report history is implemented.

## 3. Routes and navigation

### Frontend routes

`App.jsx` defines `/`, `/map`, `/tree/:id`, `/login`, `/register`, `/profile`, `/notifications`, `/report`, `/adopt`, `/register-tree`, and `/dashboard`. Profile/notifications/report/adoption require sign-in; tree registration allows volunteer/officer; dashboard allows officer. There is no explicit catch-all/404 route.

Inconsistencies observed:

- Footer links to `/about`, which is not routed. `/contact` and `/privacy` are placeholder components in `App.jsx`.
- The route-level checks are client-side only and cannot enforce access to API operations.
- The mobile navigation exposes `/report` and `/notifications` to signed-out users even though those routes redirect to login.
- Logout from the desktop navigation navigates to login; the profile logout does not navigate.
- No alternate frontend versions were present in the inspected workspace, so no version-to-version comparison was made.

### Backend routes

| Method | Endpoint | Access in current code | Implemented behavior |
|---|---|---|---|
| POST | `/api/users` | Public | Creates user and returns profile fields plus JWT |
| POST | `/api/users/login` | Public | Checks password and returns profile fields plus JWT |
| GET | `/api/users/profile` | Authenticated | Returns the current user's profile |
| GET | `/api/trees` | Public | Returns all trees with planting-user name |
| POST | `/api/trees` | Authenticated; controller rejects citizen role | Creates tree and QR ID |
| GET | `/api/trees/:qrCodeId` | Public | Looks up QR ID, then Mongo ID |
| PUT | `/api/trees/:qrCodeId/condition` | Authenticated | Directly updates status/photo and appends maintenance entry |

The Vite proxy and backend `/api/users` and `/api/trees` prefixes are aligned.

## 4. Frontend/backend contract mismatches

- User registration/login/profile URLs and the basic tree list/detail/create URLs match existing routes.
- The condition-report form does not call the backend. The backend update route accepts only status/photo and has no report comment, review state, or verification contract.
- Tree details expect fields such as `plantedAt`, `lastUpdated`, and `reports`; the Tree model instead exposes `plantationDate`, Mongoose timestamps, and `maintenanceHistory`.
- The municipal screen expects useful summary/trend information, but no summary/statistics API exists; trend data remains static.
- Adoption, durable notifications, profile activity, report status/review, and maintenance assignment have no API endpoints.
- `AuthContext` stores the token but not the role in local storage. `Notifications.jsx` reads the role from local storage, so its volunteer/officer branches do not have a reliable role source.
- Tree creation uses an external placeholder `photoUrl`; the backend schema requires this URL, but there is no real photo upload contract.

## 5. Authentication and authorization

**High-priority verified issue:** public user registration accepts a client-provided `role` and persists it (`backend/controllers/userController.js`). Since `officer` and `volunteer` are permitted model roles, a caller can request an officer account and then pass the frontend officer-only route guard. Role must be assigned by trusted server policy; officer grants need a controlled administrative process.

Other findings:

- The tree condition route is protected only by authentication. Any authenticated account can change any tree's status and photo; no ownership, report submission, or officer verification rule is enforced.
- `officerOrAdmin` is imported by `treeRoutes.js` but unused. The database role enum does not include `admin`, although the middleware accepts it.
- JWT middleware verifies a token and loads its user, but does not explicitly reject a missing/deleted user before calling `next()`.
- JWT signing/verifying depends on `JWT_SECRET`; startup does not validate that it is configured.
- Tokens are kept in browser `localStorage`, which increases exposure if a cross-site scripting flaw is introduced.
- Registration/login have no explicit schema validation, request throttling, or lockout strategy. Duplicate-email handling is present but can race without handling the unique-index error consistently.
- Profile endpoints avoid returning the password, and registration/login use bcryptjs; no plaintext password storage was observed.

## 6. Database design and data integrity

- Only `User` and `Tree` models exist. `Tree` embeds a maintenance history, which is useful as an audit trail but is currently populated by direct condition updates.
- Coordinates are required but not constrained to valid latitude/longitude ranges. User coordinates/address are optional and similarly unvalidated.
- No report entity or report status/verification fields exist; no adoption, notification, or assignment relationship is persisted.
- There is a unique QR ID and unique email declaration, but no additional query/pagination indexes were found.
- `GET /api/trees` returns the entire collection, which is not suitable for the PRD's 10,000+ tree target.
- The seed script calls `Tree.deleteMany()` without an environment guard, so running it against a configured database deletes all existing tree records.
- `photoUrl` is required but is not checked for meaningful or trusted content.

## 7. Loading, error, and empty states

- Several pages have basic loading states; empty states exist for map results and adoption lists.
- Map and dashboard API failures fall back to sample data rather than clearly presenting the failure, which can make fabricated values appear authoritative.
- Tree details sets an error state but substitutes mock data on API failure, so the error state is not reached for ordinary request failures.
- Condition report treats failed tree lookup as a mock tree, and its submission always presents a simulated success.
- Notification fetch failures are only logged. Profile and adoption mock flows do not expose network state.
- Auth rehydration clears the token on any profile-request error, including transient server/network failures, without informing the user.
- Backend error responses include the exception message; stack traces are suppressed in production, but internal messages may still be exposed.

## 8. UI/UX and accessibility

- A consistent green-and-neutral palette and responsive layout patterns are present, but Tailwind classes, brand variables, and literal colors are mixed. `App.css` appears to be leftover starter styling and is not imported.
- Several buttons are decorative or have no action (QR scan, adoption report, dashboard actions, load more, share).
- Login inputs have visible labels without explicit `htmlFor`/input IDs; registration has several placeholder-only inputs. Icon-only navigation and controls lack accessible names.
- Clickable tree rows and condition options are `div` elements without keyboard semantics. Map status filters and forms need consistent focus and announcement behavior.
- Map and dashboard heights/layouts can be awkward on small screens; mobile navigation overlaps pages unless each page accounts for the bottom bar.
- Error/success feedback sometimes uses `alert()` or console logging instead of consistent inline status messages.
- Tree-detail coordinate rendering assumes coordinates are present and numeric; malformed/missing values can cause rendering errors.

## 9. Security and configuration

- `backend/.env` is tracked by Git. Its value was not printed or copied into this report. A redacted inspection found a non-placeholder `JWT_SECRET`; treat it as compromised and rotate it before using the project, and review/rotate any other real credentials in that file. Removing it from the current tree alone would not remove it from Git history.
- No root `.gitignore` or backend `.gitignore` exists. The frontend ignore file covers build/dependency files but does not establish a complete root policy for environment files.
- There is no `.env.example`; required environment variables and safe setup are undocumented.
- CORS is unrestricted (`cors()` defaults), and there is no rate limiting. Helmet is installed and enabled.
- Registration role escalation and unrestricted authenticated condition updates are authorization defects (see section 5).
- Request fields, coordinate ranges, image URLs, and content lengths lack explicit validation. Production error messages may disclose internal details.
- A placeholder/default local MongoDB URI is used when `MONGO_URI` is absent; production should require explicit configuration and fail closed.
- No automated dependency/security audit was run as part of this stage.

## 10. Build, lint, and testing

Checks run from the current worktree:

| Check | Result |
|---|---|
| `frontend`: `npm run build` | Passed; Vite 8 produced a production bundle. It warned that the minified JavaScript chunk is about 993 kB, above the 500 kB advisory threshold. |
| `frontend`: `npm run lint` | Failed with 21 ESLint errors across components/context/pages, primarily unused imports/variables and the React Fast Refresh export rule. |
| `backend`: `node --check` on backend JavaScript files | Passed. |
| `backend`: `npm test` | Failed by design: the script prints â€œError: no test specifiedâ€ and exits nonzero. |
| Backend startup / database-backed API tests | Not run. No automated API suite is configured, and a working MongoDB connection was not established/verified. |

No install or dependency changes were made by this audit. The frontend build generated ignored `frontend/dist` output.

## 11. Duplicate, obsolete, and structural files

- No alternate frontend implementation/version was found in the workspace.
- `frontend/src/components/TreeDashboard.jsx` is not imported by the active application. `frontend/src/App.css`, starter `react.svg`/`vite.svg`, and `hero.png` also have no active references found during the source search; confirm before removing any.
- The current source layout is small and mostly conventional, but backend folders are `controllers/`, `middlewares/`, `models/`, `routes/`, and `utils/`; there is no `config/`, `services/`, or automated `tests/` directory.
- The `backend/test_reg.js` file is a one-off HTTP registration request, not a test suite and has no assertions or cleanup.
- `backend/seedTrees.js` is demo-only and destructive to existing tree records.
- No duplicate component version was identified, and no obsolete file has been deleted.

## 12. Documentation

- `PRD.txt` and `PRD.pdf` are present. The text PRD describes citizen reporting, maps, tree registration, officer dashboard, photo verification, QR lookup, maintenance, and a 10,000+ tree scalability target. Adoption and AI health detection are listed as optional/open questions rather than must-have behavior.
- The root `README.md`, `docs/` directory, API/database/setup/testing/security documentation, and `.env.example` are absent.
- `frontend/README.md` is the default Vite template and does not document TreeOrbit.

## 13. Prioritized implementation plan

1. **Contain credential exposure and correct authorization.** Rotate the tracked non-placeholder JWT secret and any real credentials; create ignore/example configuration. Remove client-controlled role assignment and define a trusted officer provisioning path. Require authorization for condition changes and reject invalid/deleted-user tokens.
2. **Establish reliable startup and API validation.** Require environment configuration, await successful database connection before accepting requests, validate request bodies and coordinate bounds, normalize safe error responses, and add sensitive-route rate limits with restricted CORS.
3. **Define the core reporting workflow and API contract.** Add a persisted report/review model or an explicitly documented equivalent; implement report submission, photo handling requirements, officer verification/rejection, and authorized updates. Align tree details with actual model fields.
4. **Complete required tree workflows.** Implement accurate tree listing/detail/search/filter and scalable pagination; replace mock/fallback success-shaped data with visible loading/error/empty states. Add real dashboard aggregates and maintenance review actions.
5. **Decide optional and role-specific workflows.** Confirm requirements for adoption, notifications, badges/points, AI analysis, and volunteer dashboard; implement only selected features end-to-end with persistence and permission rules.
6. **Improve UI/accessibility.** Resolve dead links/actions, label/keyboard/accessibility issues, responsive layout issues, shared styling, and large-bundle splitting.
7. **Add focused automated coverage.** Test registration/login, role escalation prevention, unauthorized tree changes, validation, error paths, report review, and critical frontend journeys. Replace the placeholder backend test script.
8. **Document and deliver safely.** Add project setup, architecture, API, schema, testing, and security docs; verify ignore rules and secret-history remediation; preserve existing worktree changes and do not commit/push without review.

## Stage 1 delivery boundary

At the time of Stage 1, this audit was the only new file created. No application source or Git history was changed in that stage.

## Implementation follow-up

The following changes were made after the Stage 1 baseline:

- **Configuration/startup:** added ignored environment files and examples, required MongoDB/JWT configuration, startup validation, database-before-listen behavior, configurable CORS, bounded JSON parsing, a readiness health endpoint, centralized safe errors, and `/api`/`/uploads` Vite proxies.
- **Credential/authorization controls:** rotated the local JWT secret, removed the local backend environment file from Git's index, disabled public role assignment, added operator role promotion, rejected deleted-user tokens, limited authentication attempts, and required trusted roles for tree registration and municipal review. The old secret may still exist in Git history; see [Security](SECURITY.md).
- **Tree/report workflows:** added Mongo-backed list pagination/search/status filtering, tree statistics, photo upload with image-signature validation, citizen condition reports, officer verification/rejection, and verified report history on tree detail. QR payloads now resolve only to strictly validated tree identifiers.
- **Persistence and role views:** added adoption and notification models/endpoints, user profile aggregates/recent activity, a volunteer report dashboard, and an officer review dashboard. Map, report, adoption, notifications, profile, and dashboard screens now use persisted APIs rather than fabricated records or success responses.
- **Maintenance workflow:** added officer task creation, volunteer assignment/reassignment, owner-only task progress and completion, officer verification/rejection, revision flow, task summaries, and user-scoped notifications.
- **Consistency/performance:** enforced active-adoption uniqueness and concurrent transitions, paginated available-adoption results with a MongoDB join, added relevant query indexes, and added compensation/warnings around multi-document report and maintenance changes. Route-level lazy loading splits page dependencies.
- **Frontend contract and runtime fixes:** updated consumers for `{ trees, pagination }`, made map search/filter requests server-side, added camera QR scanning to condition reporting, fixed missing officer-dashboard animation/chart imports, added an About page and catch-all 404, and aligned user-facing workflow descriptions with the implemented review flow.
- **Automation/documentation:** added backend Node tests and project setup, architecture, API, schema, testing, and security documentation.

### Current validation state

| Check | Result |
|---|---|
| Backend `npm test` | Passed, 12 tests; MongoDB integration file is intentionally skipped without explicit opt-in |
| Backend `node --check` outside dependencies | Passed |
| Frontend `npm run lint` | Passed |
| Frontend `npm run build` | Passed after route-level lazy loading; no chunk exceeded 500 kB |
| Backend and frontend `npm audit` | 0 vulnerabilities after dependency updates |
| MongoDB-backed API/integration tests | All six integration groups passed against a uniquely named local disposable database |

### Remaining release work

- Multi-document report/tree/history/notification updates are not transactional; compensating updates and warnings do not eliminate crash windows. The local MongoDB service is standalone; transaction behavior was not verified.
- Local upload storage needs durable shared/object storage for production; orphan-file cleanup is not implemented.
- Physical camera behavior, device accessibility, and responsive rendering require manual testing.
- Contact and privacy pages still need owner-provided support and legal policy content before production.
- Review the final production bundle output and deployment-level Content Security Policy before release.
- The previous JWT secret remains in repository history unless the repository owner coordinates a history rewrite. Rotation is not history erasure.
