# ADR-001: Monorepo and Modular Backend Architecture

## Context
The platform requires a public consultancy website with durable inquiries (`apps/public-site`, `apps/intake`) and an invitation-only, tenant-isolated delivery workspace (`apps/portal`, `apps/api`, `apps/worker`). The system needs shared contracts, domain types, database repositories, UI tokens, and platform adapters without premature microservices complexity.

## Decision
We adopt a TypeScript monorepo with `pnpm workspaces` containing:
- `apps/public-site`: Next.js public service pages and content.
- `apps/intake`: Minimal public inquiry endpoint with dedicated lead database credentials.
- `apps/portal`: Next.js authenticated customer workspace.
- `apps/api`: Fastify Node.js BFF and REST API owning sessions and domain operations.
- `apps/worker`: Separate Node.js background process for collection, scanning, and exports.
- `packages/domain`: Pure business logic, state machines, and contracts (zero cloud SDKs).
- `packages/contracts`: Zod schemas, OpenAPI definitions, and connector types.
- `packages/db`: PostgreSQL SQL migrations, RLS helpers, and repositories.
- `packages/connectors`: Vendor-neutral read-only connector contracts and adapters.
- `packages/platform`: Platform abstractions (storage, queue, mail, scan, telemetry).
- `packages/ui`: Accessible design tokens and components.

## Consequences
- Strict code boundaries prevent frontend or cloud SDK leakage into domain logic.
- Clear process separation between interactive API and asynchronous background workers.
- Shared contracts ensure end-to-end type safety between API and frontends.
