# API design

Base path: `/api/v1`. Only the health endpoint exists today.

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
| 200, 201, 202 | Success, created, queued | 200 in use |
| 400 | Malformed request | In use |
| 401 | Not signed in | Planned |
| 403 | Role or plan does not allow it | Planned |
| 404 | Missing, or owned by someone else | In use |
| 409 | Conflict, such as an audit already running | Planned |
| 422 | Validation failed | In use |
| 429 | Rate limited | In use |
| 500 | Unexpected error | In use |
| 503 | A dependency is down | In use |

## Endpoints

### Available

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | `{ status, database }`. 200 when healthy, 503 when the database is unreachable |

### Planned

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` | Public |
| POST | `/auth/forgot-password`, `/auth/reset-password` | Public |
| GET, PATCH | `/users/me` | User |
| POST | `/users/me/password` | User |
| GET | `/subscriptions/plans` | Public |
| GET | `/subscriptions/me` | User |
| POST | `/subscriptions/me/downgrade` | User |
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
