# API reference

All endpoints are prefixed with `/api`. Protected requests use `Authorization: Bearer <token>`. JSON request bodies use `Content-Type: application/json`; image upload uses `multipart/form-data`.

## Authentication and profile

| Method | Path | Access | Request / response |
|---|---|---|---|
| `POST` | `/users` | Public, rate-limited | `{ name, email, password, ...address }`; creates a citizen account and returns account fields plus `token`. A submitted privileged role is rejected. |
| `POST` | `/users/login` | Public, rate-limited | `{ email, password }`; returns account fields plus `token`. |
| `GET` | `/users/profile` | Authenticated | Current account, report/adoption totals, and up to 10 recent activities. |

## Trees and reports

| Method | Path | Access | Request / response |
|---|---|---|---|
| `GET` | `/trees` | Public | Optional `page`, `limit` (maximum 100), `status`, `search`, and `needsAttention=true`; returns `{ trees, pagination }`. Valid statuses are `Healthy`, `Needs Water`, `Damaged`, and `Dead`. |
| `GET` | `/trees/stats` | Officer | Counts by status and planting totals for the last six months. |
| `GET` | `/trees/:qrCodeId` | Public | Tree details plus up to 20 verified reports. A MongoDB ID is also accepted. |
| `POST` | `/trees` | Volunteer or officer | Tree details: `species`, `plantationDate`, `latitude`, `longitude`, `locationType`, and uploaded `photoUrl`. Returns the created tree. |
| `POST` | `/trees/:qrCodeId/reports` | Authenticated | Accepts a QR code ID or MongoDB ID; `{ status, comment?, photoUrl }` creates a pending condition report. The response may include `notificationWarning` if officer notification delivery fails after the report is saved. |
| `GET` | `/trees/reports/mine` | Authenticated | Current account's recent reports; used by profile and volunteer views. |
| `GET` | `/trees/reports` | Officer | Pending reports by default; `?status=all` includes reviewed reports. |
| `PATCH` | `/trees/reports/:reportId/review` | Officer | `{ decision: "verified" | "rejected", reviewComment? }`. Only verified reports update tree status. The response may include `notificationWarning` if the review is saved but submitter notification delivery fails. |

## Uploads, adoption, and notifications

| Method | Path | Access | Request / response |
|---|---|---|---|
| `POST` | `/uploads` | Authenticated | One multipart field named `image`; JPEG/PNG/WebP, maximum 5 MB. Returns `{ url }`. |
| `GET` | `/adoptions/available` | Authenticated | Available non-dead trees not actively adopted. Optional `page`, `limit` (maximum 100), and `search`; returns `{ trees, pagination }`. |
| `GET` | `/adoptions/mine` | Authenticated | Current account's active adoptions. |
| `POST` | `/adoptions/:qrCodeId` | Authenticated | Accepts a QR code ID or MongoDB ID and starts an adoption for the selected tree. |
| `DELETE` | `/adoptions/:adoptionId` | Adopter or officer | Ends an active adoption. |
| `GET` | `/notifications` | Authenticated | Current account's notifications. |
| `PATCH` | `/notifications/read-all` | Authenticated | Marks the current account's notifications as read. |
| `PATCH` | `/notifications/:notificationId/read` | Notification owner | Marks one notification read. |
| `DELETE` | `/notifications/:notificationId` | Notification owner | Deletes one notification. |
| `GET` | `/maintenance` | Volunteer or officer | Paginated tasks assigned to the volunteer, or all tasks for an officer; includes unfiltered summary counts. |
| `GET` | `/maintenance/volunteers` | Officer | Paginated eligible volunteers; optional `search` by name/email. |
| `POST` | `/maintenance` | Officer | Creates a pending task for a registered tree: `{ qrCodeId, title, description, taskType, priority }`. |
| `PATCH` | `/maintenance/:taskId/assign` | Officer | Assigns or reassigns a pending task to an eligible volunteer: `{ assignedTo }`. |
| `PATCH` | `/maintenance/:taskId/start` | Assigned volunteer | Starts an assigned task or resumes one rejected for revision. |
| `PATCH` | `/maintenance/:taskId/complete` | Assigned volunteer | Submits in-progress work: `{ completionDetails, photoUrl? }`. |
| `PATCH` | `/maintenance/:taskId/review` | Officer | Reviews completed work: `{ decision: "verified" | "rejected", reviewComment? }`; a rejection requires a comment. |
| `GET` | `/health` | Public | `200` if the database is connected, otherwise `503`. |

Error responses use `{ "message": "..." }`. Pagination and list response shapes are part of the API contract; consumers should not treat list endpoints as bare arrays unless documented above.
