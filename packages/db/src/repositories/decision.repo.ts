import type { PoolClient } from 'pg';
import type { Decision, DecisionKind, DecisionOutcome } from '@identity/domain';

export class DecisionRepository {
  constructor(private client: PoolClient) {}

  async recordDecision(decision: Decision): Promise<Decision> {
    await this.client.query(
      `INSERT INTO decisions
       (id, tenant_id, project_id, kind, target_id, target_revision_digest, outcome, decided_by_id, rationale, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        decision.id,
        decision.tenantId,
        decision.projectId,
        decision.kind,
        decision.targetId,
        decision.targetRevisionDigest,
        decision.outcome,
        decision.decidedByPrincipalId,
        decision.rationale,
        decision.expiresAt || null,
        decision.createdAt
      ]
    );
    return decision;
  }

  async listDecisions(tenantId: string, projectId: string): Promise<Decision[]> {
    const res = await this.client.query(
      'SELECT * FROM decisions WHERE tenant_id = $1 AND project_id = $2 ORDER BY created_at DESC',
      [tenantId, projectId]
    );
    return res.rows.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      projectId: r.project_id,
      kind: r.kind as DecisionKind,
      targetId: r.target_id,
      targetRevisionDigest: r.target_revision_digest,
      outcome: r.outcome as DecisionOutcome,
      decidedByPrincipalId: r.decided_by_id,
      rationale: r.rationale,
      expiresAt: r.expires_at ? r.expires_at.toISOString() : undefined,
      createdAt: r.created_at.toISOString()
    }));
  }
}
