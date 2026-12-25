# VoltVoyage

[![CI](https://github.com/shivani2442/VoltVoyage/actions/workflows/ci.yml/badge.svg)](https://github.com/shivani2442/VoltVoyage/actions/workflows/ci.yml)

An EV route planning prototype with vehicle profiles, charging station discovery, and driving directions.

Built with **React, Vite, Express, and MySQL**. The application combines account and vehicle APIs with Google Maps integrations. This repository documents the implemented prototype and its remaining work.

## Features and current status

| Feature | Status |
| --- | --- |
| Registration, login, and logout | Implemented with bcrypt password hashing and server-side sessions |
| Vehicle profiles | Create and retrieve vehicles belonging to the signed-in user |
| Charging station discovery | Google Places integration around a fixed San Francisco demo location; requires configured keys |
| Driving directions | Google Maps Directions with origin/destination autocomplete; requires configured keys |
| Range feasibility | Simple estimate from entered vehicle charge and range; does not plan charging stops |
| Station reviews | Session-only UI demonstration; not persisted |
| Charging and carbon charts | Explicitly labeled sample data |
| Reservations, QR verification, email, rewards, trip history, vehicle collection | Planned; no operational booking service |
| Machine learning ranking | Not implemented |

The client is a React/Vite single-page application. No Next.js application, trained ML model, or automated deployment is included.

## Architecture

```text
React/Vite client
  ├─ Express API ─ MySQL (users, vehicles, station metadata)
  │    └─ Google Places Nearby Search (server-side credential)
  └─ Google Maps JavaScript, Places autocomplete, Directions (browser credential)
```

The API checks sessions and resource ownership. Google Places requests use a server-side proxy with validation, a timeout, rate limiting, and a restricted field mask.

## Run locally

Requirements: **Node.js 22.12+**, npm, and **MySQL 8.x**. Use a new development database; the app initializes its tables at startup.

Clone the repository first:

```sh
git clone https://github.com/shivani2442/VoltVoyage.git
cd VoltVoyage
```

### 1. Create the database

Connect with a MySQL administrator and choose your own development password:

```sql
CREATE DATABASE voltvoyage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'voltvoyage'@'localhost' IDENTIFIED BY 'replace-with-your-own-password';
GRANT ALL PRIVILEGES ON voltvoyage.* TO 'voltvoyage'@'localhost';
```

### 2. Start the API

```sh
cd backend2
npm ci
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Edit `backend2/.env`: set `DB_PASSWORD` and paste the generated random value into `SESSION_SECRET`. For a local MySQL installation, also set `DB_SOCKET_PATH` to its Unix socket path (run `mysql -Nse "SELECT @@socket"` with your administrator connection to find it). For TCP connections, configure a trusted CA with `DB_SSL_CA`, or a trusted server key file with `DB_SERVER_PUBLIC_KEY_PATH`; remote deployments should use verified TLS. Adjust database host/user if needed. Then:

```sh
npm start
```

The API listens at `http://localhost:5000`. `GET /health` checks its database connection. `npm run dev` enables Node's file watcher.

### 3. Start the client in a second terminal

```sh
cd client
npm ci
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. Register, add a vehicle with the + button beside **My Cars**, and verify that it appears after refreshing.

Vehicle units: `evBatteryCapacity` is a legacy field name for **current charge percentage (0–100)**; `evRange` is full-charge range in **km**; `evPowerReserve` is entered remaining range in **km**. These are user-entered values rather than live telemetry.

## Optional Google Maps configuration

Account and vehicle workflows work without Google credentials. Map sections display a configuration message until keys are supplied.

- In `client/.env`, set `VITE_GOOGLE_MAPS_API_KEY` to a browser key restricted to your HTTP referrers and the required Maps JavaScript, Places autocomplete, and Directions APIs.
- In `backend2/.env`, set `GOOGLE_PLACES_API_KEY` to a separate server key restricted to Places API (New) and your server's IP.
- Enable the required APIs and billing in your Google Cloud project. Availability depends on your project's API eligibility and quotas.
- Restart the API and Vite after changing environment files. Browser keys are embedded in client builds; server credentials must never use a `VITE_` prefix.

See [Vite environment variables](https://vite.dev/guide/env-and-mode) and [Google Nearby Search](https://developers.google.com/maps/documentation/places/web-service/nearby-search).

## Docker Compose

Container definitions have been added for reproducible local setup. They are not a hosted deployment.

```sh
cp .env.example .env
# Fill MYSQL_PASSWORD and SESSION_SECRET in the root .env.
docker compose up --build
```

Open `http://localhost:5173`. The API is on port 5000; MySQL uses a persistent data volume and a shared local Unix socket for API authentication. Stop with `docker compose down`; keep the volume to preserve your data. Browser key changes require rebuilding the client.

Image builds, Compose startup, and browser workflows have been verified in GitHub Actions. Running locally requires a working Docker engine.

## Validation

```sh
cd backend2
npm test
npm audit
cd ../client
npm run lint
npm run build
npm audit
```

The API suite runs against an in-memory SQLite fixture by default. Set `TEST_MYSQL=1` and configure a disposable MySQL database to test the actual MySQL schema and driver. **Never point the test suite at a database containing valuable data.**

The [verified CI run](https://github.com/shivani2442/VoltVoyage/actions/runs/51698940717) passed client lint/build, 18 API regression tests against MySQL 8.4, dependency audits, both container builds, Compose startup, health checks, and browser smoke tests. The workflow repeats these checks on pushes and pull requests.

See [testing details](docs/TESTING.md), [API reference](docs/API.md), and [project review](docs/PROJECT_REVIEW.md).

## Limitations and next steps

- Sessions currently use Express's in-memory store. They expire on API restart and do not support multiple instances. Add a persistent session store, HTTPS, and deployment-specific cookie/proxy settings before hosting the service.
- Station search uses a fixed demo location. There is no connector compatibility filtering, charger reservation guarantee, or charging-stop optimization.
- Range feasibility is an estimate; weather, terrain, speed, battery aging, and charger reliability are not modeled.
- Charts use sample data and reviews remain in component state. No real charging statistics, carbon accounting, or reward ledger is implemented.
- Complete booking persistence, availability checks, per-booking QR tokens, and authenticated email delivery before enabling reservations.
- Add trained models and evaluation evidence before describing ranking as ML-based.

## Repository layout

```text
backend2/                 Express API, database setup, regression tests
client/                   React/Vite application
.github/workflows/ci.yml  Automated checks
compose.yaml              Local MySQL + API + client stack
docs/                     API, testing, and review notes
```

This repository was prepared from the supplied Syn3rgy project archive. Original visual assets are retained from that project; no new ownership or third-party asset license is asserted.
