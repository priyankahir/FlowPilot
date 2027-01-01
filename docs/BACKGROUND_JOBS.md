# Background jobs

**Status: audits are built, AI follows in Phase 5.** Agenda 6 with its MongoDB backend, running in a separate worker process (`backend/src/worker.ts`).

## Jobs

| Job | Trigger | Work |
| --- | --- | --- |
| `dispatch-due-audits` | Every minute | Recovers lost runs. Finds websites whose `nextAuditAt` has passed, applies the plan limits of their owners, creates the runs, queues `run-audit` |
| `run-audit` | Dispatcher or a manual request | Crawls, scores, saves the report. From Phase 5 it queues `generate-recommendations` when the plan allows |
| `generate-recommendations` (planned) | Completed audit | Calls the AI provider and saves validated output |

Expired subscriptions need no job: a plan is compared with the current time on every check, and its limits are applied when websites are read or dispatched.

HTTP handlers only create the run and queue the job, then answer 202. A new website is due at once, so its first audit starts within a minute.

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> processing
  processing --> completed
  processing --> pending: temporary failure, attempts left
  processing --> failed: permanent failure or no attempts left
```

From Phase 5, `aiStatus` on the run is tracked separately (`not_applicable`, `pending`, `processing`, `completed`, `failed`), so an AI outage never marks a successful audit as failed.

## Guarantees

- **No duplicate runs.** A unique partial index allows one active run per website, and a unique index allows one run per scheduled slot. The losing insert is treated as already queued.
- **Safe repetition.** A job claims one numbered attempt of its run with a conditional update from `pending` to `processing`. Running the same job again finds nothing to claim. The report has a unique `auditRunId`.
- **All or nothing.** The report, the run and the score on the website are saved in one transaction.
- **Retries.** Temporary failures such as timeouts and 5xx responses get up to three attempts, waiting about 1 and then 4 minutes, plus a random delay. Permanent failures such as a blocked address, an unknown name or a 404 fail at once.
- **Recovery.** An audit takes at most 2 minutes. The dispatcher gives a run that has been `processing` for more than 5 to another worker. If the first one still finishes, its attempt number no longer matches and its result is dropped. Runs that never reached the queue are queued again.
- **Priority.** Business jobs are queued with high priority. Agenda sorts by time first, so the order is set to priority first, and a worker reserves no more jobs than it can start.
- **Plan enforcement.** The plan is read again when a run is created. The shortest interval of the plan also applies to audits that a user starts by hand.
- **Shutdown.** The worker stops taking jobs, waits up to 25 seconds for current ones, then closes the database connection. What is left is recovered.
