import type { PoolClient } from 'pg';
import type { Finding, FindingStatus, FindingSeverity } from '@identity/domain';

export class FindingRepository {
  constructor(private client: PoolClient) {}

  async createFinding(finding: Finding): Promise<Finding> {
    await this.client.query(
      `INSERT INTO findings
       (id, tenant_id, project_id, title, description, severity, status, category, affected_resource_ids, recommendation, evidence_artifact_ids, version, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        finding.id,
        finding.tenantId,
        finding.projectId,
        finding.title,
        finding.description,
        finding.severity,
        finding.status,
        finding.category,
        JSON.stringify(finding.affectedResourceIds),
        finding.recommendation,
        JSON.stringify(finding.evidenceArtifactIds),
        finding.version,
        finding.createdAt,
        finding.updatedAt
      ]
    );
    return finding;
  }

  async getFindingById(tenantId: string, projectId: string, id: string): Promise<Finding | null> {
    const res = await this.client.query(
      'SELECT * FROM findings WHERE tenant_id = $1 AND project_id = $2 AND id = $3',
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
      severity: r.severity as FindingSeverity,
      status: r.status as FindingStatus,
      category: r.category,
      affectedResourceIds: r.affected_resource_ids || [],
      recommendation: r.recommendation,
      remediatedById: r.remediated_by_id || undefined,
      remediatedAt: r.remediated_at ? r.remediated_at.toISOString() : undefined,
      verifiedById: r.verified_by_id || undefined,
      verifiedAt: r.verified_at ? r.verified_at.toISOString() : undefined,
      evidenceArtifactIds: r.evidence_artifact_ids || [],
      version: r.version,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString()
    };
  }

  async listFindings(tenantId: string, projectId: string, status?: FindingStatus): Promise<Finding[]> {
    const values: unknown[] = [tenantId, projectId];
    let query = 'SELECT * FROM findings WHERE tenant_id = $1 AND project_id = $2';
    if (status) {
      values.push(status);
      query += ` AND status = $3`;
    }
    query += ' ORDER BY created_at DESC';

    const res = await this.client.query(query, values);
    return res.rows.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      projectId: r.project_id,
      title: r.title,
      description: r.description,
      severity: r.severity as FindingSeverity,
      status: r.status as FindingStatus,
      category: r.category,
      affectedResourceIds: r.affected_resource_ids || [],
      recommendation: r.recommendation,
      remediatedById: r.remediated_by_id || undefined,
      remediatedAt: r.remediated_at ? r.remediated_at.toISOString() : undefined,
      verifiedById: r.verified_by_id || undefined,
      verifiedAt: r.verified_at ? r.verified_at.toISOString() : undefined,
      evidenceArtifactIds: r.evidence_artifact_ids || [],
      version: r.version,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString()
    }));
  }

  async recordTransition(
    tenantId: string,
    projectId: string,
    findingId: string,
    fromStatus: FindingStatus,
    toStatus: FindingStatus,
    actorId: string,
    notes: string,
    additionalData?: { remediated?: boolean; verified?: boolean }
  ): Promise<void> {
    const transitionId = crypto.randomUUID();
    await this.client.query(
      `INSERT INTO finding_transitions
       (id, tenant_id, project_id, finding_id, from_status, to_status, actor_id, notes, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
      [transitionId, tenantId, projectId, findingId, fromStatus, toStatus, actorId, notes]
    );

    let updateFields = 'status = $1, version = version + 1, updated_at = NOW()';
    const params: unknown[] = [toStatus, tenantId, projectId, findingId];

    if (additionalData?.remediated) {
      params.push(actorId);
      updateFields += `, remediated_by_id = $${params.length}, remediated_at = NOW()`;
    }
    if (additionalData?.verified) {
      params.push(actorId);
      updateFields += `, verified_by_id = $${params.length}, verified_at = NOW()`;
    }

    await this.client.query(
      `UPDATE findings SET ${updateFields}
       WHERE tenant_id = $2 AND project_id = $3 AND id = $4`,
      params
    );
  }
}
