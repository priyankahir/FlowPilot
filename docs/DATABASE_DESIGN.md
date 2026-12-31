# Database design

**Status: design.** Models are added with the module that owns them. Every collection has `createdAt` and `updatedAt`.

```mermaid
erDiagram
  User ||--o{ RefreshSession : has
  User ||--o{ PasswordResetToken : requests
  User ||--o| Subscription : has
  User ||--o{ Payment : makes
  User ||--o{ Website : owns
  Website ||--o{ AuditRun : has
  AuditRun ||--o| AuditReport : produces
  AuditReport ||--o| AIRecommendation : receives
```

## Collections

| Collection | Main fields | Indexes |
| --- | --- | --- |
| `users` | name, email (lowercase), passwordHash, role, isActive, lockCount | unique `email` |
| `refreshSessions` | _id (UUID), userId, tokenHash, previousTokenHash, rotatedAt, revokedAt, expiresAt, userAgent | `userId`; TTL `expiresAt` |
| `passwordResetTokens` | userId, tokenHash, expiresAt | unique `tokenHash`; `userId`; TTL `expiresAt` |
| `subscriptions` | userId, plan (pro or business), currentPeriodStart, currentPeriodEnd | unique `userId` |
| `payments` | userId, plan, amount (minor units), currency, status (created, paid or cancelled), gatewayOrderId, gatewayPaymentId, paidAt | unique `gatewayOrderId`; unique partial `gatewayPaymentId`; unique partial `userId` where status is created; `userId, createdAt desc` |
| `websites` | userId, name, url, urlKey, status (active or paused), pausedByPlan, auditIntervalMinutes. With the audits: nextAuditAt, latestScore | unique `userId, urlKey`; `userId, createdAt desc`. With the audits: `status, nextAuditAt` |
| `auditRuns` | websiteId, userId, trigger, status, isActive, scheduledFor, attempts, startedAt, finishedAt, failureReason, aiStatus | unique partial `websiteId` where `isActive`; unique `websiteId, scheduledFor`; `websiteId, createdAt desc` |
| `auditReports` | auditRunId, websiteId, userId, overallScore, categoryScores, pages, issues, scoringVersion | unique `auditRunId`; `websiteId, createdAt desc` |
| `aiRecommendations` | auditReportId, websiteId, userId, items, provider, model, inputTokens, outputTokens | unique `auditReportId` |
| `webhookEvents` | provider, eventId, type, gatewayOrderId | unique `provider, eventId` |

## Rules

- **Ownership.** Audit documents carry `userId`, so an ownership check never needs a join.
- **Uniqueness lives in indexes.** One open order per user, one active run per website, one report per run and one record per webhook event hold even when requests race.
- **Transactions** cover changes that must succeed together: activating a plan, and adding or pausing websites within a limit. They require a replica set.
- **One user at a time.** A transaction that depends on a count first raises `lockCount` on the user. Others for the same user then wait for it and start again.
- **Embedding.** Issues and page results are embedded in the report because they are always read with it. A crawl has at most six pages, which keeps documents small.
- **Subscriptions** are active until `currentPeriodEnd`. There is no status field that could disagree with that date, and no document for users who never paid.
- **Money** is stored as integers in minor units.
- **Pagination** uses `page` and `pageSize` with a maximum of 100. Each list has an index matching its filter and sort.
- **Index creation** runs at startup and finishes before the API accepts requests, so unique rules hold from the first write.
