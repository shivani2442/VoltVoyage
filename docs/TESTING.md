# Testing

Use Node 22.12 or later. Install dependencies with npm ci in both backend2 and client.

## API regression suite

Run `npm test` inside backend2. Eighteen tests cover registration, password hashing, duplicate accounts, input validation, invalid login, session logout/login, ownership, admin restrictions, station configuration, disabled email, malformed JSON, and database errors.

Default local tests use Node's in-memory SQLite implementation through a small test adapter. Application SQL is executed rather than replaced by canned query responses; this still does not prove MySQL DDL/driver compatibility.

To run the same suite against MySQL, create a **disposable empty database**, set DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, and TEST_MYSQL=1, then run npm test. Tables are initialized and test users are cleaned up. Do not use production data.

## Client

Run `npm run lint` and `npm run build` inside client.

## Browser smoke test

Run an isolated, volatile test API in one terminal:

```sh
cd backend2
npm run test:server
```

Run Vite in another:

```sh
cd client
VITE_API_URL=http://localhost:5055 npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Then:

```sh
cd backend2
npx playwright install chromium
npm run test:browser
```

The script expects no Maps browser key. It checks registration, EV creation, session reload, vehicle persistence, configuration fallbacks, demo sections, logout, invalid login, and valid login. It also fails on uncaught page errors and captures a synthetic dashboard screenshot under docs/images.

Standalone Playwright execution was blocked by the local sandbox. The same core workflows were verified manually through the connected browser with the volatile SQLite API. Neither validates live Google APIs.

## Containers and CI

`docker compose config --quiet` validates configuration after root .env values are filled. Use `docker compose up --build` for runtime validation.

The CI workflow includes real MySQL tests and Docker image builds, but its first remote run remains pending publication. Successful image builds alone do not verify complete container startup or production deployment.
