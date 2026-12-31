# Background jobs

**Status: design for Phase 4.** Agenda 6 with its MongoDB backend, running in a separate worker process.

## Jobs

| Job | Trigger | Work |
| --- | --- | --- |
| `dispatch-due-audits` | Every minute | Finds websites whose `nextAuditAt` has passed, applies the plan limits of their owners, creates the runs, queues `run-audit` |
| `run-audit` | Dispatcher or a manual request | Crawls, scores, saves the report, queues `generate-recommendations` when the plan allows |
| `generate-recommendations` | Completed audit | Calls the AI provider and saves validated output |

Expired subscriptions need no job: a plan is compared with the current time on every check, and its limits are applied when websites are read or dispatched.

HTTP handlers only create the run and queue the job, then answer 202.

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> processing
  processing --> completed
  processing --> pending: temporary failure, attempts left
  processing --> failed: permanent failure or no attempts left
```

`aiStatus` on the run is tracked separately (`not_applicable`, `pending`, `processing`, `completed`, `failed`), so an AI outage never marks a successful audit as failed.

## Guarantees

- **No duplicate runs.** A unique partial index allows one active run per website, and a unique index allows one run per scheduled slot. The losing insert is treated as already queued.
- **Safe repetition.** A job claims its run with a conditional update from `pending` to `processing`. The report has a unique `auditRunId`, so repeating a job cannot create a second one.
- **Retries.** Temporary failures such as timeouts and 5xx responses get up to three attempts, waiting about 1 and then 4 minutes, plus a random delay. Permanent failures such as a blocked address fail at once.
- **Recovery.** Locks expire after 5 minutes, longer than the 2-minute limit for one audit. The dispatcher returns runs stuck in `processing` beyond that to `pending`.
- **Priority.** Business jobs are queued with high priority.
- **Plan enforcement.** The interval and plan are read again when a job runs, not trusted from when it was queued.
- **Shutdown.** The worker stops taking jobs, waits for current ones, then closes the database connection.
