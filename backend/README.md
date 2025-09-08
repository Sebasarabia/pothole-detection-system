Backend (PHP + MySQL)

Overview
- Simple REST API to store and retrieve pothole detection events from the mobile app.
- Stack: PHP (no framework) + MySQL (PDO) + JSON responses.

Routes
- GET /api/health: Health check and DB connectivity.
- GET /api/events: List recent events. Query params: `limit` (default 100, max 500), `since_ts` (optional, ms since epoch).
- GET /api/events/{id}: Fetch one event by ID.
- POST /api/events: Create an event (automatic or manual).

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

3) Create database and tables
   - Import `schema.sql` into your MySQL server.

4) Run locally (PHP built-in server)
   - From repo root:
     php -S 0.0.0.0:8080 -t backend/public backend/public/index.php
   - Test: http://localhost:8080/api/health

Notes
- CORS: Wide-open for development; adjust origins in `src/Response.php` for production.
- Uploads: Images are saved under `backend/storage/uploads/YYYYMMDD/`. Ensure the web server can write to `backend/storage/uploads`.

