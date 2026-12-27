# Identity Delivery Platform and Consultancy Website Technical Specification

Vendor neutral implementation baseline

2 October 2026

## Purpose and recommended build

Build a public consultancy website and an invitation-only workspace for delivering identity assessments, architecture, migration planning and governance engagements. The website explains services and receives inquiries. The workspace organizes customer inventory, findings, plans, approvals, evidence and accepted deliverables.

The workspace governs its own users and project permissions. Customer Entra, Okta, AWS, IGA and PAM systems continue to enforce customer authentication and entitlements. The MVP collects approved data and records delivery decisions; it does not provision accounts, change groups, revoke sessions or execute migrations.

This specification turns the previous Europe and UK launch strategy into an engineering baseline. It proposes implementation choices and testable requirements. Company identity, domain, deployment provider, customer credentials and legally approved public claims are deployment inputs, not invented facts.

## Delivery sequence

1. R1 delivers the public website and durable inquiry intake.
2. R2 delivers a usable, tenant-isolated portal with controlled imports, minimum scanning, atomic audit and evidence workflows.
3. R3 delivers reproducible exports, operational recovery and security verification.
4. R4 adds one validated read-only connector at a time behind capability flags.

Use a modular backend and separate workers with portable infrastructure interfaces. This offers clear security and execution boundaries without an early microservices programme. A simpler Next.js-only prototype is possible, but it must preserve the same contracts and worker separation. Independent services and Kubernetes are deferred until operational evidence justifies them.

## Authority and deliverables

SPEC.md is the implementation source of truth. The Word document is its review copy and includes the two agent prompts. CODEX_BUILD_PROMPT.md and CLAUDE_CODE_BUILD_PROMPT.md are standalone inputs that refer to this specification. Neither prompt authorizes public deployment, purchases or use of live customer information.

Requirement IDs identify acceptance evidence. MUST is required for the applicable release. SHOULD permits a documented, reviewed alternative. Planning targets are not measured production performance or a commercial SLA.

<!-- page -->
# Architecture and Technology Decisions

## Proposed stack

| Component | Baseline | Reason and boundary |
| --- | --- | --- |
| Public website | Next.js and TypeScript with repository-managed content | Static or server rendering for service pages; independent deployment [T01] |
| Customer portal | Next.js and TypeScript | Accessible authenticated workspace; no shared public-page cache |
| API and BFF | Node.js LTS, TypeScript and Fastify | Owns sessions, authorization and domain operations; browser uses same-origin routes |
| Worker | Separate Node.js process sharing domain packages | Collection, scan coordination, reconciliation and export are asynchronous |
| Database | Supported PostgreSQL major and SQL migrations | Relational integrity and row-level tenant defense [T02] |
| Queue | Durable adapter, initially PostgreSQL-backed pg-boss | Transactional enqueue or outbox; repeat-safe handlers [T19] |
| Objects and secrets | Private storage and secret-provider interfaces | S3-compatible development adapter; provider-specific production adapters |
| Verification | Vitest, Playwright and accessibility checks | Unit, integration and complete browser journeys |

Resolve maintained versions at implementation, pin them in lockfiles and document compatibility. Prefer a supported Node LTS and compatible Next.js release. Avoid unreviewed framework upgrades during a milestone.

## Portable deployment contract

Build OCI container images, expose health/readiness endpoints, use environment configuration with secret references and apply SQL migrations as a separate job. Require PostgreSQL, private object storage, a secret service, mail delivery, malware scanning and telemetry. Provider adapters must declare encryption, retention, region and recovery behavior.

Use managed services where useful without embedding provider-specific workflows in domain logic. Object storage compatibility alone does not imply identical immutability, lifecycle or encryption behavior. Test each production adapter against the same contract. Queue replacement must preserve durable publication, retry, cancellation and dead-letter semantics.

One deployment cell has a declared data region and handles only its assigned tenants. A later EU/UK multi-cell design can route tenants through an explicit region directory; cross-region replication is not assumed in the MVP.

## Alternatives rejected for the baseline

A new identity provider or universal IGA engine would expand scope and enter established product categories. Independently deployed services for every domain object would add transaction and operating complexity. Proprietary cloud orchestration would weaken the requested portability. Record any change to these decisions in an architecture decision record with consequences and tests.

<!-- page -->
# System Boundaries and Data Flow

The public website and private workspace share reviewed UI primitives and content conventions. They do not share customer credentials, session cookies or customer database permissions.

![Architecture diagram](architecture.png)

## Interactive and background paths

The portal browser sends same-origin requests through the application ingress. The API also acts as the backend for frontend and owns OIDC callbacks, server sessions and authorization. The UI does not receive upstream provider tokens. Authenticated server rendering forwards the scoped session to the API and cannot use shared caching for customer responses.

The API commits domain state and durable job publication together. Workers load canonical tenant-owned job records, revalidate current grants and execute scoped operations. Customer-owned collectors communicate outbound only, authenticate with registered credentials and use locally held source secrets where possible.

Collection produces versioned observations, not verified access conclusions. Analysts review findings; customers decide on immutable plan versions; authorized operators execute customer changes outside the workspace. Verifiers record test results and coverage limitations before a deliverable is accepted.

## Trust boundaries

Public intake credentials can write only the lead store. Workspace runtime credentials cannot perform schema administration. Collector identities can submit only the approved tenant, connection and collection types. Platform operators have no default project-content permission. Temporary support access is explicit, expiring and audited.

**ARCH-01.** A compromised public intake process must have no network or credential path to customer inventory. **ARCH-02.** A forged tenant selector, job payload or object key cannot establish permission. **ARCH-03.** No connector interface or approved plan can trigger customer IAM writes in the MVP.

<!-- page -->
# Repository and Module Structure

Use a monorepo with a shared package manager and lockfile. Preserve an existing suitable repository structure rather than generating a second application beside it.

