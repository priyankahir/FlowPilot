# API design

Base path: `/api/v1`.

Every request other than GET must carry an `Origin` header equal to `FRONTEND_ORIGIN`, otherwise the answer is 403. The payment webhook is the only exception, because its signature protects it. Browsers send it automatically; API tools such as Postman need it added.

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

Paginated lists take `?page=1&pageSize=10` and return `data: { results, page, pageSize, total, totalPages }`. Invalid values fall back to the defaults.

## Status codes

| Status | Meaning | Status of use |
| --- | --- | --- |
| 200, 201, 202 | Success, created, queued | 200 and 201 in use |
| 400 | Malformed request, invalid reset link or invalid signature | In use |
| 401 | Not signed in, or wrong credentials | In use |
| 402 | The payment was declined | In use |
| 403 | Wrong origin, or role or plan does not allow it | In use |
| 404 | Missing, or owned by someone else | In use |
| 409 | Conflict, such as an email already registered | In use |
| 422 | Validation failed | In use |
| 429 | Rate limited, or all questions of the day are used | In use |
| 500 | Unexpected error | In use |
| 503 | A dependency is down | In use |

## Endpoints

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
| POST | `/payments/orders` | Signed-in user. `{ plan }`, `pro` or `business`. 201 with the order. The price comes from the server. 409 `PLAN_CHANGE_NOT_ALLOWED` if it is below the current plan, 409 `ADMIN_HAS_NO_PLAN` for admins, 503 `PAYMENT_UNAVAILABLE` if the provider does not answer |
| POST | `/payments/simulated-checkout` | Signed-in user. `{ orderId, outcome }`, `success` or `failure`. Only without Razorpay keys, otherwise 404. Stands in for the payment window and returns `{ orderId, paymentId, signature }`. 402 `PAYMENT_DECLINED`, 409 `ORDER_CLOSED` |
| POST | `/payments/verify` | Signed-in user. `{ orderId, paymentId, signature }`. Activates the plan and returns the same data as `/subscriptions/me`. 400 `INVALID_SIGNATURE`, 409 `ORDER_CLOSED` |
| GET | `/payments` | Signed-in user. Their payments, newest first, paginated |
| GET | `/payments/:paymentId/receipt` | Signed-in user. The receipt of their own paid payment as a PDF file. 404 for an unpaid order or the payment of somebody else |
| POST | `/payments/webhook` | Payment provider. Razorpay: `payment.captured` and `payment.failed` with `X-Razorpay-Signature`. Simulation: `payment.succeeded`, `payment.failed`, `subscription.changed` and `subscription.cancelled` with `X-Payment-Signature`. Both are the HMAC-SHA256 of the raw body. Repeated events, other events and those about unknown orders are answered with 200 and ignored |
| GET | `/websites` | Signed-in user. Their websites, newest first, paginated |
| POST | `/websites` | Signed-in user. `{ url, name?, auditIntervalMinutes }`. The address is opened before it is saved. 201, 403 `PLAN_LIMIT_REACHED`, 409 `WEBSITE_EXISTS`, 422 `WEBSITE_UNREACHABLE` with the reason on `url`. The interval is 15, 60, 360, 1440 or 10080 |
| GET | `/websites/:websiteId` | Owner |
| PATCH | `/websites/:websiteId` | Owner. `{ name?, auditIntervalMinutes?, status? }`, with `active` or `paused` as status. 403 `PLAN_LIMIT_REACHED` |
| DELETE | `/websites/:websiteId` | Owner. Also deletes its audits |
| GET | `/websites/:websiteId/audits` | Owner. Audits, newest first, paginated |
| POST | `/websites/:websiteId/audits` | Owner. 202 with the new audit. 409 `AUDIT_RUNNING`, 409 `WEBSITE_PAUSED`, 429 `AUDIT_TOO_SOON` before the shortest interval of the plan has passed |
| GET | `/audits/:auditId` | Owner. The audit with `website` and `report`, which is null until it is completed |
| GET | `/recommendations/:auditId` | Owner. What was written stays readable after the plan has ended |
| POST | `/recommendations/:auditId` | Owner on a plan with AI. Starts them after a failure or an upgrade. 202, 409 `RECOMMENDATIONS_EXIST`, 409 `NOTHING_TO_IMPROVE`, 403 `PLAN_LIMIT_REACHED`, 503 `AI_UNAVAILABLE` without a key |
| POST | `/recommendations/:auditId/rewrite` | Owner on a plan with AI. Another version, three times at most. 202, 409 `REWRITE_NOT_ALLOWED`, 403 `PLAN_LIMIT_REACHED`, 503 `AI_UNAVAILABLE` |
| PATCH | `/recommendations/:auditId/items/:itemId` | Owner. `{ isDone }` marks a recommendation |
| GET | `/assistant/:auditId` | Owner. The conversation with the AI about this report. It stays readable after the plan has ended |
| POST | `/assistant/:auditId/questions` | Owner on a plan with AI. `{ question }`, 1 to 500 characters. Answers with server-sent events, see below. 403 `PLAN_LIMIT_REACHED`, 404, 429 `QUESTION_LIMIT_REACHED`, 503 `AI_UNAVAILABLE` |
| DELETE | `/assistant/:auditId` | Owner. Clears the conversation. The questions still count for today |
| GET | `/admin/stats` | Admin. Users, `plans` with their users, purchases and revenue of all time, websites, the queue, 30 `days` with new users, revenue and audits, and the totals of these days (`current`) and of the 30 days before (`previous`) |
| GET | `/admin/users` | Admin. Newest first, paginated. Filters: `search` in name and email, `plan`, `group` (`active`, `deactivated` or `admins`). `sort` is `newest`, `oldest` or `name` |
| POST | `/admin/users` | Admin. `{ name, email, role }`. 201 with `{ userId, url, expiresAt }`. The new user opens `url` within 24 hours and chooses a password. 409 `EMAIL_TAKEN` |
| POST | `/admin/users/:userId/invitation` | Admin. A new link, as above; the old one stops working. 409 `ALREADY_JOINED` once there is a password |
| GET | `/admin/users/:userId` | Admin. `planId` is `null` for admins. Also `currentPeriodEnd` and `paid` |
| PATCH | `/admin/users/:userId` | Admin. `{ isActive?, role? }`. 409 `OWN_ACCOUNT` for the own account |
| PUT | `/admin/users/:userId/plan` | Admin. `{ plan: "free" }` or `{ plan, days }` with 1 to 365 days from today. Without a payment. 409 `ADMIN_HAS_NO_PLAN` for admins |
| GET | `/admin/users/:userId/sessions` | Admin. Devices that are signed in: `{ userAgent, signedInAt, lastUsedAt }` |
| POST | `/admin/users/:userId/sign-out` | Admin. Ends all sessions |
| GET | `/admin/users/:userId/websites`, `/admin/users/:userId/payments` | Admin. The same lists as the user sees, paginated |
| GET | `/admin/websites` | Admin. Filters: `search` in name and address, `status`. With the owner as `user` |
| PATCH | `/admin/websites/:websiteId` | Admin. `{ status }`. The plan of the owner still counts: 403 `PLAN_LIMIT_REACHED`. 409 `ACCOUNT_DEACTIVATED` |
| POST | `/admin/websites/:websiteId/audits` | Admin. Does not wait for the interval of the plan. 202, 409 `AUDIT_RUNNING`, 409 `WEBSITE_PAUSED`, 409 `ACCOUNT_DEACTIVATED` |
| GET | `/admin/audits`, `/admin/payments` | Admin. Of all users, filtered by `status`. Payments also by `plan` |
| GET | `/admin/activity` | Admin. What admins changed, newest first. `userId` shows one user |

