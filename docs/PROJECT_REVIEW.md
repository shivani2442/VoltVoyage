# Implementation and validation notes

## Findings in the supplied archive

| Severity | Finding | Resolution |
| --- | --- | --- |
| Critical | Gmail app password and database password hardcoded; Google key repeated in source | Removed credentials from publishable source, replaced with environment templates; booking mail removed |
| High | No server authentication or ownership checks on profile/EV access | Added server-side sessions and owner checks; restricted station writes to admins |
| High | User profile endpoint returned password hashes | Explicit public-field selection |
| High | Signup accepted an admin flag from the caller | Registration always creates a non-admin user |
| High | Unknown-email login indexed an empty result and could crash | Validation, safe result handling, generic 401 response |
| High | Build failed on undeclared react-qr-code import | Removed unused import along with misleading booking UI |
| High | Outdated vulnerable dependency trees | Updated packages and lockfiles; both audits reported zero known vulnerabilities at review |
| Medium | npm start required undeclared nodemon | Start uses Node; optional development watcher uses Node's built-in watch mode |
| Medium | Local login flag and stale cached data allowed a false signed-in state | Server session restore and fresh profile/vehicle loading |
| Medium | EV modal closed before the request succeeded | Keeps form open on failure and refreshes state after success |
| Medium | Google scripts duplicated; autocomplete mounted before API readiness; geometry library absent | Shared loader, readiness guards, removed arbitrary route markers |
| Medium | Station score used undefined distance and missing connector data | Removed unsupported optimal/ML claims and invalid ranking |
| Medium | Static email recipient, booking ID, time, and QR were presented as real booking | Disabled email endpoint and documented reservations as planned |
| Medium | Sample charts and hardcoded rewards looked like real user records | Sample labeling and removal of false reward balance |
| Medium | Incorrect remaining-range units and battery label | Documented percent/km field meanings consistently |
| Low | Broken README commands, no database/configuration instructions, cached Vite output in archive | Replaced README, added environment templates, ignore rules, API docs, tests |

## Credentials requiring action

The original archive contains exposed credentials. Removing them from this prepared copy does not revoke them or remove them from other copies. The owners should revoke the exposed Gmail app password, replace the database password if reused, and rotate/restrict the Google key. Do not republish the original ZIP or its uncleaned history. No credential was used for external API access or sending email during this review.

## Validation status

- Original frontend build: failed on unresolved react-qr-code.
- Revised client lint and production build: passed.
- Revised API regression suite: 18 tests passed against local in-memory SQLite SQL fixtures.
- npm audit: zero known vulnerabilities in both installed dependency trees after updates.
- Docker Compose configuration: parsed successfully.
- Browser verification: registration, EV creation, session reload, saved vehicle display, no-key map fallbacks, sample carbon chart, saved-trip status, logout, invalid login, and valid login passed in the connected browser using a volatile SQLite test API. The automated Playwright workflow also passed against the containerized stack.
- Real MySQL 8.4 regression tests, both Docker image builds, Compose startup and health checks, and browser smoke tests against the containerized application: passed in GitHub Actions.
- Live Google Maps, Places, and Directions: not exercised with replacement credentials.
- Public project and profile repositories published; project pinned on the profile. [CI verification](https://github.com/shivani2442/VoltVoyage/actions/runs/51698940717) passed for source commit `66f6bd0`.

No production-readiness, live booking, trained model, or deployment claim is made.