| Proposed path | Responsibility | Allowed dependency |
| --- | --- | --- |
| apps/public-site | Service pages, approved content and inquiry UI | UI and intake contracts; no customer database |
| apps/intake | Minimal public inquiry endpoint and notifications | Separate lead database and mail adapter |
| apps/portal | Authenticated navigation and project views | UI and generated API client |
| apps/api | BFF, authorization and REST application | Domain, contracts, database and platform adapters |
| apps/worker | Jobs and connector orchestration | Domain, database, connectors and platform adapters |
| packages/domain | Projects, inventory, findings, plans and decisions | Pure contracts; no framework or cloud SDK |
| packages/contracts | Runtime validation, OpenAPI and job/connector schemas | Versioned shared types |
| packages/db | SQL migrations, repositories and tenant transactions | PostgreSQL client or reviewed query builder |
| packages/connectors | Entra, Okta and AWS read adapters | Contracts and approved transport/secret interfaces |
| packages/platform | Queue, storage, secrets, mail, scan and telemetry | Concrete adapters behind interfaces |
| packages/ui | Accessible tokens, forms, tables and navigation | No authorization decisions |
| content and tests | Reviewed public content, fixtures and test suites | Synthetic data only |

## Code and dependency rules

Domain modules must not import frontend components or cloud-specific SDKs. API schemas perform runtime validation; TypeScript types alone are insufficient. Authorization policies live in one server-side package and are tested against every relevant resource action.

Prefer SQL migrations or a query builder that preserves composite constraints and RLS. Do not silently replace PostgreSQL with SQLite for security tests. Keep fixture connector implementations under test/demo configuration and prevent their activation in production.

Required supporting files are a setup README, environment variable example containing names rather than secrets, architecture decisions, threat model, OpenAPI contract, connector capability manifests and verification results. Generated API clients and database types must be reproducible through checked-in commands.

Repository instruction files remain short. AGENTS.md and CLAUDE.md should link to this specification and documented commands rather than duplicate the entire document. Do not overwrite existing instructions without reconciling their intent.

<!-- page -->
# Public Website Pages and Content

The public site sells bounded consulting outcomes. It must not market a live SaaS subscription, free trial, certification or partnership that does not exist.

| Route | Content requirement | Primary action |
| --- | --- | --- |
| / | Problem, services, delivery approach and substantiated trust information | Discuss your identity project |
| /services | Assessment, architecture, MFA, migration and governance overview | Request an assessment |
| /services/assessment | Scope, deliverables, dependencies and limitations | Discuss this engagement |
| /services/architecture | Identity authority, access model and integration decisions | Discuss your architecture |
| /services/migration | Discovery, waves, testing, recovery and handover | Discuss your migration |
| /services/governance | Ownership, lifecycle, reviews and defined retainers | Discuss governance |
| /approach | Discover, design, pilot, verify and hand over | Discuss your scope |
| /technologies | Accurate Entra, Okta, AWS and legacy integration explanations | Discuss your environment |
| /about and /contact | Approved company facts and minimal inquiry form | Contact the team |
| /trust and legal routes | Implemented controls, privacy and required company information | Relevant contact route |

Create insights pages only when substantive reviewed articles exist. Include a dedicated MFA service page when there is approved content. Do not expose unfinished articles or empty categories. Add portal sign-in navigation only when a functioning authentication destination is deployed.

## Proposed home copy

“Identity architecture and governance for complex enterprise environments. We help companies assess, design and migrate identity systems across cloud and legacy applications, establish access ownership, and verify agreed controls before handover.”

Present assessment, blueprint, delivery and handover as concrete stages. Service detail pages explain what the customer must provide and how acceptance works. Initial fee hypotheses from the market report remain internal until publication is approved.

## Publishing controls

Store content in reviewed Markdown or MDX with typed front matter for title, summary, owner, review date, claim references and publication status. Only trusted repository content can execute MDX; inquiries and uploaded evidence must never be rendered as executable MDX or HTML.

WEB-01 requires accurate claims, working links and approved legal/company information. Use synthetic examples with persistent labeling; no fabricated customer logos, savings, awards, response guarantees or compliance claims. Draft previews must be clearly marked and excluded from public indexing.

<!-- page -->
# Website Inquiry Handling

## Form and privacy contract

Required fields are name, contact email, organization and inquiry topic. Optional fields are role and a message limited to 2,000 characters. Use enum topics with an optional general inquiry choice. Do not reject personal email domains automatically or require budget, telephone or employee counts.

The form states: “Please do not include passwords, access tokens, personal identity records or confidential configuration.” Public attachments are disabled. Link a concise privacy notice describing purpose, recipients and retention. Marketing consent is optional and separate from replying to the inquiry. Minimize data for the stated purpose. [T13]

## Durable acceptance

POST /inquiries validates a strict schema and accepts an idempotency key. A successful transaction stores the inquiry and a notification outbox record before returning 202 with a random reference. The worker sends a minimal internal notification or local test mailbox message. Email failure does not erase an accepted inquiry.

Use a separate database and runtime role for lead intake. The public application has no workspace database connection string. Avoid placing free-text inquiries in error logs, analytics or email subject headers. Header values are validated to prevent injection.

Apply accessible anti-abuse controls: server-side limits by IP-derived pseudonymous key and endpoint, a honeypot or timing check, message length caps and adaptive challenges only when necessary. Minimize IP retention and disclose relevant processing. Restrict request content type and size. Do not let a spoofed forwarded header bypass limits.

## User states and acceptance

WEB-02 requires idle, submitting, accepted, validation-error, rate-limited and unavailable states. Keep entered values on recoverable errors, connect field errors to labels and announce submission results through an accessible status region. Success must follow durable server acceptance; a timer or simulated request cannot produce success.

The receipt says an inquiry was received and shows its reference. It does not promise a response deadline that the company has not adopted. If the server is unavailable, provide accurate retry guidance and an alternative contact only when an approved real address exists.

In local development use a captured mailbox and a real test database transaction. Production publication is blocked until contact recipients, retention policy, company information and mail configuration are verified.

<!-- page -->
# Website and Portal Experience Standards

## Proposed visual direction

Use a clear editorial website with warm ivory surfaces, dark ink and a restrained copper accent. Pair Source Serif 4 for selected display headings with Source Sans 3 for readable interface text; use a licensed monospace face for technical identifiers. Confirm font licenses and self-host approved assets. This is a proposed design direction, not an approved brand identity.

