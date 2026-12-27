import type { PoolClient } from 'pg';
import type { Project, ProjectMembership, WorkspaceRole } from '@identity/domain';

export class ProjectRepository {
  constructor(private client: PoolClient) {}

  async createProject(project: Project): Promise<Project> {
    await this.client.query(
      `INSERT INTO projects (id, tenant_id, name, slug, description, status, scope_summary, target_completion_date, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        project.id,
        project.tenantId,
        project.name,
        project.slug,
        project.description,
        project.status,
        project.scopeSummary,
        project.targetCompletionDate,
        project.createdAt,
        project.updatedAt
      ]
    );
    return project;
  }

  async listProjectsForPrincipal(tenantId: string, principalId: string): Promise<Project[]> {
    // If tenant admin, can see all projects in tenant; otherwise must be member of project
    const res = await this.client.query(
      `SELECT p.* FROM projects p
       LEFT JOIN project_memberships pm ON p.tenant_id = pm.tenant_id AND p.id = pm.project_id
       LEFT JOIN tenant_memberships tm ON p.tenant_id = tm.tenant_id
       WHERE p.tenant_id = $1 
         AND (pm.principal_id = $2 OR (tm.principal_id = $2 AND tm.role = 'TenantAdmin' AND tm.is_active = true))
       GROUP BY p.id, p.tenant_id, p.name, p.slug, p.description, p.status, p.scope_summary, p.target_completion_date, p.created_at, p.updated_at
       ORDER BY p.name ASC`,
      [tenantId, principalId]
    );

    return res.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      status: row.status,
      scopeSummary: row.scope_summary,
      targetCompletionDate: row.target_completion_date ? row.target_completion_date.toISOString().split('T')[0] : undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString()
    }));
  }

  async getProjectById(tenantId: string, projectId: string): Promise<Project | null> {
    const res = await this.client.query(
      'SELECT * FROM projects WHERE tenant_id = $1 AND id = $2',
      [tenantId, projectId]
    );
    if (res.rowCount === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      tenantId: row.tenant_id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      status: row.status,
      scopeSummary: row.scope_summary,
      targetCompletionDate: row.target_completion_date ? row.target_completion_date.toISOString().split('T')[0] : undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString()
    };
  }

  async addProjectMembership(membership: ProjectMembership): Promise<ProjectMembership> {
    await this.client.query(
      `INSERT INTO project_memberships (id, tenant_id, project_id, principal_id, project_role, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        membership.id,
        membership.tenantId,
        membership.projectId,
        membership.principalId,
        membership.projectRole,
        membership.createdAt
      ]
    );
    return membership;
  }

  async getProjectRole(tenantId: string, projectId: string, principalId: string): Promise<WorkspaceRole | null> {
    const res = await this.client.query(
      `SELECT project_role FROM project_memberships 
       WHERE tenant_id = $1 AND project_id = $2 AND principal_id = $3`,
      [tenantId, projectId, principalId]
    );
    if (res.rowCount === 0) return null;
    return res.rows[0].project_role as WorkspaceRole;
  }
}
