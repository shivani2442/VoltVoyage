# API reference

Base URL: http://localhost:5000

JSON responses use standard HTTP status codes. Errors contain a message. Browser requests include credentials for the HttpOnly session cookie. The allowed origin defaults to http://localhost:5173 and can be changed with CLIENT_ORIGIN.

| Method | Path | Authentication | Behavior |
| --- | --- | --- | --- |
| GET | /health | None | Check database connectivity |
| POST | /auth/register | None | Create account and session; name, email, password |
| POST | /auth/login | None | Start session; email, password |
| GET | /auth/me | Session | Current public account fields |
| POST | /auth/logout | Session | Destroy session |
| GET | /user/:id | Owner | Public profile fields only |
| GET | /evs/:userId | Owner | List own vehicles |
| POST | /evs | Session | Validate and create own vehicle |
| GET | /stations | Session | Stored station metadata; initially empty |
| GET | /stations/:id | Session | One stored station or 404 |
| POST | /stations | Admin | Create station metadata |
| PATCH | /stations/:id | Admin | Update station ID and visit count |
| GET | /places/nearby?lat=37.79&lng=-122.39 | Session | Google Places search within 5 km; server key required |
| POST | /send-email | Session | Returns 501; booking/email not implemented |

Registration never accepts admin privileges. Admin provisioning has no UI and requires trusted database administration; no default admin credentials are shipped.

Vehicle body example:

```json
{
  "evName": "Demo EV",
  "evModel": "Model One",
  "evYear": 2024,
  "evBatteryCapacity": 80,
  "evRange": 400,
  "evPowerReserve": 300,
  "evChargingConnector": "CCS"
}
```

Current charge is a percent, while range and remaining range are kilometers. The server assigns ownership from the session and rejects a conflicting userId. No password hash is returned in profile responses.