Use generous reading space, a visible service sequence and concrete example deliverables. Avoid decorative security scores, generic lock imagery, endless identical cards or dashboard statistics without real denominators. The portal should emphasize tasks, readable tables, review context and source freshness. Status includes text, not color alone.

## Accessibility and responsive behavior

Target WCAG 2.2 AA for complete journeys. Provide keyboard navigation, visible focus, appropriate landmarks, labeled forms, screen-reader status messages, sufficient contrast and reflow. Support zoom and reduced motion; authentication must remain accessible. Automated checks supplement manual keyboard and assistive-technology testing. Do not claim conformance based on an automated score. [T11]

Test at 360, 768 and 1440 CSS pixels and at 200% zoom. Service content must not require horizontal page scrolling. Large inventory tables may use a labeled scroll region, persistent row identifiers and an accessible compact view; no critical action is hover-only.

## Search and performance

Public pages require unique titles/descriptions, canonical URLs, sitemap, robots policy, meaningful headings and truthful organization metadata. Portal routes require authentication and noindex; indexing directives are not access controls. Add no third-party marketing scripts to the portal.

Public field targets are 75th-percentile LCP at or below 2.5 seconds, INP at or below 200 milliseconds and CLS at or below 0.1 when traffic supports field measurement. Before release, record repeatable mobile lab results and their limitations. [T12]

Use static rendering where appropriate, optimized responsive images and minimal client JavaScript. Proposed initial public-page budget is 180 KB compressed first-party JavaScript, excluding explicitly approved interactive features. Measure it in CI. Avoid external font calls and delay nonessential analytics until applicable consent requirements are resolved.

WEB-03 requires all actions to work and each page to have real empty, error and loading states where relevant. PORT-UX-01 requires customers to distinguish actions due, work progress and control evidence without interpreting a decorative composite score.

<!-- page -->
# Customer Workspace Journeys and Screens

## Primary navigation

| Screen | Required content and behavior | Acceptance ID |
| --- | --- | --- |
| Engagement overview | Scope, owners, milestones, actions due and unresolved decisions | PORT-01 |
| Application inventory | Search/filter, owner, source, protocol and separate coverage dimensions | PORT-02 |
| Identity inventory | Source accounts, type, status and reviewed correlations | PORT-03 |
| Findings | Evidence, severity rationale, owner, recommendation and closure status | PORT-04 |
| Migration plans and tasks | Versioned plan, waves, mappings, test definitions and owner decisions | PORT-05 |
| Evidence and deliverables | Scan state, provenance, verification and authorized exports | PORT-06 |
| Decisions | Approvals, rejected revisions, exceptions and expiry | PORT-07 |
| Members and settings | Scoped grants, approved identity provider and connection controls | PORT-08 |

## Customer journey

A valid invite leads to configured identity-provider sign-in and an authorized project list. The customer opens an engagement, sees scope and freshness, supplies agreed evidence, reviews findings and accepts or rejects a specific deliverable revision. A reviewer may see only assigned projects; membership removal blocks pages, APIs, jobs and downloads.

The consultant creates an assessment, imports or collects authorized observations, resolves ambiguous mappings and drafts findings. A project lead submits a plan revision. An independent customer approver decides on that revision. Customer operators perform approved work externally. A verifier records the agreed tests and their limits; acceptance follows verification or a visible exception decision.

## Truthful state presentation

Show project work status, connection health, data provenance/freshness and control results independently. “Connected” means a successful authenticated capability check, not a configuration record. “Current” requires a completed collection within its freshness policy. A failed refresh must preserve and label the previous successful data.

Demo workspaces use isolated synthetic tenants, permanent banners and exports labeled synthetic. Do not merge fixture data into customer data. Unsupported integrations display Planned or Unsupported and cannot imitate authorization. The first usable portal can operate through controlled imports before live connectors are validated.

Inventory coverage distinguishes authentication, account lifecycle, entitlement visibility and verification. Counts include their scoped denominator and exclusions. There is no default overall security percentage.

<!-- page -->
# Workspace Roles and Authorization

RBAC controls access to this workspace. Discovered customer roles and entitlements are data; they never grant workspace privileges. A role label maps to explicit actions and a scope, enforced server-side and denied by default.

| Workspace role | Permitted baseline | Explicit limits |
| --- | --- | --- |
| Tenant administrator | Manage membership, identity-provider configuration and project creation | Content access is a separate project grant; cannot grant themselves customer approval authority |
| Project lead | Assigned project scope, tasks, findings and plan coordination | Cannot approve their own plan or create customer IAM execution authority |
| Consultant | Read approved inventory and draft findings/plans in assigned projects | No member administration or self-verification of reported remediation |
| Customer approver | Review assigned immutable revisions and customer risk decisions | No automatic connection credential or operator access |
| Verifier | Review assigned evidence and record verification outcomes | Must be independent of the recorded implementer for accepted control results |
| Viewer or auditor | Read explicitly assigned content | Export is a separate action grant |
| Collector identity | Submit permitted observations for one approved connection | No interactive sign-in, arbitrary project access or customer writes |

## Policy inputs and enforcement

Authorize principal, active tenant membership, project membership, action, resource ownership and current grant expiry. Tenant IDs from URLs are selectors only. Every list, detail, search, download, export, upload and worker path checks scope. UI hiding is not enforcement; opaque UUIDs are not access control. [T05]

Use action identifiers such as inventory.read, evidence.upload, plan.submit, plan.approve, finding.verify, export.create, export.download and member.manage. Tenant admins can manage eligible grants but cannot silently alter segregation-of-duties decisions. Changes to the approval-role roster require a designated customer sponsor and an audited decision.

Platform operations may manage infrastructure and tenant lifecycle without viewing customer content. Support access needs a customer-approved scope, reason and expiry, capped at four hours initially. Revoke it automatically and log all use.

AUTHZ-01 tests every action/resource pair with allowed and denied cases, including same-tenant different-project access. AUTHZ-02 ensures revocation takes effect on the next request and delayed job, without waiting for token expiry. AUTHZ-03 rejects self-approval, self-verification and privilege escalation through membership management.

