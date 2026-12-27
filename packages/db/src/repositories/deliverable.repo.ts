import type { PoolClient } from 'pg';
import type { Deliverable, DeliverableRevision, DeliverableStatus } from '@identity/domain';

export class DeliverableRepository {
  constructor(private client: PoolClient) {}

  async createDeliverable(deliv: Deliverable): Promise<Deliverable> {
    await this.client.query(
      `INSERT INTO deliverables
       (id, tenant_id, project_id, title, description, status, version, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        deliv.id,
        deliv.tenantId,
        deliv.projectId,
        deliv.title,
        deliv.description,
        deliv.status,
        deliv.version,
        deliv.createdAt,
        deliv.updatedAt
      ]
    );
    return deliv;
  }

  async getDeliverableById(tenantId: string, projectId: string, id: string): Promise<Deliverable | null> {
    const res = await this.client.query(
      'SELECT * FROM deliverables WHERE tenant_id = $1 AND project_id = $2 AND id = $3',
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
      status: r.status as DeliverableStatus,
      currentRevisionId: r.current_revision_id || undefined,
      acceptedRevisionId: r.accepted_revision_id || undefined,
      version: r.version,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString()
    };
  }

  async listDeliverables(tenantId: string, projectId: string): Promise<Deliverable[]> {
    const res = await this.client.query(
      'SELECT * FROM deliverables WHERE tenant_id = $1 AND project_id = $2 ORDER BY created_at DESC',
      [tenantId, projectId]
    );
    return res.rows.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      projectId: r.project_id,
      title: r.title,
      description: r.description,
      status: r.status as DeliverableStatus,
      currentRevisionId: r.current_revision_id || undefined,
      acceptedRevisionId: r.accepted_revision_id || undefined,
      version: r.version,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString()
    }));
  }

  async createDeliverableRevision(rev: DeliverableRevision): Promise<DeliverableRevision> {
    await this.client.query(
      `INSERT INTO deliverable_revisions
       (id, deliverable_id, revision_number, revision_digest, included_finding_ids, included_plan_revision_id, included_evidence_ids, summary, submitted_by_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        rev.id,
        rev.deliverableId,
        rev.revisionNumber,
        rev.revisionDigest,
        JSON.stringify(rev.includedFindingIds),
        rev.includedPlanRevisionId || null,
        JSON.stringify(rev.includedEvidenceIds),
        rev.summary,
        rev.submittedByPrincipalId,
        rev.createdAt
      ]
    );

    await this.client.query(
      `UPDATE deliverables
       SET current_revision_id = $1, status = 'submitted', version = version + 1, updated_at = NOW()
       WHERE id = $2`,
      [rev.id, rev.deliverableId]
    );

    return rev;
  }

  async getDeliverableRevisionById(revisionId: string): Promise<DeliverableRevision | null> {
    const res = await this.client.query('SELECT * FROM deliverable_revisions WHERE id = $1', [revisionId]);
    if (res.rowCount === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      deliverableId: r.deliverable_id,
      revisionNumber: r.revision_number,
      revisionDigest: r.revision_digest,
      includedFindingIds: r.included_finding_ids || [],
      includedPlanRevisionId: r.included_plan_revision_id || undefined,
      includedEvidenceIds: r.included_evidence_ids || [],
      summary: r.summary,
      submittedByPrincipalId: r.submitted_by_id,
      createdAt: r.created_at.toISOString()
    };
  }

  async markDeliverableAccepted(deliverableId: string, revisionId: string): Promise<void> {
    await this.client.query(
      `UPDATE deliverables
       SET accepted_revision_id = $1, status = 'accepted', version = version + 1, updated_at = NOW()
       WHERE id = $2`,
      [revisionId, deliverableId]
    );
  }
}
