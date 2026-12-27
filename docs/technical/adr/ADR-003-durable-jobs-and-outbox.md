# ADR-003: Durable Job Processing and Transactional Outbox

## Context
Asynchronous tasks (evidence quarantine scanning, discovery runs, exports, lead intake notifications, audit publication) must be resilient to crashes, network failures, and duplicate executions without losing data or creating inconsistent states.

## Decision
1. **PostgreSQL-Backed Queue and Outbox**: We utilize a transactional outbox and PostgreSQL-backed queue mechanism (`pg-boss` or transactional outbox pattern).
2. **Atomic Publication**: Domain state mutations and job/outbox events commit in the exact same database transaction.
3. **Repeat-Safe Idempotent Handlers**: Workers use canonical task IDs, attempt counters, and state-machine checks to guarantee that replayed jobs do not corrupt state.
4. **Context and Grant Revalidation**: User-requested jobs (collections, exports) reload canonical tenant-owned records and revalidate the actor's current permissions before executing. If membership was revoked, the job cancels gracefully. System jobs (retention purge, safety scanning) proceed under system authorization.

## Consequences
- No network partition can result in committed domain state without its corresponding outbox event.
- Work cannot execute under stale or revoked user credentials.