<!-- page -->
# Federation Invitations and Sessions

## Identity provider integration

Use maintained OIDC client libraries with authorization code flow, PKCE S256, transaction-bound state/nonce and exact approved redirects. Validate issuer, audience, signature, expiry and nonce. Pin allowed identity-provider configurations; reject issuer mix-up and arbitrary discovery URLs. No implicit or resource-owner-password grant is permitted. [T03] [T04]

MVP login supports approved Entra or Okta OIDC registrations, or an already-operated broker exposing OIDC. SAML-only customers require a separately reviewed broker integration; building a SAML parser or new authentication service is outside this baseline. Login credentials are separate from discovery credentials.

The API/BFF owns login callbacks and keeps upstream tokens server-side. Use random opaque session IDs in host-only Secure, HttpOnly cookies. Set SameSite compatible with the selected code-flow callback and validate it through real browser tests. Do not store tokens in localStorage or share cookies across marketing and portal subdomains.

## Membership and invitation

Identify login principals by issuer and subject, never email alone. Invitations are one-time, hashed tokens with a seven-day expiry, an intended tenant/project/role and an approved IdP profile. Acceptance requires authenticated identity verification against the intended recipient and explicit policy; possession of the email link is insufficient. Do not auto-enroll by domain or link accounts across issuers through matching email.

Existing active membership is checked on each request. Revoke sessions on membership removal, compromised authentication or privilege change. Proposed policies are 30-minute idle expiry, eight-hour absolute expiry and fresh authentication within 15 minutes for approval, membership changes and sensitive export. Validate freshness using trusted auth_time and supported max_age/provider reauthentication behavior, never token iat or receipt of a new code. Configure and test trusted provider assurance claims; no client-supplied MFA flag is accepted. Disable sensitive actions when freshness or assurance cannot be established.

Privileged functions require a documented phishing-resistant MFA policy at the selected IdP. Test enrollment, recovery and fallback paths. If assurance cannot be established, disable those functions rather than display a false protection claim.

## Failure and verification

AUTH-01 covers invalid issuer/audience/nonce, replayed code, expired state, changed invite, wrong recipient and logout. AUTH-02 covers CSRF tokens plus exact Origin checks on mutations and session rotation. AUTH-03 runs a real local OIDC authorization flow; handcrafted dev identity headers are never enabled in production.

Use allowlisted return paths after login, fail closed when membership lookup fails, and show an accessible sign-in error without leaking token or identity configuration details.

<!-- page -->
# Customer Data Model

Use UUID primary keys and UTC timestamptz values. Each customer-owned record has tenant_id NOT NULL; project-owned records also have project_id. Login principals are global minimal authentication records and do not contain discovered customer identity data.

| Entity group | Required fields and relations | Integrity requirement |
| --- | --- | --- |
| Tenant and membership | Region, state; principal, action grants, expiry; project memberships | A project belongs to one tenant; inactive membership cannot authorize |
| Source connection | Project, provider/native tenant, capability manifest, configuration version, secret reference | MVP connections belong to one project; no implicit sharing or normal-row secrets |
| Discovery run | Project/source, collection kinds, status, observation window, connector/mapper versions | Run and observations inherit the same tenant/project/source scope |
| Source object and revision | Kind, external ID, normalized fields, source revision and observations | Unique tenant/source/kind/external ID; attributes do not become identity keys |
| Source edge and revision | Direct relationship, endpoints, scope and provenance | Endpoints have compatible tenant and source unless a reviewed mapping is used |
| Canonical identity and mapping | Source object, method, confidence and review decision | Cross-source joins remain explicit and reversible |
| Application and entitlement catalogue | Owner, protocol, business meaning and integration coverage | Unknown owner or coverage remains visible |

Preserve accounts, groups, applications, resources and entitlements as source-specific objects. Preserve direct membership, assignment and policy attachment separately from computed access. Any derived relationship records algorithm version, input revisions and known limitations; the MVP does not claim complete effective permissions. Sources and their observations are project-owned in the MVP; a shared-source model needs a later explicit authorization design.

## Observations and correlation

Store latest-observed data separately from authoritative promoted collection baselines. Observation timestamps distinguish collected_at from provider_updated_at when available. Native identifiers preserve their provider semantics; display names and email addresses can change or be reused.

A suggested identity match is not approved until the configured reviewer records the method and decision. Manual merges require provenance and must be reversible without rewriting historical snapshots. Deleted or missing source objects retain historical references where the retention policy permits them.

DATA-01 requires foreign keys, uniqueness, state checks and tenant consistency to reject invalid inserts independently of API validation. DATA-02 ensures a cross-source email match cannot silently merge principals or grant workspace access. DATA-03 ensures counts and search queries use permitted tenant/project scope and disclose collection limitations.

<!-- page -->
# Delivery Records and Database Isolation

| Record | Essential content | Version and ownership rule |
| --- | --- | --- |
| Finding | Rationale, severity, owner, evidence links, recommendation and verification status | Changes record actor and previous version |
| Plan revision and wave | Scope, dependencies, mappings, tests, rollback and exceptions | Submitted revision is immutable; a change creates a new revision |
| Approval | Revision/hash, approver, decision, time and expiry | Cannot migrate to changed content or be deleted as ordinary editing |
| Deliverable revision and acceptance | Frozen included record revisions/digest, scope and customer decision | Distinct from plan approval, evidence scan status and export generation |
| Test result | Test revision, source/baseline, performer, outcome and evidence | Unsupported or not executed differs from pass |
| Exception | Customer risk owner, rationale, compensating controls and expiry | Accepted exception is distinct from verified remediation |
| Evidence artifact | Object reference, digest, scan state, provenance and retention | Safety approval does not establish factual accuracy |
| Export and manifest | Scope, included revisions, classification, timestamps and digests | No secret or unauthorized project content |
| Audit and outbox | Actor/action/target/version/outcome and durable publication state | Sensitive changes require atomic audit recording |

## Isolation and constraints

