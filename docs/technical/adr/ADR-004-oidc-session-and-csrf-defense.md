# ADR-004: OIDC Authentication, Server-Side Sessions, and CSRF Defense

## Context
The customer delivery workspace requires enterprise authentication without becoming an identity provider itself. Customer identity systems (Entra ID, Okta) maintain identity authority. Upstream provider tokens must not be exposed to browsers or third parties.

## Decision
1. **OIDC Authorization Code Flow with PKCE**: Use PKCE S256 (`code_challenge` / `code_verifier`) with state and nonce parameters bound to the login transaction.
2. **Server-Side Token Storage**: Upstream access, refresh, and ID tokens are kept strictly on the server in session state. The browser receives only a high-entropy random opaque session identifier.
3. **Cookie Security**: Sessions are stored in `__Host-session` cookies with `HttpOnly`, `Secure`, `SameSite=Lax`, and `Path=/`.
4. **Session Expiry Policies**: 30-minute idle expiration, 8-hour absolute maximum session lifetime, and a requirement for re-authentication freshness within 15 minutes (`auth_time`) for sensitive actions (approvals, exports, membership changes).
5. **CSRF and Origin Protection**: State-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`) require both an anti-CSRF token in headers and strict validation of the `Origin` or `Referer` header against the allowlisted server origin.
6. **No Domain Auto-Enrollment**: Invitations are bound to specific recipient subjects and explicit tenant/project roles; possession of an email link or domain alone does not grant workspace access.

## Consequences
- Single-page application token theft via XSS is neutralized because tokens are never stored in `localStorage` or accessible to JavaScript.
- CSRF attacks from malicious web origins are blocked by dual Origin checks and CSRF tokens.
