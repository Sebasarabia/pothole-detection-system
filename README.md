<p align="center"><img src="docs/logo.png" alt="Map pin with a pothole" width="140"></p>

# Pothole Detection System

A phone app that finds potholes while you drive, plus the server that puts them on a shared map.

- **Automatic:** the gyroscope notices a sudden bump and the app saves the place.
- **Manual:** you take a photo, choose how bad it is, and an optional image model checks it.

The app is in Spanish and its map starts in Santa Cruz, Bolivia. It is a prototype: do not use it as
the only source for road safety decisions.

## How it works

```mermaid
flowchart LR
  app["Phone app<br>(mobile/)"] -->|HTTPS| api["REST API<br>(backend/)"]
  api --> db[("MySQL")]
  api -->|photo| ml["Photo checker<br>(ml/)"]
```

| Folder | What it is | Built with |
| --- | --- | --- |
| [`mobile/`](mobile) | Phone app | Expo SDK 54, React Native |
| [`backend/`](backend) | API, accounts, storage | PHP 8.2+, MySQL 8 |
| [`ml/`](ml) | Optional photo checker | Python, TensorFlow, FastAPI |
| [`docs/`](docs) | [Architecture](docs/architecture.md), [API](docs/api.md), [security](docs/security.md) | |

**Is there machine learning?** Only for photos. The bump detection uses fixed rules. The photo
checker compares each photo with the average of a set of pothole photos; no neural network was
trained for this project. The [model card](ml/MODEL_CARD.md) explains it, including how often it is
wrong.

## Quick start

You need [Docker](https://docs.docker.com/get-started/get-docker/) and
[Node.js](https://nodejs.org) 20.19.4 or newer.

1. Start the server:

   ```bash
   cp .env.example .env    # then set DB_PASS inside
   docker compose up --build
   ```

   It is ready when <http://localhost:8080/api/health> shows `{"status":"ok"}`.

2. Start the app in a second terminal:

   ```bash
   cd mobile
   cp .env.example .env.local
   npm ci
   npx expo start
   ```

**On a real phone:** set `API_BIND=0.0.0.0` in `.env`, and in `mobile/.env.local` use your
computer's Wi-Fi address, for example `http://192.168.1.20:8080`. Do this only on a network you
trust, because this connection is not encrypted. The sensors do not work in a simulator.

## Tests

| Part | Commands |
| --- | --- |
| `mobile/` | `npm run lint && npm test` |
| `backend/` | See [backend/README.md](backend/README.md#tests) |
| `ml/` | `uv run ruff check && uv run pytest` |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Report security problems privately, as described in
[SECURITY.md](SECURITY.md).

## License

[Apache License 2.0](LICENSE). Thanks to
[everyone who contributed](https://github.com/Sebasarabia/pothole-detection-system/graphs/contributors).
Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