Use composite foreign keys that include tenant_id and project_id for project-owned references. A source/run/observation cannot reference another project even inside one tenant. Source-object identity is unique on (tenant_id, source_id, object_kind, external_id). Preserve historical revisions referenced by approvals; avoid cascading deletion of accepted evidence. Apply checked states and valid time intervals.

Enable and force PostgreSQL RLS on customer tables. API and domain-worker roles neither own tables nor have BYPASSRLS. Separate schema-owner/migration credentials and narrowly scoped queue access. Table owners and privileged roles can bypass normal RLS unless appropriately constrained. [T02]

After application authorization, set tenant and principal context transaction-locally using parameterized set_config calls. Missing context fails closed. Never persist session-level tenant settings across pooled requests. RLS is defense against application mistakes, not protection from a fully compromised trusted server that can set context.

Enforce project membership in server policies; add project-level RLS where needed and test it without recursive policies. Index tenant-prefixed foreign keys and demonstrated filter/sort patterns. Use cursor pagination and EXPLAIN evidence for large inventory queries.

DB-01 covers direct SQL attempts across tenants, mismatched composite references and pool reuse after success, error and rollback. DB-02 covers least-privilege runtime roles and no owner credentials in applications. Use expand/backfill/contract migrations; destructive reversal requires a reviewed recovery plan rather than pretending deleted data is recoverable.

<!-- page -->
# Findings Plans and Evidence State Machines

## Distinct state dimensions

| Object | Required states | Critical rule |
| --- | --- | --- |
| Work item | Not started, in progress, awaiting customer, ready for review, accepted | Work progress is not a control result |
| Connection | Not configured, awaiting authorization, connected, degraded, reconnect required, disconnected | Successful validation and fresh collection are separate |
| Collection | Queued, running, complete, partial, failed, cancelled | Partial results cannot replace the complete baseline |
| Evidence | Quarantined, scanned, accepted, rejected, superseded | Unsafe material is inaccessible to ordinary viewers |
| Plan | Draft, submitted, approved, rejected, withdrawn, expired | Approval binds the immutable revision and scope |
| Deliverable revision | Draft, submitted, accepted, rejected, superseded | Customer acceptance binds frozen included record versions and digest |
| Control outcome | Not assessed, evidence required, verified pass, verified gap, accepted exception, unsupported | No unsupported or exception state is counted as pass |

## Migration workflow

Classify apps, review mappings, define positive/negative tests and recovery procedures, then submit the revision. Its digest freezes baseline/run IDs, source configuration versions, observation windows, coverage and freshness criteria. Later collection cannot replace approval inputs; material drift requires review or an exception. Customers separately authorize external operators. Execution claims remain unverified until testing.

Test joiners, movers, leavers, guests, privileged access, recovery, app-local login, legacy protocols and gateway bypass. Discovery cannot prove session revocation or denial across all routes. Attach scoped test evidence and identify unsupported paths.

## Approval and closure controls

Use optimistic concurrency and revision digests. Changed mappings, tests, scope or exceptions invalidate prior approval for current use. Retain history. In the MVP, a creator cannot approve their own plan and an implementer cannot verify their own accepted control result, even with multiple roles. Record external operator identity; if independence is unestablished, retain verification pending. Customer-designated risk owners accept residual risk and expiry.

A finding moves through open, implementation reported, verification pending and verified closed. Tickets and attestations cannot establish verified closure. Contradictory later evidence reopens it while preserving the original decision.

Deliverable acceptance is a separate decision on an immutable revision with frozen record references and digest. Assigned eligible customer approvers accept or reject it; stale revisions fail. Changes create a new revision. Label draft exports. Acceptance cannot substitute for plan approval, scan safety or control verification, or execute IAM changes.

WORKFLOW-01 rejects stale, self-issued and out-of-scope approvals. WORKFLOW-02 rejects verified closure without required evidence and independence. WORKFLOW-03 proves transitions never invoke customer writes. WORKFLOW-04 retains expiry, rejection and unsupported results. WORKFLOW-05 tests deliverable acceptance independently of plan and scan decisions.

<!-- page -->
# Read Only Connector Contract

Each adapter exposes manifest, validateConnection, readPage, normalize and optional readDelta. The manifest declares object/edge types, required read permissions, API and connector versions, pagination/deletion semantics and unsupported coverage. There is no provision, grant, revoke or execute method.

| Contract output | Required information | Processing behavior |
| --- | --- | --- |
| Validation result | Native tenant/org/account IDs, scopes/capabilities and limitations | Compare with the approved connection; reject wrong-source credentials |
| Page | Typed observations, request ID, timestamps and continuation | Persist observations and checkpoint atomically |
| Delta | Opaque checkpoint and explicit change/deletion semantics | Invalid cursor requires controlled full reconciliation |
| Error | Authentication, permission, throttle, transient, cursor or invalid-data category | Bounded retries with provider guidance and jitter |

Read-only describes business semantics. OAuth token exchange and some read-only cloud RPCs can use POST. Enforce an allowlist of approved vendor actions and destinations together with source-side read permissions. No customer group change, lifecycle update, session revocation or credential rotation exists in the adapter interface.

## Collection and promotion

Runs record scope, collection kinds, mapper version and observation window. Serialize runs per source/collection or use fencing so an older run cannot replace newer state. Replayed pages and jobs must be repeat-safe. Checkpoints advance only after durable persistence.

Promote a baseline for a collection only after complete traversal and validation. A missing or denied collection stays visibly incomplete. Mark an object absent only on an explicit provider deletion or absence from a completed full collection. Absence from inventory is not verified deprovisioning. Show per-collection freshness when a run has mixed outcomes.

## Collector and transport security

Customer collectors require outbound access only, registered tenant/connection identities, credential rotation and revocation. Prefer customer-local source secrets; hosted connectors use a reviewed secret adapter. Queue payloads contain IDs and configuration versions, never secrets.

Validate configured hosts and continuation URLs, including redirects and DNS results. Prevent arbitrary URL fetches, metadata-service access and unrestricted private-network destinations. Customer-network access uses a separately approved route and allowlist, not a blanket bypass of SSRF defenses. [T07]

