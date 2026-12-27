# ADR-006: Threat Model and Security Boundaries

## Context
The platform manages sensitive customer enterprise data (identities, account memberships, applications, risk findings, migration architectures). It must maintain strict trust boundaries and defense-in-depth across the entire system.

## Decision
We enforce three fundamental architectural trust boundaries:
1. **ARCH-01 (Intake Isolation)**: The public inquiry application (`apps/intake`) operates under dedicated credentials and connects only to a separate leads database. It possesses zero network credentials or routes to the customer delivery database. A total compromise of the public website cannot lead to customer workspace compromise.
2. **ARCH-02 (Tenant & Job Authorization)**: Tenant IDs passed in URLs or job payloads are treated purely as selectors, never as authorization grants. Every API request, background worker task, and file download checks the authenticated caller's active project grant and current membership.
3. **ARCH-03 (No Customer IAM Writes)**: The platform never writes to customer identity providers. External migration tasks approved in the portal must be executed by customer operators outside the platform.

Furthermore:
- **Segregation of Duties**: Plan authors cannot approve their own plans (`WORKFLOW-01`); finding remediators cannot verify their own findings (`WORKFLOW-02`).
- **File Safety**: Uploaded evidence is quarantined in an isolated storage bucket, checked for size, MIME type, and malware signatures before being made accessible to portal viewers.
- **Export Safety**: CSV exports neutralize formula injection (e.g. `=cmd|' /C calc'!A0`); HTML reports are rendered with contextual escaping and strict CSP headers.

## Consequences
- Multi-layered defense against data exfiltration, privilege escalation, and cross-tenant leakage.
