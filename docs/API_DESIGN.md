# API design

Base path: `/api/v1`.

Every request other than GET must carry an `Origin` header equal to `FRONTEND_ORIGIN`, otherwise the answer is 403. Browsers send it automatically; API tools such as Postman need it added.

## Responses

```json
{ "success": true, "message": "OK", "data": {} }
```

```json
{
  "success": false,
  "message": "Please check the highlighted fields",
  "code": "VALIDATION_FAILED",
  "error": { "email": ["Invalid email address"] }
}
```

`error` is present only for validation failures. Clients should branch on `code`; `message` is written for people. Every response has an `X-Request-Id` header that matches the server log.

Paginated lists will return `data: { results, page, pageSize, total, totalPages }`.

## Status codes

| Status | Meaning | Status of use |
| --- | --- | --- |
| 200, 201, 202 | Success, created, queued | 200 and 201 in use |
| 400 | Malformed request, or an invalid reset link | In use |
| 401 | Not signed in, or wrong credentials | In use |
| 403 | Wrong origin, or role or plan does not allow it | In use for origin |
| 404 | Missing, or owned by someone else | In use |
| 409 | Conflict, such as an email already registered | In use |
| 422 | Validation failed | In use |
| 429 | Rate limited | In use |
| 500 | Unexpected error | In use |
| 503 | A dependency is down | In use |

## Endpoints

### Available

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | `{ status, database }`. 200 when healthy, 503 when the database is unreachable |
| POST | `/auth/register` | `{ name, email, password }`. 201 and signs in, 409 `EMAIL_TAKEN` |
| POST | `/auth/login` | `{ email, password }`. 401 `INVALID_CREDENTIALS` |
| POST | `/auth/refresh` | Uses the refresh cookie. 409 `REFRESH_CONFLICT` if another tab just refreshed |
| POST | `/auth/logout` | Ends the session and clears the cookies |
| POST | `/auth/forgot-password` | `{ email }`. Same answer for every address |
| POST | `/auth/reset-password` | `{ token, password }`. 400 `INVALID_RESET_TOKEN` |
| POST | `/auth/change-password` | Signed-in user. `{ currentPassword, newPassword }`. 400 `INVALID_CREDENTIALS`. Signs out other devices |
| GET | `/users/me` | Signed-in user |
| PATCH | `/users/me` | Signed-in user. `{ name }` |
| GET | `/subscriptions/plans` | `{ currency, periodDays, plans }`. Prices are in paise |
| GET | `/subscriptions/me` | Signed-in user. `{ plan, currentPeriodEnd }` with the limits in force now |
| POST | `/subscriptions/me/downgrade` | Signed-in user. `{ plan }`, `free` or `pro`. 409 `PLAN_CHANGE_NOT_ALLOWED` unless it is below the current plan |

Register, login, refresh, change password and `/users/me` return `data: { id, name, email, role }`. Tokens travel only in cookies.

### Planned

| Method | Path | Access |
| --- | --- | --- |
| POST | `/payments/orders`, `/payments/verify` | User |
| GET | `/payments` | User |
| POST | `/payments/webhook` | Gateway signature |
| GET, POST | `/websites` | User |
| GET, PATCH, DELETE | `/websites/:websiteId` | Owner |
| GET, POST | `/websites/:websiteId/audits` | Owner |
| GET | `/audits/:auditId` | Owner |
| GET | `/recommendations/:auditId` | Owner on a plan with AI |
| POST | `/recommendations/:auditId/retry` | Owner on a plan with AI |
| GET | `/admin/stats`, `/admin/users`, `/admin/users/:userId` | Admin |
| PATCH | `/admin/users/:userId` | Admin |
