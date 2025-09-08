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
   - If `backend/config.local.php` already exists, edit it with your local DB credentials; otherwise copy `config.local.example.php` to `config.local.php`, or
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

XAMPP/MAMP Local Preview (Apache)
- Option A (recommended): point Apache DocumentRoot to `backend/public`.
  - XAMPP: place the repo under `htdocs/` and create a vhost like:
    <VirtualHost *:80>
      ServerName sdb.local
      DocumentRoot "/path/to/repo/backend/public"
      <Directory "/path/to/repo/backend/public">
        AllowOverride All
        Require all granted
      </Directory>
    </VirtualHost>
  - MAMP: similar vhost or set the host’s DocumentRoot to `backend/public` in the MAMP UI.
  - Ensure `mod_rewrite` is enabled and `.htaccess` is allowed (AllowOverride All). The included `backend/public/.htaccess` routes `/api/*` to `index.php`.
  - Visit: http://sdb.local/api/health

- Option B: keep DocumentRoot at the project folder and use `.htaccess` routing.
  - Copy `deploy/.htaccess` into your site root (the folder Apache serves).
  - This exposes `/uploads/*` from `backend/public/uploads/` and routes `/api/*` to `backend/public/index.php`.
  - Works whether the project lives at `/` or a subfolder (e.g., `/SDB`).

- MAMP (backend folder as site root): point DocumentRoot to the `backend` folder itself.
  - Place `SDB/backend` under MAMP’s `htdocs/` and select it as the site root.
  - The included `backend/.htaccess` will:
    - Route `/api/*` to `public/index.php`.
    - Serve `/uploads/*` from `public/uploads/`.
    - Block direct access to code and private files outside `public/`.
  - Visit: `http://localhost:8888/backend/api/health`

Database credentials
- XAMPP defaults: host `127.0.0.1`, port `3306`, user `root`, pass ``(empty)``.
- MAMP defaults:  host `127.0.0.1`, port `8889`, user `root`, pass `root`.
- Copy `backend/config.local.example.php` to `backend/config.local.php` and adjust values accordingly.

Frontend pointing to local backend
- The Expo app reads base URL from `EXPO_PUBLIC_API_BASE` (see `src/app.config.js`).
- Example for XAMPP (project under `/SDB`): `EXPO_PUBLIC_API_BASE=http://localhost/SDB/`
- Example for MAMP with vhost `sdb.local`: `EXPO_PUBLIC_API_BASE=http://sdb.local/`
- For devices on the same LAN, use your machine’s IP instead of `localhost`.

InfinityFree Deployment
- Place the entire `backend` folder inside `htdocs/` (e.g., `htdocs/backend`).
- Copy `deploy/infinityfree.htaccess` to your web root as `htdocs/.htaccess`.
  - This exposes `/uploads/*` from `backend/public/uploads/` and routes `/api/*` to `backend/public/index.php`.
- Create `backend/config.local.php` with your InfinityFree DB credentials (see `backend/config.local.example.php`).
- Ensure `backend/public/uploads/` exists and is writable. The repo includes a `.htaccess` there to block script execution.
- Test: `https://your-domain.example/api/health` should return JSON.
  
Mobile app signup
- The React Native app includes a simple signup form under Settings → Cuenta that POSTs to `/api/users`.
