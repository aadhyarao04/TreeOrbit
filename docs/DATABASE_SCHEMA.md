# Data model

The application persists six Mongoose collections:

## User

Name, normalized unique email, password hash, role (`citizen`, `volunteer`, or `officer`), optional address and coordinates, profile photo, and timestamps. Passwords are excluded from JSON serialization.

## Tree

Species, plantation date, coordinates, location type, current verified status, unique QR code ID, photo URL, planting user, embedded maintenance history, and timestamps. `GET /trees` is paginated and status/search filters are applied in MongoDB.

## ConditionReport

Tree and submitting-user references, reported condition, comment, photo URL, review status (`pending`, `verified`, or `rejected`), reviewing officer, review comment/time, and timestamps. A pending report does not change the public tree status; an officer verification does.

## Adoption

Tree and adopter references, active/ended status, adoption/end dates, and timestamps. A partial unique index permits at most one active adoption per tree.

## MaintenanceTask

Tree, creator, volunteer assignee, and reviewing officer references; task type, priority, workflow state (`pending`, `assigned`, `in_progress`, `completed`, `verified`, or `rejected`), submitted completion details/photo, review comment/time, and timestamps. Indexes support volunteer task lists and officer status queues.

## Notification

Owning user, type, title/message, optional tree/report/maintenance-task references, read time, and timestamps. Reads, updates, and deletion are scoped to the authenticated owner.

The database enforces at most one active adoption per tree through a partial unique index. Condition reports and maintenance tasks use single-document conditional updates for workflow transitions. Related report/tree updates are compensated on detected failures, and maintenance verification reports history-update failures; neither path is atomic across documents. A process crash can still leave related records inconsistent. Use replica-set transactions or an outbox when those guarantees are required.
