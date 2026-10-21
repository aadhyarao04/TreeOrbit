# Security and deployment notes

- Never commit `.env` files or expose server credentials through frontend `VITE_` variables. Use a different, randomly generated `JWT_SECRET` in every environment and rotate it after exposure.
- The prior repository state contained a non-placeholder JWT secret in a tracked environment file. The local secret has been rotated and the environment file removed from the index, but rotating a credential does not remove it from Git history. Before sharing or publishing the repository, coordinate a history rewrite and invalidate any credential that may remain usable.
- Public registration cannot grant volunteer/officer roles. Promotion requires trusted operator access to the backend role-management script.
- API routes enforce authentication and roles server-side. JWTs are held in browser `localStorage`; mitigate XSS through careful output handling, dependency hygiene, and a restrictive Content Security Policy before production.
- The maintenance API restricts creation, assignment, and review to officers, and task progress/completion to the assigned volunteer. Tree QR values are parsed/validated as identifiers; QR payloads never grant authentication or authorization.
- Report review checks tree existence before changing review state and attempts a compensating rollback if the tree update fails. Maintenance verification records tree history after task review. These multi-document operations are not transactional; a process crash or failed compensation/history write can leave partial state. Responses/logs surface detected failures. Use a replica set with transactions or an outbox if stronger consistency is required.
- Configure `CORS_ORIGINS` to exact trusted origins. Use HTTPS and restrict the Google Maps key by allowed referrers and enabled APIs.
- Image uploads are authenticated, size-limited, MIME-filtered, signature-checked, and randomly named. Local disk uploads require persistent backups and are not suitable for ephemeral or horizontally scaled hosting.
- Keep the MongoDB service private, use a least-privilege database account, enable backups, and avoid logging tokens, passwords, or connection strings.
- Run `npm audit --omit=dev` for production dependency review. Development dependency advisories should be reviewed separately; avoid force-upgrading tools without compatibility testing.
- Configure production request logging, rate limits at the edge, security headers, backup/retention policy, and monitoring for failed login/upload traffic before public launch.

## Review status

The scoped security review of the current maintenance, QR, report-review, and adoption changes found no additional vulnerabilities. The known medium-severity issue is the credential present in Git history: the local secret was rotated and `backend/.env` is staged for removal, but the old value may remain in earlier commits. Do not publish until the repository owner coordinates history cleanup and confirms credential invalidation. Do not rewrite shared history without that coordination.
