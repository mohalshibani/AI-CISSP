# ADR-002: PostgreSQL Multi-Tenant Isolation with Forced RLS and Composite Foreign Keys

## Context
Multi-tenancy requires defense-in-depth against data leakage across tenants and across projects within the same tenant. Relying solely on application-level `WHERE tenant_id = ?` clauses is vulnerable to developer error.

## Decision
1. **Composite Foreign Keys**: All project-scoped records include `(tenant_id, project_id)` as composite keys. Foreign keys reference `(tenant_id, project_id)` to ensure child entities cannot reference parent entities in different projects or tenants.
2. **Forced PostgreSQL Row-Level Security (RLS)**: Forced RLS (`FORCE ROW LEVEL SECURITY`) is enabled on all tenant-owned tables. Even table owners or runtime roles cannot bypass policies without explicit superuser privileges.
3. **Non-Owner Runtime Role**: The application connects using a least-privilege role (`app_runtime`) that lacks `BYPASSRLS` and table ownership.
4. **Transaction-Local Context**: Every application transaction begins with `SELECT set_config('app.current_tenant_id', $1, true)`. The `true` parameter makes the setting local to the transaction.
5. **Connection Pool Safety**: Connections returned to the pool execute a reset (`DISCARD ALL` or `RESET ALL`) to prevent context bleed across pooled requests.

## Consequences
- Queries that accidentally omit tenant filters fail closed if context is unset, or return only the authorized tenant's data.
- Cross-project referencing within the same tenant is blocked at the database engine level by composite foreign keys.