CONN-01 tests partial runs, duplicate pages, crash recovery, expired cursors, limits and wrong-source credentials. CONN-02 rejects write operations before transmission; review source grants/policies through non-mutating inspection or simulation. Never issue a mutating customer request to prove denial. CONN-03 records collector falsification limits; provenance is not independent proof of source truth.

<!-- page -->
# Initial Integration Capability Matrix

Implement one adapter at a time. The first recommended adapter is Entra account and group inventory; add app assignments, Okta and AWS only with documented permission and coverage tests. Commercial support status remains separate from a compiled adapter.

| Source | Initial read coverage | Required caveat and proof |
| --- | --- | --- |
| Entra Microsoft Graph | Users, groups/direct membership; service principals, app roles and application assignments when enabled | Validate least scopes per endpoint. Graph v1.0 group-member limitations and hidden membership remain visible [T08] [T09] |
| Okta | Users, groups/membership, apps and assignments | Prefer OAuth service app with private_key_jwt, read scopes and constrained admin role; follow Link pagination [T10] [T23] |
| AWS IAM Identity Center | Users/groups, membership, permission sets and account assignments | Temporary customer-approved read role; unique ExternalId for third-party AssumeRole. No complete AWS effective-permission claim [T18] [T24] |
| Legacy CSV or JSON | Typed agreed exports with owner and collection time | Imported assertions are not live connections or independently verified results |

## Entra details

Candidate permissions include User.Read.All, Group.Read.All and Application.Read.All for enabled collections. Verify current endpoint requirements and administrative consent before requesting them. Do not silently expand to Directory.Read.All, hidden-membership permissions or beta APIs.

For users and groups assigned to an application, use the service principal appRoleAssignedTo relationship. The similarly named appRoleAssignments relationship represents another grant direction. Preserve provider next/delta links and document eventual consistency and collection limits. [T09] [T25]

## Okta and AWS details

Okta service-app scopes and admin-role constraints are separate controls. Collection errors must expose insufficient privilege rather than show empty healthy results. Reconcile collections periodically where no supported incremental stream exists. [T10]

AWS third-party access needs a customer-created role, temporary STS credentials and an ExternalId unique to the customer boundary. Test that missing or wrong values fail. Identity Center assignments do not describe all SCPs, resource policies, session policies or conditional permissions. [T18]

Ship a manifest and permission worksheet for each integration: deployment path, supported APIs, object types, freshness, known exclusions, expected workload, customer setup and rotation. Label each as planned, fixture-tested, sandbox-validated or customer-approved. No interface should present fixture-tested as live-connected.

<!-- page -->
# REST API and Error Contract

Expose workspace endpoints through same-origin /api/v1 routes. Public intake uses its own service and contract. Generate OpenAPI and a typed client from runtime schemas; requests and responses are validated. Unknown fields are rejected on privileged mutations.

| Operation | Endpoint pattern | Authorization and result |
| --- | --- | --- |
| List engagements | GET /api/v1/projects | Current membership; cursor-paginated authorized projects |
| Inventory | GET /api/v1/projects/{projectId}/inventory | inventory.read; kind/source/freshness filters |
| Start collection | POST /api/v1/projects/{projectId}/sources/{sourceId}/runs | collect action and approved source; 202 job receipt |
| Run status | GET /api/v1/runs/{runId} | Same resource-level scope as its project/source |
| Plan edit | PATCH /api/v1/plans/{planId} | Draft-only edit; required If-Match |
| Review decision | POST /api/v1/plans/{planId}/decisions | Eligible reviewer; immutable revision and If-Match |
| Deliverable decision | POST /api/v1/deliverables/{deliverableId}/decisions | Assigned customer approver; submitted revision/digest and If-Match |
| Evidence upload | POST /api/v1/projects/{projectId}/evidence/uploads | Scoped upload grant; quarantined receipt |
| Export | POST /api/v1/projects/{projectId}/exports | export.create; 202 job receipt |
| Download | GET /api/v1/exports/{exportId}/download | Fresh export.download authorization and expiry |

## Request example

POST collection body: {"mode":"full","collections":["accounts","groups","memberships"]}. The server returns a run ID, requested coverage and status URL. The source connection and grant are looked up from tenant-owned canonical records, not trusted request claims.

An approval body includes revision_id, revision_digest, decision and rationale. The server recalculates the digest and checks eligible reviewer, current scope, expiry and segregation of duties. An ETag does not substitute for authorization.

## API behavior

Bind idempotency keys to tenant, actor, endpoint and request digest. The same key/body returns the original operation; a changed body returns 409. Use stable opaque cursors and deterministic sort order. If-Match is required for concurrent edits and review decisions.

Return 401 for unauthenticated access, 403 for denied permitted-context actions, 404 when hiding an unrelated resource, 409 for invalid state/idempotency conflict, 412 for stale revision, 422 for valid JSON with invalid fields and 429 with retry guidance for limits. Use structured problem details with type, title, status, detail, instance and correlation ID. Never return secrets, stack traces or unauthorized record counts. [T20]

API-01 tests object-level authorization and response minimization. API-02 tests duplicate requests, stale updates and pagination under concurrent insertion.

<!-- page -->
# Jobs Imports Uploads and Exports

## Job processing

Start with a durable queue adapter and transactional outbox or transactionally coupled enqueue. pg-boss is a candidate PostgreSQL adapter; business handlers remain idempotent even when the queue provides strong delivery guarantees. [T19]

Jobs use canonical IDs, configuration version, attempt count and correlation ID. User-requested collection/export jobs recheck project/source ownership, current grant and cancellation before execution and result publication. Source or membership revocation stops that work. System scanning, purge and audit jobs use explicit internal policy and continue required safety/retention work after a user's revocation; lead-mail jobs stay in the intake service.

Queue bootstrap reads only minimal routing identifiers, not customer content, then loads the canonical job in a tenant-scoped transaction. It cannot use BYPASSRLS to read customer tables or trust a caller-supplied system role. Use heartbeat, lease expiry, bounded retries and dead letters. Scope files and keys to tenant/project/job.

