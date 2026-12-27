# Threat Model: Identity Delivery Platform

## 1. System Overview & Scope
The platform provides identity assessment, inventory discovery, risk finding management, migration planning, deliverable verification, and governance engagements. It operates across two primary domains:
- **Public Website & Inquiry Intake**: An unauthenticated, public-facing portal for prospective customers to review service offerings and submit inquiries.
- **Customer Delivery Workspace**: A multi-tenant, invitation-only workspace for enterprise identity assessments, findings, and migration roadmaps.

## 2. Architectural Boundaries & Security Guarantees

### ARCH-01: Public Intake Isolation
- **Boundary**: The public intake API (`apps/intake`) operates in an isolated failure domain.
- **Threat**: Compromise of the public web frontend or intake API (e.g. via dependency vulnerability, SSRF, or code injection).
- **Control**: The intake service has credentials ONLY to an independent lead database and notification outbox. It possesses zero network paths, DNS access, or database credentials for the customer delivery workspace database.
- **Verification**: Database connection strings are cryptographically and administratively separated. Automated tests prove intake components cannot connect to customer storage.

### ARCH-02: Tenant and Object-Level Authorization
- **Boundary**: Customer workspace isolation across tenants and projects.
- **Threat**: An authenticated user in Tenant A (or Project X) accesses, modifies, or deletes resources belonging to Tenant B (or Project Y) by tampering with URL parameters or payload identifiers.
- **Control**:
  1. URLs and request bodies contain identifiers used purely as resource selectors, never as authorization grants.
  2. Every API route and background worker verifies active tenant membership and project-scoped action grants before accessing any record.
  3. PostgreSQL Row-Level Security (RLS) is forced (`FORCE ROW LEVEL SECURITY`) on all customer tables, enforced via transaction-local context (`set_config('app.current_tenant_id', ...)`).
  4. Project-owned tables enforce composite foreign keys on `(tenant_id, project_id)` preventing cross-project associations within the same tenant.
- **Verification**: `pnpm test:security` attempts cross-tenant ID swapping on every API endpoint and verifies 403/404 responses.

### ARCH-03: No Customer IAM Writes
- **Boundary**: Workspace boundary vs. customer production directories.
- **Threat**: Accidental or unauthorized provisioning, modification, or session revocation in customer identity systems (Entra ID, Okta, AWS IAM).
- **Control**:
  1. The platform is strictly an assessment and delivery workspace, not an Identity Provider.
  2. All connector adapters implement a strictly read-only interface (`manifest`, `validateConnection`, `readPage`, `normalize`, `readDelta`).
  3. Outbound HTTP clients restrict operations to allowlisted read endpoints. Any mutating HTTP request (`PUT`, `DELETE`, `PATCH`, non-token `POST`) is aborted before transmission.
  4. Migration plans generate actionable recommendations and test baselines for external execution by customer administrators.
- **Verification**: Automated tests verify that adapter interfaces reject mutating operations before transmission.

---

## 3. STRIDE Threat Analysis

| Threat Category | Potential Vector | Mitigating Architectural Control | Acceptance Requirement |
|---|---|---|---|
| **Spoofing** | Forged user identities, stolen session tokens, cross-provider account linking | OIDC authorization code flow with PKCE S256; server-side token storage; random opaque `__Host-session` cookies with `HttpOnly`, `Secure`, `SameSite=Lax`. Invitations bound to specific IdP issuer and subject (no auto-enrollment by domain). | AUTH-01, AUTH-03 |
| **Tampering** | Modification of approved migration plans, findings, or deliverable records | Submitted revisions are immutable and signed with cryptographic digests (`SHA-256`). Modifications create new revisions. Optimistic locking via `If-Match`. In-transaction audit logging. | WORKFLOW-01, AUDIT-01 |
| **Repudiation** | Denying an approval decision or evidence submission | Atomic audit outbox commits with domain transactions. Approvals record immutable actor, revision digest, rationale, and UTC timestamp. | AUDIT-01, WORKFLOW-05 |
| **Information Disclosure** | Cross-tenant data leaks, leaking secrets in logs/exports, directory harvesting | Forced PostgreSQL RLS, non-owner runtime roles, telemetry redaction filters, 7-day expiring export links, formula injection neutralization in CSVs. | DB-01, EXPORT-01 |
| **Denial of Service** | Public inquiry spamming, large upload exhaustion, infinite pagination loops | IP-derived pseudonymous rate limits, honeypot timing checks, 25MB file upload cap, 100k row import limit, connector bounded retry with exponential backoff and jitter. | WEB-02, FILE-01, CONN-01 |
| **Elevation of Privilege** | Self-approval of migration plans, unauthorized member role escalation | Explicit RBAC policy checks. Segregation of duties: plan creators cannot approve their own plans; remediators cannot verify their own closures. Re-auth freshness check (15 min) for privileged actions. | AUTHZ-01..03, WORKFLOW-01 |

---

## 4. Input & File Safety Controls
- **Quarantine and Scan Pipeline**: All uploaded evidence artifacts are initially stored in a segregated quarantine state. Files are inspected for MIME type match, file signature, size limit, and malware signatures before promotion to scanned/accepted state.
- **Formula Injection Defense**: CSV exports prepend a single quote (`'`) to any cell beginning with `=`, `+`, `-`, `@`, tab, or carriage return to prevent spreadsheet code execution.
- **Contextual HTML Escaping**: HTML reports enforce contextual escaping and strict Content Security Policy (`default-src 'none'; style-src 'unsafe-inline'`).
