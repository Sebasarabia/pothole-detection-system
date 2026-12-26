# API

All addresses start with `/api`. Requests and answers are JSON. Errors look like this:

```json
{ "error": "Invalid credentials", "code": "invalid_credentials" }
```

Private endpoints need the header `Authorization: Bearer <token>`.

| Method and path | Private | What it does |
| --- | --- | --- |
| `GET /health` | no | `200` when the API and database work, otherwise `503` |
| `POST /users` | no | Creates an account: `email`, `password`, `name` (optional) |
| `POST /login` | no | Returns `token`, `expires_at` and `user`. Optional: `device_id`, `platform` |
| `POST /logout` | yes | Ends this session |
| `GET /me` | yes | The current user |
| `GET /events` | no | Newest events. `limit` 1–500 (default 100), `since_ts` in milliseconds |
| `GET /events/{id}` | no | One event |
| `POST /events` | yes | Creates an event |

## Creating an event

| Field | Needed | Notes |
| --- | --- | --- |
| `lat`, `lon` | yes | Numbers |
| `type` | no | `auto` (default) or `manual` |
| `severity` | for `manual` | `Leve`, `Media` or `Severa` |
| `ts` | no | Milliseconds since 1970, at most 30 days old. Default: now |
| `delta`, `mag`, `jerk`, `speedKmh` | no | Sensor values |
| `device_id`, `platform` | no | Random ID of the installation; never shown publicly |
| `image_base64` | no | JPEG or PNG, at most 5 MB and 24 megapixels |

```bash
curl http://localhost:8080/api/events \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"type":"manual","severity":"Media","lat":-17.7833,"lon":-63.1821}'
```

`verification` in the answer is `passed` if the photo checker accepted the photo, and `not_checked`
if there was no photo or no checker. It does not mean that a person confirmed the pothole.

## Limits

| Action | Limit |
| --- | --- |
| Create accounts | 10 per hour for each IP address |
| Log in | 30 per 15 minutes for each IP address, 50 per hour for each email |
| Create events | 600 per hour for each user, 60 of them with a photo |

The counters start again at fixed times, for example every full hour, so a short burst around that
moment can reach twice the limit. Above a limit the API answers `429` with a `Retry-After` header.
