# Setup and architecture

## Runtime

TreeOrbit has two separately managed npm applications:

- `frontend/`: React 19, React Router, Vite 8, Tailwind CSS, Axios, Recharts, and Google Maps.
- `backend/`: Express 5 API, Mongoose 9 persistence, JWT authentication, and local development image storage.
- MongoDB stores users, trees, condition reports, adoptions, notifications, and maintenance tasks.

The browser calls `/api`; Vite proxies this path and `/uploads` to the backend during development. A production reverse proxy must route both paths to the API host and serve the frontend over HTTPS. Route-level React lazy loading keeps large page dependencies out of the initial application bundle.

Browser QR scanning requires camera permission and a secure context (HTTPS in deployment; localhost is permitted during development).

## Environment

Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes | Random signing secret, at least 32 characters |
| `PORT` | No | API port, defaults to `5000` |
| `NODE_ENV` | No | Runtime mode |
| `CORS_ORIGINS` | Production | Comma-separated browser origins; development defaults to Vite localhost |

Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Required | Description |
|---|---|---|
| `VITE_API_PROXY_TARGET` | No | Backend address for the Vite development proxy |
| `VITE_GOOGLE_MAPS_API_KEY` | For map | Browser-restricted Google Maps JavaScript API key |

Frontend variables are public build-time values. Never put a server secret in a `VITE_` variable.

## Startup and health

The API validates configuration, connects to MongoDB, and only then starts listening. `GET /api/health` returns `200` when MongoDB is connected and `503` otherwise. The health endpoint does not expose connection strings or credentials.

## Roles

Registration always creates a citizen. Trusted operators promote existing accounts through `npm run set-user-role -- <email> <citizen|volunteer|officer>`. Tree registration is available to volunteers and officers; report review and municipal statistics are officer-only. The frontend route guards are for user experience; backend authorization is authoritative.

Officers can create, assign, and review maintenance tasks. Assigned volunteers can start work, submit completion details, and revise a rejected submission. Each transition is validated and ownership-checked by the backend.

## Image storage

Uploaded JPEG, PNG, or WebP images are limited to 5 MB, checked against file signatures, assigned random names, and stored under `backend/uploads/`. This local-disk implementation is for development or single-instance deployments with persistent storage. Production deployments should use durable shared/object storage and configure the reverse proxy to serve the resulting URLs. Orphaned uploads are not currently garbage-collected.