Collection, scanning, export and mail delivery are distinct job types with bounded concurrency. Proposed limits are five collection jobs per cell, one per source and configurable per-tenant quotas. Do not keep a database transaction open during vendor network calls.

## Imports and evidence safety

Initially accept CSV and JSON for schema-validated inventory, and PDF for agreed evidence. Proposed limits are 25 MB per object, 100,000 import rows, bounded field lengths and 20 objects per upload batch. Reject archives, executables, unsupported encrypted documents and content with mismatched types.

Quarantine objects, randomize storage names, scan before ordinary access and parse in resource-limited processes without outbound network access. Record accepted/rejected versions and validation errors without exposing other records. A file passing malware checks can still contain false statements. Treat its text as untrusted data, not executable instructions. [T06]

## Export contract

Produce a JSON manifest, CSV inventory/results and a readable HTML report from frozen deliverable revisions; label draft/unaccepted output explicitly. A PDF export is optional. Include collection times, coverage, versions, decisions, unresolved findings, exceptions, classification and digests. Neutralize spreadsheet formula injection. Contextually escape all HTML values and prohibit embedded scripts or untrusted markup. Deliver as an attachment with restrictive CSP or a separately isolated viewer; no active export content runs in the portal origin.

Exports contain no secrets, unsupported inferred results presented as facts or unassigned project content. Demo exports remain labeled synthetic. Authenticated downloads recheck permission and retention status; initial exports expire after seven days. Avoid long-lived bearer download links.

JOB-01 covers duplicate delivery, crashes and revoked jobs. FILE-01 covers parser attacks, quarantine bypass and unauthorized downloads. EXPORT-01 covers scoped content, formula injection and reproducibility from the manifest.

<!-- page -->
# Audit Integrity Privacy and Retention

## Audit recording

Record login outcomes, grants, provider/connector configuration changes, support access, submitted revisions, review decisions, evidence changes, exports and administrative lifecycle events. Each event includes actor, tenant/project, action, resource/version, outcome, UTC time and correlation ID. Exclude tokens, raw secrets and unnecessary identity fields. Separate operational diagnostics from decision history. [T14]

Sensitive state changes and audit events commit together. Publish through a durable outbox to separately protected retention. A failed required audit write blocks the decision. Alert on publication backlog; do not continue indefinitely with an unmonitored queue.

Digests and signed or independently anchored manifests can reveal modification. Hashes alone do not prevent deletion, establish source truth or prove non-repudiation. The storage adapter declares append/version/retention capabilities, and the threat model documents which administrators can still alter data.

## Region and privacy boundaries

Assign a tenant to an approved deployment region. Keep customer content, evidence, queue data, backups, temporary files and sensitive logs inside that cell. Any control-plane metadata or remote support access outside it needs a documented processing and transfer review.

Define controller/processor responsibilities, instructions, authorized subprocessors, data minimization and deletion or return. Residency alone does not settle EU/UK transfer obligations. The prior research report provides transfer guidance; customer contracts and the selected deployment need their own assessment. [T15]

## Proposed retention configuration

Use explicit per-tenant schedules agreed before customer data enters the system. Starting configuration proposals are: raw collected pages 30 days, generated exports seven days, inactive inquiries 90 days, operational logs 30 days and backups 35 days. Evidence and audit duration are contract-defined, not automatically permanent. Legal holds must be authorized and visible.

Deletion disables access immediately and schedules controlled purge according to retention and holds. Record a minimal deletion ledger so recovery does not silently resurrect deleted content. A tenant restore is performed into an isolated environment, filtered and reviewed before reintroduction; never overwrite other tenants to recover one project.

AUDIT-01 tests atomic recording and tamper detection limits. PRIV-01 tests export/return, purge, backup expiry and deletion-ledger replay after restore. No public compliance claim is created merely because these requirements are written down.

<!-- page -->
# Deployment Operations and Recovery

## Environments and release

Use local, CI, staging and production environments with separate secrets and data. Local/CI/staging use synthetic fixtures or explicitly approved sandbox data. The same built image is promoted by digest; production configuration is separate. Keep public-site and workspace deployment credentials independent.

Provide a local Compose environment for PostgreSQL, compatible object storage, scanner, captured mail, a maintained test OIDC provider and the application processes. Bind development services to loopback where possible; documented development credentials are never valid in production. Production requires a separately selected provider adapter, region and real IdP configuration.

CI performs dependency install from lockfile, formatting/lint, type checks, unit/integration tests, production builds, container scanning, secret scanning and a version-pinned ASVS verification checklist. Maintain migration ordering and a reviewed backup before destructive schema changes. Independent penetration testing is required before sensitive hosted customer use. [T16]

## Observability

Emit structured logs, metrics and traces with redacted tenant-aware correlation. Measure API latency/errors, job queue age, retry/dead-letter rates, collection completeness, scan time, audit-outbox lag and export failure. Access to telemetry is scoped; logs do not carry raw identity inventories.

Readiness verifies essential dependencies without exposing configuration publicly. Alert on authorization anomaly, support grant, source credential failure and overdue backup verification. Agree incident owner, customer contact and service hours before operation.

## Recovery targets

Proposed initial targets are RPO at or below one hour and RTO at or below four hours for the workspace. These are design and drill targets, not contractual guarantees. The chosen database/object adapters must support them and be tested. Source re-collection is not a replacement for recovery of decisions and evidence.

Run database plus object restore drills into isolated infrastructure, validate manifests and approvals, replay deletion restrictions and revoke secrets exposed by an incident. Keep ordinary portal recovery independent of customer emergency identity access.

OPS-01 requires a documented successful restore drill. OPS-02 requires no public credentials or customer data in images, source or logs. OPS-03 requires a deployment and rollback runbook, published adapter capability matrix and known limitations before production approval.

<!-- page -->
# Nonfunctional Targets and Acceptance Evidence

These initial targets guide design and verification. Measure them on a declared environment and dataset; revise through an architecture decision rather than silently changing a test threshold.

