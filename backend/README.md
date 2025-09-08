Backend (PHP + MySQL)

Overview
- Simple REST API to store and retrieve pothole detection events from the mobile app.
- Stack: PHP (no framework) + MySQL (PDO) + JSON responses.

Routes
- GET /api/health: Health check and DB connectivity.
- GET /api/events: List recent events. Query params: `limit` (default 100, max 500), `since_ts` (optional, ms since epoch).
- GET /api/events/{id}: Fetch one event by ID.
- POST /api/events: Create an event (automatic or manual).
- POST /api/users: Create a user account (email, password, optional name).
- POST /api/login: Login with email/password; returns bearer token.
- GET /api/me: Returns current user (requires Authorization: Bearer <token>).
- POST /api/logout: Invalidates the current token.

POST /api/events JSON body
- device_id: string (optional, header `X-Device-Id` also accepted)
- type: "auto" | "manual" (default: "auto")
- severity: "Leve" | "Media" | "Severa" (optional, for manual)
- lat: number (-90..90)
- lon: number (-180..180)
- ts: integer (ms since epoch; default now)
- delta: number (optional)
- mag: number (optional)
- jerk: number (optional)
- speedKmh: number (optional)
- image_base64: base64 string without data URL prefix (optional)
- image_mime: "image/jpeg" | "image/png" (optional)

Setup
1) Requirements
   - PHP 8.0+ with PDO MySQL extension
   - MySQL 8.x (or compatible)

2) Configure environment
   - Copy `config.local.example.php` to `config.local.php` and set DB credentials, or
   - Set environment variables: `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_PORT` (optional).
   - Charset must be a valid MySQL charset like `utf8mb4` (not a collation). Collation can be set via `DB_COLLATION` (e.g. `utf8mb4_unicode_ci`).

3) Create database and tables
   - Import `schema.sql` into your MySQL server.

Users
- Table `users` stores accounts: `email` (unique), `name`, `password_bcrypt` (primary credential), `password_sha512` (peppered fingerprint), `created_at`.
- Passwords are hashed with `bcrypt`, and a SHA‑512 hash is also stored using an optional pepper `PASSWORD_PEPPER`.
- To set a pepper, define env var `PASSWORD_PEPPER` (recommended in production).

4) Run locally (PHP built-in server)
   - From repo root:
     php -S 0.0.0.0:8080 -t backend/public backend/public/index.php
   - Test: http://localhost:8080/api/health

Notes
- CORS: Wide-open for development; adjust origins in `src/Response.php` for production.
- Uploads: Images are saved under `backend/public/uploads/YYYYMMDD/`. Ensure the web server can write to `backend/public/uploads`.

InfinityFree Deployment
- Place the entire `backend` folder inside `htdocs/` (e.g., `htdocs/backend`).
- Copy `deploy/infinityfree.htaccess` to your web root as `htdocs/.htaccess`.
  - This exposes `/uploads/*` from `backend/public/uploads/` and routes `/api/*` to `backend/public/index.php`.
- Create `backend/config.local.php` with your InfinityFree DB credentials (see `backend/config.local.example.php`).
- Ensure `backend/public/uploads/` exists and is writable. The repo includes a `.htaccess` there to block script execution.
- Test: `https://your-domain.example/api/health` should return JSON.
  
Mobile app signup
- The React Native app includes a simple signup form under Settings → Cuenta that POSTs to `/api/users`.
