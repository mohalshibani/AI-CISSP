# Identity Delivery Platform and Consultancy Website

Enterprise identity consultancy public website with durable inquiry acceptance, and an invitation-only, multi-tenant customer delivery workspace for identity assessments, inventory, risk findings, immutable migration plans, approvals, evidence verification, and reproducible exports.

Designed and implemented in accordance with the vendor-neutral technical baseline in [docs/technical/SPEC.md](docs/technical/SPEC.md).

---

## Architecture at a Glance

- **Public Website (`apps/public-site`)**: Next.js website presenting identity consulting services (assessment, architecture, migration, governance), substantiated claims, and accessible UX (WCAG 2.2 AA).
- **Public Intake Service (`apps/intake`)**: Isolated, rate-limited inquiry endpoint with transactional outbox, dedicated lead database credentials, and anti-abuse safeguards (ARCH-01).
- **Customer Workspace Portal (`apps/portal`)**: Accessible Next.js workspace for customer engagements with persistent synthetic demonstration banners.
- **API & BFF (`apps/api`)**: Fastify Node.js service managing server sessions, OIDC PKCE callbacks, RBAC policies, and domain endpoints under same-origin `/api/v1` routes.
- **Background Worker (`apps/worker`)**: Repeat-safe worker process executing evidence scanning, inventory ingestion, export compilation, and outbox event dispatch.
- **Core Domain & Shared Contracts (`packages/*`)**:
  - `packages/domain`: Pure entities and state machines (findings, plans, deliverables, decisions).
  - `packages/contracts`: Zod schemas and OpenAPI 3.1 definitions.
  - `packages/db`: PostgreSQL migrations, forced RLS, composite constraints, connection pool transaction context manager.
  - `packages/connectors`: Vendor-neutral read-only connector contracts and Entra ID (Microsoft Graph) read adapter.
  - `packages/platform`: Storage (quarantine/safe), mail, queue, scanning, and telemetry adapters.
  - `packages/ui`: Accessible design system tokens and components (Source Serif 4, Source Sans 3, warm editorial palette).

---

## Prerequisites
- Node.js LTS (v20+ or v24+)
- pnpm (v9+ or v12+)
- PostgreSQL 16+ (or the built-in local database runner)

---

## Quickstart & Commands

```bash
# Install dependencies
pnpm install

# Run database migrations
pnpm db:migrate

# Seed synthetic demonstration data (Tenants A & B)
pnpm seed:demo

# Start development servers (Public Site, Portal, API, Worker, Local OIDC Provider)
pnpm dev

# Run verification test suites
pnpm lint               # ESLint code check
pnpm typecheck          # TypeScript type checking
pnpm test               # Domain, contracts, and unit tests
pnpm test:integration   # PostgreSQL RLS, OIDC, and storage integration tests
pnpm test:security      # Adversarial cross-tenant & authorization tests
pnpm test:performance   # Query plan & cursor pagination tests
pnpm test:e2e           # Playwright browser journeys
pnpm build              # Production builds
```

---

## Key Security Guarantees
1. **ARCH-01**: Public inquiry intake credentials and database are completely isolated from customer workspace records.
2. **ARCH-02**: Tenant IDs in requests are selectors only; active tenant and project grants are enforced on every request and background job. Forced PostgreSQL RLS guarantees engine-level defense.
3. **ARCH-03**: The platform is strictly read-only towards customer identity directories. It never executes provisioning, group modifications, credential resets, or session revocation in customer systems.
4. **Segregation of Duties**: Plan creators cannot approve their own plans (`WORKFLOW-01`); finding implementers cannot verify their own findings (`WORKFLOW-02`).
