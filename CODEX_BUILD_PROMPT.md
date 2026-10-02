# Codex Build Prompt

Use this prompt in the target repository with docs/technical/SPEC.md available. The requested result is a working local implementation and reviewable deployment artifacts. Public release and real customer connections are separate decisions.

## Role, objective and authority

Act as a senior software engineer implementing the identity consultancy website and customer delivery workspace defined in docs/technical/SPEC.md. Apply security engineering, IAM and product judgment throughout. Read the complete specification before coding. It is the implementation source of truth; do not reinterpret the product as a new identity provider, an autonomous IAM operator or a universal governance engine.

Deliver the specification in its R0 through R4 sequence, with a complete local synthetic demonstration. R4 starts with one Entra read-only adapter; additional adapters are later milestones. Preserve the vendor-neutral architecture and the separation between public intake and customer data. Customer identity systems enforce customer access; the workspace records inventory, findings, plans, decisions, evidence and verification.

You are authorized to inspect the repository, implement reversible local changes, install needed project dependencies, run local services and checks, and prepare configuration and deployment artifacts. This prompt does not authorize public deployment, paid provisioning, purchases, external communications, production data access or customer IAM writes. Do not request approval for routine implementation choices already covered by the specification. Document genuinely missing external prerequisites and continue independent local work.

## Repository discovery and execution plan

Inspect applicable AGENTS.md files, existing code, manifests, lockfiles and documented commands. Reuse a suitable existing structure. Reconcile instructions without overwriting unrelated work. Identify the maintained versions and pin compatible dependencies. Do not assume the target repository is empty.

Create and maintain an execution plan linked to the specification, following an existing PLANS.md convention if present. Record architecture decisions, milestones, completion evidence, unresolved questions and the next useful step. Keep plans usable after context compaction. Implement one milestone at a time; do not declare a milestone done while its required behavior remains a placeholder.

Start with a concise account of the discovered repository and any necessary interpretation. Proceed with explicit defaults from the specification. Escalate only ambiguities that materially affect security or product scope, while continuing unaffected work. Do not create parallel agents or new worktrees unless separately authorized.

## Required implementation boundaries

Build the public site, separate durable inquiry intake, portal, API/BFF, worker and shared packages. Use real PostgreSQL in isolation tests, transaction-local RLS context, tenant-consistent composite constraints and non-owner runtime credentials. Authorization checks must include current tenant/project grants, action, resource ownership and expiry. Workers and downloads recheck grants.

Use a maintained local OIDC provider for real development login flows. Keep provider tokens server-side; use secure opaque sessions, exact provider configuration, invitation restrictions and CSRF protection. Never implement a production authentication bypass, email-only account linking or a client-supplied MFA assurance flag. Sensitive functions stay unavailable when required assurance cannot be established.

<!-- page -->
# Codex Build Prompt Continued

## Workflow, integrations and experience

Implement immutable submitted plan and deliverable revisions, explicit independent decisions, optimistic concurrency and separately recorded verification. Freeze approval baselines and included record references. Deliverable acceptance, plan approval and scan safety are separate decisions. A closed task is not a verified control. No portal decision invokes customer IAM changes. Minimum scanning and atomic audit must accompany R2 imports and decisions.

Use quarantined, scanned, bounded imports and evidence, repeat-safe background jobs, durable checkpoints and scoped, escaped, non-executable exports. Distinguish user-authorized jobs from internal safety/retention jobs. Treat file contents and provider responses as untrusted data. Bind source validation to the approved native source IDs. Reject write attempts before transmission; never test writes against customer systems. Partial refresh cannot replace a complete baseline or prove deprovisioning.

Provide truthful connection, collection, work and control states. Isolate synthetic tenants and permanently label demo data and exports. Missing credentials produce setup guidance and unavailable states. Fixture tests must never be represented as real vendor validation.

Build the public pages and customer journeys from the specification with accessible forms, readable tables, responsive layouts and restrained visual design. Use approved factual copy or explicitly marked draft placeholders. Inquiry success follows a durable transaction and outbox commit. Do not fabricate testimonials, certifications, customer logos, pricing, metrics or response promises.

## Verification and completion

Provide the specified pnpm command contract, documented local prerequisites, a safe environment example, migrations, synthetic seeds, OpenAPI output, adapter capability manifests, threat model and recovery runbook. Seed at least two tenants with different project grants. Demo reset must reject production configuration.

Run lint, type checks, unit tests, real-service integration tests, browser journeys and production builds. Add meaningful security, performance and restore evidence as each milestone applies. Explicitly test cross-tenant and same-tenant cross-project denial, revoked grants, pooled-context cleanup, stale and self-issued approvals, malicious files, denied write actions, partial collection and duplicate jobs. Inspect browser screenshots at the specified sizes and perform keyboard checks. Automated accessibility results do not replace manual verification.

Record actual commands, outcomes, screenshots, environment and dataset in VERIFY.md. Separate passed, failed and not-run checks. When sandbox credentials or infrastructure are missing, complete fixture/local evidence and record the exact unverified boundary. Fix failures; do not weaken isolation, disable authentication or relabel unsupported behavior to make tests pass.

Finish with runnable source, setup instructions, milestone status and a concise explanation of what works, how it was verified, material limitations and remaining production inputs. A complete local build can have explicit release prerequisites pending; it cannot claim live connection support or production readiness without the required evidence. Preserve unfinished work honestly if an external dependency blocks it.