| Area | Proposed target | Required evidence |
| --- | --- | --- |
| Tenant scale | 20 tenants per cell, 5,000 identities and 100,000 direct grant edges per tenant | Generated synthetic dataset, scoped counts and query plans |
| Concurrency | 20 concurrent interactive users; five collection jobs | Repeatable load test and queue fairness results |
| Interactive API | p95 at or below 500 ms for representative read endpoints, excluding external calls | Endpoint-level distribution, dataset and environment details |
| Portal response | Task and inventory pages usable within two seconds under test conditions | Browser timings and loading/error behavior |
| Public experience | Core Web Vitals targets on page 7 | Mobile lab evidence initially, field evidence when available |
| Availability | Initial 99.5% monthly planning objective | Synthetic checks and incident accounting; no implied SLA |
| Recovery | RPO one hour and RTO four hours | Timed restore drill across records and objects |
| Security | Deny-by-default scope and no customer write capability | Negative tests and reviewed threat model |

## Release evidence package

Include the exact test commands, exit results, screenshots, source versions, OpenAPI output, migration tests, tenant-isolation matrix, connector capability tests, performance setup and restore results. Distinguish tests that passed from ones not run because credentials or infrastructure are unavailable.

Do not accept a generic coverage percentage as proof of security. Tests must challenge unauthorized IDs, stale approvals, revoked memberships, malicious uploads and partial collection. A mock upstream can verify mapping and failure behavior; it cannot establish that a vendor integration works in a live customer tenant.

## Customer pilot acceptance

The customer can sign in, see only agreed projects, inspect provenance and freshness, provide evidence, review the correct immutable revision and export an accepted scoped report. The project owner confirms that terminology and tasks reflect the engagement. No step must depend on a hidden manual database edit.

NFR-01 records load and latency evidence. NFR-02 records accessible journeys and responsive screenshots. RELEASE-01 requires known limitations and external prerequisites to be visible. Release blockers include unresolved cross-tenant access, unsafe secrets, unsupported authentication assurance or customer-write paths.

<!-- page -->
# Implementation Milestones and Test Plan

| Milestone | Required scope | Done when |
| --- | --- | --- |
| R0 Foundation | Architecture decisions, monorepo commands, schemas and local dependencies | Clean setup, migrations and builds reproducible; no production infrastructure created |
| R1 Website | Service pages, reviewed draft content, inquiry intake and captured mail | WEB-01 to WEB-03 pass; no fake claims; production content/config blockers documented |
| R2 Portal | OIDC, tenant/project actions, imports, minimum quarantine/scan and atomic audit, findings, plans and deliverable decisions | AUTH, AUTHZ, DATA, DB, WORKFLOW and applicable FILE/AUDIT tests pass on real services |
| R3 Evidence and operation | Scoped exports, audit publication, retention, telemetry and recovery | FILE, EXPORT, AUDIT, PRIV and OPS checks pass; external production review remains explicit |
| R4 Connectors | Manifest, one adapter, sandbox capability and read-only behavior | CONN tests pass; unsupported coverage shown; live validation requires approved sandbox credentials |

## Required test layers

Unit tests cover state transitions, authorization policy, schema limits, matching decisions, CSV safety and deterministic manifest generation. Integration tests use real PostgreSQL for composite constraints, RLS, transactions and queue publication; real compatible object storage for upload/download isolation; and an actual local OIDC provider for the login flow.

Contract tests exercise provider fixtures for pagination, throttling, partial results, invalid cursors, deletion and permission denial. Browser tests cover public service navigation/inquiry receipt and two tenants with separate projects, consultant versus approver actions, rejected stale review, upload scan states and scoped exports.

Adversarial tests swap every customer resource ID between tenants and between projects, alter role grants during sessions/jobs, reuse a pooled connection after rollback, replay idempotency keys and inject hostile upload/URL content. Test audit-write failure and crashes between page persistence and checkpoint advancement.

## Expected command contract

The implementation must provide pnpm dev, pnpm lint, pnpm typecheck, pnpm test, pnpm test:integration, pnpm test:e2e and pnpm build. Add pnpm db:migrate, pnpm seed:demo, pnpm test:security and pnpm test:performance when their releases apply. Document prerequisites, actual commands and results in VERIFY.md; never list a check as passed without running it.

The demo seed contains at least two tenants and different project grants. Reset is allowed only in local/test environments and rejects production settings. No seeded production admin or authentication bypass is permitted.

<!-- page -->
# Agentic Development Contract and Release Decisions

## Using the prompts

Copy this technical directory into the target repository under docs/technical. Open that repository with Codex or Claude Code and submit the matching standalone prompt. Use one implementation agent at a time on a checkout. If parallel agents are later authorized, give them independent worktrees or disjoint ownership and review changes before combining them.

Each prompt tells the agent to inspect the repository, follow applicable instructions, read the specification, keep a milestone plan, implement in sequence and produce runnable verification evidence. OpenAI documents execution plans for extended work; Claude Code documents verification-first tasks and concise project instructions. [T17] [T21] [T22]

Agent-tool authentication is separate from application configuration. The MVP has no runtime OpenAI or Anthropic feature and needs no application model API key. If a future approved feature uses an LLM, it requires its own data handling, threat model, credential and evaluation decision. Uploaded customer text must not become agent instructions.

## Completion boundaries

A locally validated application can be delivered with real production prerequisites still outstanding. Missing secrets must produce truthful unavailable states and setup instructions, not simulated connections or bypassed authentication. Prepare deployable artifacts and a readiness report before requesting any release authorization.

## Owner decisions before publication or customer use

| Decision | Responsible owner | Blocking boundary |
| --- | --- | --- |
| Company name, domain and factual claims | Business owner and content owner | Public publication |
| Legal notices, retention and processors | Privacy/legal owner | Collection of real inquiry or customer data |
| Hosting provider, region, adapters and cost | Technical and business owners | Production provisioning |
| IdP registrations and privileged MFA assurance | Security and tenant sponsor | Real workspace access |
| Read permissions and sandbox/live source | Customer source owner | Connector activation |
| Threat review, penetration test and recovery | Security and operations owners | Sensitive hosted pilot |

These decisions do not block creating a complete local implementation with approved synthetic defaults. The next sections reproduce the two standalone prompts. Their implementation instruction is intended for a later build session; this document creation request has not deployed or connected the product.
