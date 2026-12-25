# VoltVoyage

[![CI](https://github.com/shivani2442/VoltVoyage/actions/workflows/ci.yml/badge.svg)](https://github.com/shivani2442/VoltVoyage/actions/workflows/ci.yml)

VoltVoyage is an EV route planning web application built with **React, Vite, Express, and MySQL**. It brings together vehicle profiles, charging-station discovery, driving directions, and vehicle-range estimates in a single dashboard.

## Features

- **User accounts:** Registration, login, and logout with password hashing and server-side sessions.
- **Vehicle profiles:** Save vehicle details, current charge, driving range, remaining range, and charging connector information.
- **Charging-station discovery:** Find nearby EV charging stations around the San Francisco demo location using Google Places, with connector and opening-hours information.
- **Trip planning:** Enter an origin and destination with autocomplete, display driving directions, and view route distance and duration.
- **Range estimates:** Compare route distance with an estimate based on the selected vehicle's entered charge and range.
- **Station review demo:** Enter ratings and reviews in the station interface.
- **Dashboard charts:** View illustrative charging-distribution and carbon-comparison charts using sample data.
- **Containerized setup:** Run the client, API, and database with Docker Compose.
- **Automated checks:** GitHub Actions runs frontend checks, API regression tests, dependency audits, container builds, and browser smoke tests.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Tailwind CSS, Chakra UI |
| Backend | Node.js, Express |
| Database | MySQL |
| Maps | Google Maps JavaScript API, Places API, Directions |
| Charts | ApexCharts |
| Authentication | bcrypt password hashing, Express sessions |
| Testing | Node.js test runner, Supertest, Playwright |
| Tooling | Docker, Docker Compose, GitHub Actions |

## Architecture

```text
React/Vite client
  ├─ Express API ─ MySQL
  │    └─ Google Places Nearby Search
  └─ Google Maps, autocomplete, and driving directions
```

The API manages accounts, vehicle profiles, and station metadata. Session checks and ownership validation control access to user data.

## Getting started

Requirements: **Node.js 22.12+**, npm, and **MySQL 8.x**.

```sh
git clone https://github.com/shivani2442/VoltVoyage.git
cd VoltVoyage
```

### 1. Create the database

Connect as a MySQL administrator and choose your own development password:

```sql
CREATE DATABASE voltvoyage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'voltvoyage'@'localhost' IDENTIFIED BY 'replace-with-your-own-password';
GRANT ALL PRIVILEGES ON voltvoyage.* TO 'voltvoyage'@'localhost';
```

The API initializes its tables at startup.

### 2. Start the API

```sh
cd backend2
npm ci
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Configure `backend2/.env`:

- Set `DB_PASSWORD` to your database password.
- Set `SESSION_SECRET` to the generated random value.
- For local MySQL, set `DB_SOCKET_PATH` to its Unix socket path. Use `mysql -Nse "SELECT @@socket"` with your administrator connection to find it.
- For TCP connections, configure a trusted CA with `DB_SSL_CA` or a trusted server key file with `DB_SERVER_PUBLIC_KEY_PATH`.
- Adjust the database host, port, name, and user as needed.

```sh
npm start
```

The API runs at `http://localhost:5000`. The `GET /health` endpoint checks database connectivity. Use `npm run dev` for development with file watching.

### 3. Start the client

In a second terminal, from the repository root:

```sh
cd client
npm ci
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`, register an account, and use the **+** button beside **My Cars** to add a vehicle.

## Google Maps configuration

Configure the following keys to use station discovery and map-based trip planning:

| File | Variable | Purpose |
| --- | --- | --- |
| `client/.env` | `VITE_GOOGLE_MAPS_API_KEY` | Browser Maps, autocomplete, and Directions access |
| `backend2/.env` | `GOOGLE_PLACES_API_KEY` | Server-side Places Nearby Search |

Enable the corresponding APIs and billing in your Google Cloud project. Restrict the browser key by HTTP referrer and API, and restrict the server key by API and server IP. Restart the client and API after updating their environment files.

## Docker Compose

From the repository root:

```sh
cp .env.example .env
```

Set `MYSQL_PASSWORD` and `SESSION_SECRET` in the root `.env`, then run:

```sh
docker compose up --build
```

The client is available at `http://localhost:5173` and the API at `http://localhost:5000`. MySQL uses a persistent data volume and a shared Unix socket for the API connection.

Stop the stack with:

```sh
docker compose down
```

## Testing

```sh
cd backend2
npm test
npm audit

cd ../client
npm run lint
npm run build
npm audit
```

The API suite uses an in-memory SQLite fixture by default. For MySQL integration tests, set `TEST_MYSQL=1` and configure a disposable test database.

The [verified CI run](https://github.com/shivani2442/VoltVoyage/actions/runs/51698940717) passed frontend lint/build checks, 18 API regression tests against MySQL 8.4, dependency audits, Docker builds, Compose startup, health checks, and browser smoke tests.

See the [API reference](docs/API.md) and [testing guide](docs/TESTING.md).

## Project structure

```text
backend2/                 Express API, database setup, and tests
client/                   React/Vite application
.github/workflows/ci.yml  GitHub Actions checks
compose.yaml              Docker Compose stack
docs/                     API reference and testing documentation
```

Vehicle data uses charge percentage for `evBatteryCapacity` and kilometers for `evRange` and `evPowerReserve`.
