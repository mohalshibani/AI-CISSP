# Claude Code Build Prompt

Use this prompt in the target repository with docs/technical/SPEC.md available. The requested result is a working local implementation and reviewable deployment artifacts. Public release and real customer connections are separate decisions.

## Objective and product boundary

Implement the identity consultancy website and customer delivery workspace in docs/technical/SPEC.md as a senior software engineer using IAM, security and product judgment. Read the complete specification and inspect the repository before making changes. The specification is the implementation source of truth.

The product has a public consultancy website with durable inquiries and an invitation-only, tenant-isolated workspace for assessments, inventory, findings, migration plans, approvals, evidence and verification. Existing Entra, Okta, AWS and other identity systems continue to enforce customer authentication and entitlements. This product is not a new IdP and must not perform customer provisioning, entitlement changes, session revocation or automatic migrations.

Use vendor-neutral interfaces, portable container artifacts and separate public-intake credentials. Implement R0 through R4 in sequence with a complete local synthetic demonstration. R4 begins with one Entra read-only adapter; treat additional connectors as subsequent milestones. Do not expand scope into runtime AI or add an application model API key requirement.

## Explore, plan and execute

Read applicable CLAUDE.md, AGENTS.md, existing architectural decisions, package manifests, lockfiles and setup instructions. Reuse suitable components and reconcile conflicting repository conventions without erasing unrelated work. Select maintained compatible dependencies and pin them. Preserve the repository's intended structure where practical.

Write a concise execution plan before implementation. List milestones, acceptance tests, architecture decisions, unresolved external inputs and the next useful action. Maintain it as work progresses. Keep CLAUDE.md concise and link it to the specification and commands instead of pasting the entire document into persistent instructions. Use the repository's established planning convention if it has one.

Proceed with reversible local changes, needed project dependencies, local services and verification. This prompt does not authorize purchases, paid infrastructure, public deployment, external communications, production data or customer IAM writes. Do not repeatedly ask for permission for routine choices already specified. If a material ambiguity remains, ask a focused question and continue unaffected work. Do not delegate or create worktrees unless separately authorized.

## Security and data requirements

Use real PostgreSQL, tenant-consistent composite constraints, forced RLS and non-owner runtime roles. Set context transaction-locally after application authorization and test pool reuse after failures. Enforce current grants and resource scope on every request, background job and download; opaque IDs and hidden buttons are not authorization.

Use real local OIDC authorization flows with a maintained test provider. Keep tokens on the server, use secure opaque sessions and protect mutations against CSRF. Bind invitations to approved identity configuration and recipient policy. Do not link accounts through email alone, enroll by domain or invent MFA assurance. Disable privileged actions when required trusted assurance is unavailable.

<!-- page -->
# Claude Code Build Prompt Continued

## Delivery behavior and user experience

Build versioned plans and deliverables, immutable submitted revisions and frozen approval baselines, independent approval/verification and accurate closure. Deliverable acceptance, plan approval and scan safety are separate. Retain history and exception expiry. Minimum scanning and atomic audit accompany R2 imports and decisions. Approvals modify only workspace records.

Collect project-scoped observations through capability manifests, approved read actions and allowlisted destinations. Validate native source IDs against the approved connection. Checkpoints advance only after durable persistence. Preserve complete baselines on partial collection. Source-side permissions must be read-only, while token exchange and read RPCs may use POST. Reject writes before transmission; never issue customer writes to test denial.

Implement durable inquiry acceptance, transactional publication, repeat-safe workers, quarantined/scanned imports, protected evidence, scoped escaped non-executable exports and atomic audit. Distinguish user-granted jobs from internal safety/retention jobs. Treat uploads and provider payloads as untrusted data. Avoid logging secrets, raw inventories or inquiry messages. Test retention and recovery limits.

Use the specified consultancy pages and workspace journeys. Apply the proposed visual direction with accessible typography, focus, labels, status messages, readable tables and mobile reflow. Use actual approved claims or marked drafts; never fabricate customers, certifications, ROI, prices or response commitments. A receipt must reflect a real persisted inquiry. Label synthetic workspaces and exports permanently. Missing integration credentials must produce honest setup and unavailable states.

## Evidence and done criteria

Provide setup instructions, safe environment examples, local dependency orchestration, reproducible migrations and at least two synthetic tenants with different project grants. Produce the specified pnpm commands, OpenAPI contract, architecture decisions, connector capability/permission worksheets, threat model, recovery runbook and VERIFY.md.

Run lint, type checks, unit tests, real PostgreSQL/storage/OIDC integration tests, complete browser journeys and production builds. Challenge cross-tenant and cross-project identifiers, revoked memberships, privilege escalation, stale/self-issued approvals, duplicate requests/jobs, malicious uploads, customer write attempts and incomplete collections. Add declared-dataset performance and timed recovery evidence as their milestones apply.

Use browser screenshots to inspect the complete website and portal at the required viewport sizes. Perform keyboard checks and record accessibility limitations. Do not treat automated scores or generic test coverage as proof of conformance or security.

Record exact commands and actual results; distinguish passed, failed and not-run verification. Fix failures without weakening authorization or substituting simulated connections. Where real vendor credentials are unavailable, run local and fixture contract tests, record the exact sandbox validation still needed and continue independent work.

Deliver working source and a clear handover explaining completed milestones, how to run the system, what was tested, known limitations and the specific production inputs still outstanding. Do not describe an unimplemented screen, mock integration or unperformed restore as complete. Local acceptance and production authorization are distinct boundaries; prepare reviewable release artifacts without publishing them.