Register, login, refresh, change password and `/users/me` return `data: { id, name, email, role }`. Tokens travel only in cookies.

A user in the admin area is `{ id, name, email, role, isActive, createdAt, planId, websiteCount, lastSeenAt }`. `lastSeenAt` is null after a week without use, because the session is deleted then.

A website is `{ id, name, url, status, isPausedByPlan, auditIntervalMinutes, nextAuditAt, latestScore, lastAuditedAt, createdAt }`.

An audit is `{ id, websiteId, trigger, status, attempts, overallScore, failureReason, createdAt, finishedAt, retryAt }`, with `pending`, `processing`, `completed` or `failed` as status. A report is `{ overallScore, categoryScores, checks, issues, pages, scoringVersion }`.

Recommendations are `{ availability, status, failureReason, retryAt, rewritesLeft, summary, scoreGain, items }`. `availability` is `available`, `not_in_plan` or `not_configured`. `status` is null if none were requested. `items` keeps the current version while another one is written. `scoreGain` is the number of points for everything together, and each item has its own. The fields of an item are in [AI_INTEGRATION.md](AI_INTEGRATION.md#recommendation).

A conversation is `{ availability, questionsPerDay, questionsLeft, resetsAt, hasPreviousAudit, questions }`, with the last 50 questions as `{ id, question, answer, checks, followUps, createdAt }`. `checks` are the ids of the checks that the answer is about, and `followUps` are questions that could come next.

The answer to a question is a stream of the events `text`, `done` and `error`, each one a line `data: {json}`. They are described in [AI_INTEGRATION.md](AI_INTEGRATION.md#ask-ai).
