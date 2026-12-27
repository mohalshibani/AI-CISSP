# Connector Manifest & Permission Worksheet: Entra ID (Microsoft Graph)

## 1. Connector Identification
- **Identifier**: `entra-id`
- **Display Name**: Microsoft Entra ID (Microsoft Graph)
- **Adapter Version**: `1.0.0`
- **Supported Graph API**: `v1.0` (production stable endpoint only; beta endpoints strictly prohibited)
- **Mode**: STRICTLY READ-ONLY (No provision, update, delete, or credential manipulation methods exist)

---

## 2. Capability Matrix & Permissions

| Entity Type | Endpoint | Required Delegated/App Scope | Coverage & Semantics | Known Exclusions / Caveats |
|---|---|---|---|---|
| **Users** | `GET /v1.0/users` | `User.Read.All` | User accounts, accountEnabled, userPrincipalName, mail, department, jobTitle | Guest user redemption status may require separate tenant permissions. |
| **Groups** | `GET /v1.0/groups` | `Group.Read.All` | Security groups, M365 groups, mailEnabled, securityEnabled | Dynamic membership rules are captured as criteria, not evaluated in real-time. |
| **Direct Memberships** | `GET /v1.0/groups/{id}/members` | `Group.Read.All` | Direct user and nested group assignments | Graph v1.0 does not expand transitive members automatically; transitive expansion is recorded as separate derived edge. Hidden memberships are surfaced as limitations. |
| **Service Principals** | `GET /v1.0/servicePrincipals` | `Application.Read.All` | Enterprise applications, app IDs, service principal names | Certificate keys and client secrets are NEVER retrieved or queried. |
| **App Roles** | `GET /v1.0/servicePrincipals/{id}/appRoles` | `Application.Read.All` | Defined application roles, values, descriptions | Disabled app roles are flagged. |
| **App Role Assignments** | `GET /v1.0/servicePrincipals/{id}/appRoleAssignedTo` | `Application.Read.All` | Grants of application roles to users, groups, and service principals | Uses `appRoleAssignedTo` (inbound assignment). Distinct from `appRoleAssignments`. |

---

## 3. Operational Characteristics
- **Pagination**: Strictly follows `@odata.nextLink`. The target URL is validated against the allowlisted domain `graph.microsoft.com` before following next page.
- **Throttling & Backoff**: Handles HTTP 429 responses by reading the `Retry-After` header. Applies exponential backoff with random jitter (minimum 1.5x, max 60s).
- **Transient Errors**: Handles HTTP 503 and 504 with maximum 3 retries.
- **Checkpointing**: Checkpoint state stores `@odata.nextLink` and record counts. Checkpoints advance only AFTER durable persistence of observation pages into the database.
- **Absence Semantics**: Absence of an object in a partial collection run retains previous snapshot status. Objects are marked absent only after a complete, successful full collection or via delta tombstone.

---

## 4. Source-Side Permission Setup Checklist for Customer
1. Register an Entra ID App Registration in customer tenant: e.g. `Identity-Delivery-Collector-ReadOnly`.
2. Grant Microsoft Graph Application Permissions:
   - `User.Read.All`
   - `Group.Read.All`
   - `Application.Read.All`
3. Perform Microsoft Entra Admin Consent (Customer Global Admin or Privileged Role Admin).
4. Configure Certificate or Client Secret; register Secret Reference in Workspace Project Source Connection (raw secrets are NEVER stored in customer tables).
5. Verify outbound-only connectivity from collector to `https://login.microsoftonline.com` and `https://graph.microsoft.com`.
