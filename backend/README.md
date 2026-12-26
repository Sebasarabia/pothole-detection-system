# Backend

REST API in plain PHP 8.2+ with MySQL 8. The endpoints are described in [docs/api.md](../docs/api.md).

The easiest way to run it is `docker compose up --build` from the main folder.

## Run it without Docker

You need PHP with `curl`, `exif`, `gd`, `mbstring` and `pdo_mysql`, and a MySQL database.

```bash
mysql -u root -p -e "CREATE DATABASE pothole_detection"
mysql -u root -p pothole_detection < schema.sql
DB_USER=... DB_PASS=... php -S 127.0.0.1:8080 -t public public/index.php
```

## Settings

Use environment variables, or copy `config.local.example.php` to `config.local.php`.

| Variable | Default | |
| --- | --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | `127.0.0.1`, `3306`, `pothole_detection` | |
| `DB_USER`, `DB_PASS` | none | Use an account that can only reach this database |
| `ML_SERVICE_URL` | empty | Photo checker. Empty: photos are not checked |
| `CORS_ALLOWED_ORIGINS` | empty | Browser origins, comma separated |
| `UPLOADS_DIR` | `public/uploads` | Must be writable. If you change it, make the web server show that folder as `/uploads` and copy its `.htaccess` |

## Shared hosting (Apache)

Point the web root to `public/`. If you cannot, upload the whole folder: the included `.htaccess`
sends every request into `public/`. Check that `/config.php` and `/schema.sql` answer `404`.

## Upgrade from the old SDB backend

Back up the database, then run `migrations/001_from_sdb.sql` once. Users must log in again.

## Tests

The tests start the real API and **delete everything** in the database they use, so its name must
end in `_test`.

```bash
composer install
composer lint
DB_HOST=127.0.0.1 DB_NAME=pothole_test DB_USER=... DB_PASS=... composer test
```

`resources/common-passwords.txt` comes from [SecLists](https://github.com/danielmiessler/SecLists)
(MIT License, © Daniel Miessler): its common passwords with 15 or more characters.
