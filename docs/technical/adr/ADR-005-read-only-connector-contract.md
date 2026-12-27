# ADR-005: Read-Only Connector Contract and Collector Isolation

## Context
The platform collects identity configuration and observations from customer cloud directories (Entra ID, Okta, AWS IAM Identity Center) for analysis and migration planning. It must guarantee that customer accounts are never altered, deleted, or provisioned.

## Decision
1. **Strictly Read-Only Interface**: The `ConnectorAdapter` interface contains only read and normalization methods:
   - `manifest()`: Capability metadata, read permissions, supported object types.
   - `validateConnection(config, creds)`: Tests read access and confirms tenant identity.
   - `readPage(config, checkpoint)`: Reads a batch of read-only observations.
   - `normalize(raw)`: Pure mapping to canonical data structures.
   - `readDelta(config, checkpoint)`: Optional incremental change polling.
   No mutating operations (`create`, `update`, `delete`, `provision`, `revoke`) exist in the interface.
2. **Pre-Transmission Rejection**: The HTTP transport client restricts outbound calls strictly to pre-approved read endpoints and methods. Any non-conforming or mutating request is aborted before transmission.
3. **SSRF Protections**: Configured hosts and pagination URLs (e.g., `@odata.nextLink`) are validated against an allowlist of vendor API domains (e.g. `graph.microsoft.com`). Cloud metadata services (e.g. `169.254.169.254`) and internal RFC1918 loopback addresses are blocked.
4. **Absence vs. Deprovisioning**: Missing an object during a partial or interrupted collection run is never treated as deprovisioning. Deletions are only recorded upon explicit tombstone records or completed full reconciliation baselines.

## Consequences
- Impossible to execute accidental customer modifications from within the delivery workspace.
- High resilience against SSRF vulnerabilities during connector pagination traversal.
