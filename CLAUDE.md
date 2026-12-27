# Identity Delivery Platform and Consultancy Website

## Specification and Source of Truth
- Primary Specification: [docs/technical/SPEC.md](file:///c:/Users/Lenovo/OneDrive/Plocha/Test%20app/agents_playground/docs/technical/SPEC.md)
- Architecture Decision Records: [docs/technical/adr/](file:///c:/Users/Lenovo/OneDrive/Plocha/Test%20app/agents_playground/docs/technical/adr/)
- Threat Model: [docs/technical/threat-model.md](file:///c:/Users/Lenovo/OneDrive/Plocha/Test%20app/agents_playground/docs/technical/threat-model.md)
- Recovery Runbook: [docs/technical/recovery-runbook.md](file:///c:/Users/Lenovo/OneDrive/Plocha/Test%20app/agents_playground/docs/technical/recovery-runbook.md)
- Connector Worksheets: [docs/technical/connectors/](file:///c:/Users/Lenovo/OneDrive/Plocha/Test%20app/agents_playground/docs/technical/connectors/)
- Verification Evidence: [VERIFY.md](file:///c:/Users/Lenovo/OneDrive/Plocha/Test%20app/agents_playground/VERIFY.md)

## Core Architectural Boundaries
1. **No Customer IAM Writes**: The platform is an assessment and governance delivery workspace, not an IdP. It strictly executes read-only collections and never performs customer account provisioning, entitlement updates, session revocation, or automatic migrations.
2. **Public / Workspace Segregation (ARCH-01)**: The public website and inquiry intake are strictly isolated from customer workspace databases and credentials.
3. **Tenant & Project Isolation (ARCH-02, DB-01)**: PostgreSQL Row-Level Security (RLS) is forced on all customer tables with non-owner runtime roles and transaction-local `set_config` scoping. Composite foreign keys `(tenant_id, project_id)` prevent cross-project referencing.
4. **Segregation of Duties (WORKFLOW-01, AUTHZ-03)**: Plan creators cannot approve their own plans; finding implementers cannot verify their own findings.
5. **Real Authentication & Server Sessions (AUTH-01..03)**: OIDC authorization code flow with PKCE S256. Tokens remain server-side. Random opaque session cookies with `HttpOnly`, `Secure`, `SameSite=Lax`. CSRF protection on all state-changing mutations.

## Standard Command Contract
- `pnpm dev`: Start all applications in local development mode
- `pnpm lint`: Lint codebase across packages and applications
- `pnpm typecheck`: Run TypeScript typechecks across the monorepo
- `pnpm test`: Execute unit test suites (domain, contracts, utilities)
- `pnpm test:integration`: Execute database (RLS), OIDC, and storage integration tests
- `pnpm test:e2e`: Execute end-to-end Playwright browser journeys
- `pnpm test:security`: Execute adversarial cross-tenant and authorization challenge tests
- `pnpm test:performance`: Execute query plan and latency verification tests
- `pnpm build`: Build production bundles for all apps and packages
- `pnpm db:migrate`: Run PostgreSQL SQL migrations
- `pnpm seed:demo`: Seed isolated synthetic tenants (Tenant A: Acme Corp, Tenant B: Beta Dynamics)
