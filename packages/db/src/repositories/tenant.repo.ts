import type { PoolClient } from 'pg';
import type { Tenant, UserPrincipal, TenantMembership, WorkspaceRole } from '@identity/domain';

export class TenantRepository {
  constructor(private client: PoolClient) {}

  async createTenant(tenant: Tenant): Promise<Tenant> {
    await this.client.query(
      `INSERT INTO tenants (id, name, slug, region, state, is_synthetic_demo, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        tenant.id,
        tenant.name,
        tenant.slug,
        tenant.region,
        tenant.state,
        tenant.isSyntheticDemo,
        tenant.createdAt,
        tenant.updatedAt
      ]
    );
    return tenant;
  }

  async getTenantById(id: string): Promise<Tenant | null> {
    const res = await this.client.query('SELECT * FROM tenants WHERE id = $1', [id]);
    if (res.rowCount === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      region: row.region,
      state: row.state,
      isSyntheticDemo: row.is_synthetic_demo,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString()
    };
  }

  async getTenantBySlug(slug: string): Promise<Tenant | null> {
    const res = await this.client.query('SELECT * FROM tenants WHERE slug = $1', [slug]);
    if (res.rowCount === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      region: row.region,
      state: row.state,
      isSyntheticDemo: row.is_synthetic_demo,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString()
    };
  }

  async upsertPrincipal(principal: UserPrincipal): Promise<UserPrincipal> {
    const res = await this.client.query(
      `INSERT INTO user_principals (id, issuer, subject, email, display_name, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (issuer, subject) DO UPDATE
       SET display_name = EXCLUDED.display_name, email = EXCLUDED.email
       RETURNING *`,
      [
        principal.id,
        principal.issuer,
        principal.subject,
        principal.email,
        principal.displayName,
        principal.createdAt
      ]
    );
    const row = res.rows[0];
    return {
      id: row.id,
      issuer: row.issuer,
      subject: row.subject,
      email: row.email,
      displayName: row.display_name,
      createdAt: row.created_at.toISOString()
    };
  }

  async addTenantMembership(membership: TenantMembership): Promise<TenantMembership> {
    await this.client.query(
      `INSERT INTO tenant_memberships (id, tenant_id, principal_id, role, is_active, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        membership.id,
        membership.tenantId,
        membership.principalId,
        membership.role,
        membership.isActive,
        membership.expiresAt,
        membership.createdAt
      ]
    );
    return membership;
  }

  async getMembership(tenantId: string, principalId: string): Promise<TenantMembership | null> {
    const res = await this.client.query(
      `SELECT * FROM tenant_memberships WHERE tenant_id = $1 AND principal_id = $2 AND is_active = true`,
      [tenantId, principalId]
    );
    if (res.rowCount === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      tenantId: row.tenant_id,
      principalId: row.principal_id,
      role: row.role as WorkspaceRole,
      isActive: row.is_active,
      expiresAt: row.expires_at ? row.expires_at.toISOString() : undefined,
      createdAt: row.created_at.toISOString()
    };
  }
}
