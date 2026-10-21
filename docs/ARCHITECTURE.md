# Architecture

## Components

```text
Browser (React, React Router, Vite)
  â”œâ”€â”€ public map, tree detail, account, report, adoption, and task pages
  â”œâ”€â”€ bearer token on authenticated API requests
  â””â”€â”€ camera QR scan â†’ validated tree identifier â†’ normal authenticated API
                  â”‚
                  â–¼
             Express API (/api)
  â”œâ”€â”€ configuration, CORS, security headers, body parsing, request logging
  â”œâ”€â”€ authentication and role middleware
  â”œâ”€â”€ request validation and controllers
  â”œâ”€â”€ notification service and image-signature checks
  â””â”€â”€ Mongoose models and indexes
          â”‚                   â”‚
          â–¼                   â–¼
       MongoDB          backend/uploads (local disk)
```

## Request and authorization flow

Vite proxies `/api` and `/uploads` to Express during local development. The backend validates configuration, connects to MongoDB, and only then listens. Authenticated routes validate a bearer token, reload its account, and apply role checks at the API boundary; client-side route guards are for navigation only.

New registrations are citizens. A trusted operator uses the backend role-management script to promote accounts. Volunteers/officers can register trees; citizens and volunteers can submit condition reports; officers review reports and maintenance work. Maintenance task lists are scoped to assigned volunteers and include full task access only for officers.

QR values can be a generated 10-character identifier or a 24-character MongoDB identifier. The scanner accepts a raw identifier or supported tree URL payload, then passes only the validated identifier to the ordinary protected workflow. QR data is never treated as an authorization credential.

## Persisted workflows

- **Condition reporting:** store a pending report and notify officers. Pending reports do not change public tree status. Officer review uses a conditional report update; verification updates tree status, and a failed tree update triggers an attempted compensating report rollback.
- **Adoption:** a partial unique index guarantees at most one active adoption per tree. The available-tree endpoint joins against active adoptions in MongoDB and paginates results rather than materializing every adopted tree ID in the Node process.
- **Maintenance:** officers create and assign tasks; assigned volunteers start, complete, and revise rejected work; officers verify or reject completion. Conditional single-document updates prevent invalid or duplicate transitions. Verified work is also appended to the tree's maintenance history.
- **Notifications:** each notification is scoped to its owner and may reference a tree, report, or maintenance task. Delivery failures after saving core records are returned as explicit warnings and logged.

## Consistency and deployment constraints

MongoDB standalone deployments do not support multi-document transactions. Report review uses a compensating update; maintenance review records the task before updating tree history. Detected failures are surfaced, but a process crash can leave partial state. A replica set, transaction handling, or an outbox is needed for stronger multi-document guarantees.

Images are stored under `backend/uploads/` with generated names after size, MIME, and file-signature checks. This is not durable shared storage for ephemeral or horizontally scaled deployments. Use persistent object storage and backups before production.

The frontend uses route-level lazy loading to split major pages and their large dependencies from the initial bundle. The production build output should still be checked for chunk warnings after dependency or route changes.
