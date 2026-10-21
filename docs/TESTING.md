# Testing and validation

## Automated checks

Run from the respective application directory:

```powershell
# backend
npm test

# frontend
npm run lint
npm run build
```

The backend Node test runner currently covers environment validation, request validation, image signature detection, health behavior while disconnected, unknown routes, and malformed JSON. Frontend lint checks source files and the production build verifies the Vite bundle.

## Integration testing

The optional MongoDB API integration suite covers user registration/login and role escalation, tree registration/list/detail/profile access, report review and deleted-tree handling, concurrent adoption and ending, maintenance assignment/work/review, notification ownership, and upload signature/storage behavior.

The suite refuses to run without `TREEORBIT_TEST_MONGO_URI`. It accepts only local MongoDB hosts and a fresh database name matching `treeorbit_test_<32 hex characters>`. It refuses a database with collections, and drops only the fresh database it successfully claimed. Never point it at a development, staging, Atlas, or production database. Each run requires a new name.

From `backend/` in PowerShell:

```powershell
$testDatabase = "treeorbit_test_$([guid]::NewGuid().ToString('N'))"
$env:TREEORBIT_TEST_MONGO_URI = "mongodb://127.0.0.1:27017/$testDatabase"
try {
  npm run test:integration
  if ($LASTEXITCODE -ne 0) { throw "Integration tests failed." }
} finally {
  Remove-Item Env:TREEORBIT_TEST_MONGO_URI
}
```

The integration suite uses a standalone local MongoDB safely for its current workflows. It does not demonstrate transactional behavior. Multi-document consistency still needs tests on a replica set if transactions or an outbox are introduced.

## Manual release checklist

- [ ] Start MongoDB and the backend; confirm `/api/health` returns `200` only after the database is connected.
- [ ] Start the frontend, register a citizen, log in, refresh, and verify protected routes stay protected.
- [ ] Promote test accounts through the trusted role-management script; confirm a citizen cannot register as an officer or access officer routes/APIs.
- [ ] Register a tree as a volunteer, then verify map search, status filters, detail view, QR identifier, and pagination.
- [ ] Submit a condition report with an image; verify it remains pending and does not change public tree status until an officer verifies it.
- [ ] As an officer, reject a report with a note and verify the submitter receives a notification; then verify another report and confirm tree status/history.
- [ ] Exercise adoption availability, pagination, concurrent single-adoption protection, ownership checks, and ending/re-adopting a tree.
- [ ] Submit a notification read/delete request as another account and confirm it is denied without affecting the owner's notification.
- [ ] Create and assign a maintenance task as an officer; confirm only volunteers can be assigned and that each volunteer sees only their own tasks.
- [ ] As the assigned volunteer, start the task, submit completion details, and confirm invalid transitions or another volunteer's access are rejected.
- [ ] Verify the task as an officer; also test rejection with a note, volunteer revision, and a second review.
- [ ] Upload valid JPEG/PNG/WebP files and invalid or oversized files; confirm generated file names and clean rejection.
- [ ] Test QR payload parsing using a plain ID, `/tree/<id>` URL, `?id=<id>` URL, and malformed/foreign URLs. Verify manual ID entry still works.
- [ ] On a supported HTTPS device, grant camera access, scan a valid tree QR code, deny access, and test a device without a camera. Confirm the scanner stops after leaving the screen.
- [ ] Check keyboard navigation, focus states, labels, validation errors, mobile layout, and screen-reader announcements.
- [ ] Before release, resolve the credential-history finding, fill in owner-approved contact/privacy content, and review production CSP, upload storage, backups, and monitoring.

## Build note

Record the final Vite bundle output with release checks. A build success is not a substitute for checking chunk warnings or manually validating the browser experience.
