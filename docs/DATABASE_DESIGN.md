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
  AuditReport ||--o| RecommendationSet : receives
  AuditReport ||--o{ AiQuestion : "is asked about"
  User ||--o{ AiUsage : "uses up"
```

## Collections

| Collection | Main fields | Indexes |
| --- | --- | --- |
| `users` | name, email (lowercase), passwordHash (missing until an invited user chooses one), role, isActive, lockCount | unique `email`; `createdAt desc` |
| `refreshSessions` | _id (UUID), userId, tokenHash, previousTokenHash, rotatedAt, revokedAt, expiresAt, userAgent | `userId`; TTL `expiresAt` |
| `passwordResetTokens` | userId, tokenHash, expiresAt | unique `tokenHash`; `userId`; TTL `expiresAt` |
| `subscriptions` | userId, plan (pro or business), currentPeriodStart, currentPeriodEnd | unique `userId` |
| `payments` | userId, plan, amount (minor units), currency, status (created, paid or cancelled), provider (razorpay or simulated), gatewayOrderId, gatewayPaymentId, paidAt | unique `gatewayOrderId`; unique partial `gatewayPaymentId`; unique partial `userId` where status is created; `userId, createdAt desc`; `createdAt desc`; `status, paidAt desc` |
| `websites` | userId, name, url, urlKey, status (active or paused), pausedByPlan, auditIntervalMinutes, nextAuditAt, latestScore, lastAuditedAt | unique `userId, urlKey`; `userId, createdAt desc`; `createdAt desc`; `status, nextAuditAt` |
| `auditRuns` | websiteId, userId, trigger (scheduled or manual), status, scheduledFor, dueAt, attempts, startedAt, finishedAt, failureReason, overallScore | unique partial `websiteId` where status is pending or processing; unique partial `websiteId, scheduledFor`; `websiteId, createdAt desc`; `status, dueAt`; `createdAt desc`; `status, createdAt desc` |
| `auditReports` | auditRunId, websiteId, userId, overallScore, categoryScores, checks, issues, pages, pageSummaries, scoringVersion | unique `auditRunId`; `websiteId, createdAt desc` |
| `agendaJobs` | Owned by Agenda, see [BACKGROUND_JOBS.md](BACKGROUND_JOBS.md) | Created by Agenda |
| `aiRecommendations` | auditRunId, websiteId, userId, status, dueAt, attempts, startedAt, failureReason, summary, items, rewrites, problemsHash, provider, modelName, inputTokens, outputTokens | unique `auditRunId`; `status, dueAt`; `websiteId, problemsHash` |
| `aiQuestions` | auditRunId, websiteId, userId, question, answer, checks, followUps, provider, modelName, inputTokens, outputTokens | `auditRunId, createdAt desc`; `websiteId` |
| `aiUsage` | userId, day (midnight UTC), questions | unique `userId, day`; TTL `day`, two days |
| `adminActions` | adminId, userId, action, detail, createdAt | `createdAt desc`; `userId, createdAt desc` |
| `webhookEvents` | provider, eventId, type, gatewayOrderId (payments), userId (plan changes) | unique `provider, eventId` |

## Rules

- **Ownership.** Audit documents carry `userId`, so an ownership check never needs a join.
- **Uniqueness lives in indexes.** One open order per user, one active run per website, one report per run and one record per webhook event hold even when requests race.
- **Transactions** cover changes that must succeed together: activating a plan, changing a user as an admin, adding or pausing websites within a limit, saving a report, and deleting a website with its audits and everything that belongs to them. They require a replica set.
- **One user at a time.** A transaction that depends on a count first raises `lockCount` on the user. Others for the same user then wait for it and start again.
- **Counters with a limit** change in one conditional update. Questions to the AI are counted apart from the questions themselves, so deleting a conversation gives none back.
- **Embedding.** Issues and page results are embedded in the report because they are always read with it. A crawl has at most six pages, which keeps documents small.
- **Subscriptions** are active until `currentPeriodEnd`. There is no status field that could disagree with that date, and no document for users who never paid.
- **Money** is stored as integers in minor units.
- **Pagination** uses `page` and `pageSize` with a maximum of 100. Each list has an index matching its filter and sort.
- **Index creation** runs at startup and finishes before the API accepts requests, so unique rules hold from the first write.
