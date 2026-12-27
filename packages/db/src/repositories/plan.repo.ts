import type { PoolClient } from 'pg';
import type { MigrationPlan, PlanRevision, PlanStatus } from '@identity/domain';

export class PlanRepository {
  constructor(private client: PoolClient) {}

  async createPlan(plan: MigrationPlan): Promise<MigrationPlan> {
    await this.client.query(
      `INSERT INTO migration_plans
       (id, tenant_id, project_id, title, description, status, version, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        plan.id,
        plan.tenantId,
        plan.projectId,
        plan.title,
        plan.description,
        plan.status,
        plan.version,
        plan.createdAt,
        plan.updatedAt
      ]
    );
    return plan;
  }

  async getPlanById(tenantId: string, projectId: string, id: string): Promise<MigrationPlan | null> {
    const res = await this.client.query(
      'SELECT * FROM migration_plans WHERE tenant_id = $1 AND project_id = $2 AND id = $3',
      [tenantId, projectId, id]
    );
    if (res.rowCount === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      tenantId: r.tenant_id,
      projectId: r.project_id,
      title: r.title,
      description: r.description,
      status: r.status as PlanStatus,
      currentRevisionId: r.current_revision_id || undefined,
      approvedRevisionId: r.approved_revision_id || undefined,
      version: r.version,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString()
    };
  }

  async listPlans(tenantId: string, projectId: string): Promise<MigrationPlan[]> {
    const res = await this.client.query(
      'SELECT * FROM migration_plans WHERE tenant_id = $1 AND project_id = $2 ORDER BY created_at DESC',
      [tenantId, projectId]
    );
    return res.rows.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      projectId: r.project_id,
      title: r.title,
      description: r.description,
      status: r.status as PlanStatus,
      currentRevisionId: r.current_revision_id || undefined,
      approvedRevisionId: r.approved_revision_id || undefined,
      version: r.version,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString()
    }));
  }

  async createPlanRevision(revision: PlanRevision): Promise<PlanRevision> {
    await this.client.query(
      `INSERT INTO plan_revisions
       (id, plan_id, revision_number, revision_digest, author_id, summary, waves, baseline_run_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        revision.id,
        revision.planId,
        revision.revisionNumber,
        revision.revisionDigest,
        revision.authorId,
        revision.summary,
        JSON.stringify(revision.waves),
        revision.baselineRunId,
        revision.createdAt
      ]
    );

    // Update plan pointer and status to submitted
    await this.client.query(
      `UPDATE migration_plans
       SET current_revision_id = $1, status = 'submitted', version = version + 1, updated_at = NOW()
       WHERE id = $2`,
      [revision.id, revision.planId]
    );

    return revision;
  }

  async getRevisionById(revisionId: string): Promise<PlanRevision | null> {
    const res = await this.client.query('SELECT * FROM plan_revisions WHERE id = $1', [revisionId]);
    if (res.rowCount === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      planId: r.plan_id,
      revisionNumber: r.revision_number,
      revisionDigest: r.revision_digest,
      authorId: r.author_id,
      summary: r.summary,
      waves: r.waves,
      baselineRunId: r.baseline_run_id,
      createdAt: r.created_at.toISOString()
    };
  }

  async markPlanApproved(planId: string, revisionId: string): Promise<void> {
    await this.client.query(
      `UPDATE migration_plans
       SET approved_revision_id = $1, status = 'approved', version = version + 1, updated_at = NOW()
       WHERE id = $2`,
      [revisionId, planId]
    );
  }

  async markPlanRejected(planId: string): Promise<void> {
    await this.client.query(
      `UPDATE migration_plans
       SET status = 'rejected', version = version + 1, updated_at = NOW()
       WHERE id = $1`,
      [planId]
    );
  }
}
