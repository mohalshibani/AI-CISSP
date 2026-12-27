import type { PoolClient } from 'pg';
import type { AuditLogEntry, OutboxEvent } from '@identity/domain';

export class AuditRepository {
  constructor(private client: PoolClient) {}

  async recordAuditEvent(event: AuditLogEntry): Promise<AuditLogEntry> {
    await this.client.query(
      `INSERT INTO audit_log
       (id, tenant_id, project_id, actor_id, action, resource_type, resource_id, revision_digest, outcome, details, correlation_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        event.id,
        event.tenantId || null,
        event.projectId || null,
        event.actorId,
        event.action,
        event.resourceType,
        event.resourceId,
        event.revisionDigest || null,
        event.outcome,
        JSON.stringify(event.details || {}),
        event.correlationId,
        event.timestamp
      ]
    );
    return event;
  }

  async listAuditEvents(tenantId: string, projectId?: string, limit = 50): Promise<AuditLogEntry[]> {
    const values: unknown[] = [tenantId];
    let query = 'SELECT * FROM audit_log WHERE tenant_id = $1';
    if (projectId) {
      values.push(projectId);
      query += ` AND project_id = $2`;
    }
    values.push(limit);
    query += ` ORDER BY created_at DESC LIMIT $${values.length}`;

    const res = await this.client.query(query, values);
    return res.rows.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id || undefined,
      projectId: r.project_id || undefined,
      actorId: r.actor_id,
      action: r.action,
      resourceType: r.resource_type,
      resourceId: r.resource_id,
      revisionDigest: r.revision_digest || undefined,
      outcome: r.outcome,
      details: r.details,
      correlationId: r.correlation_id,
      timestamp: r.created_at.toISOString()
    }));
  }

  async createOutboxEvent(event: OutboxEvent): Promise<OutboxEvent> {
    await this.client.query(
      `INSERT INTO outbox_events (id, tenant_id, event_type, payload, status, retry_count, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        event.id,
        event.tenantId || null,
        event.eventType,
        JSON.stringify(event.payload),
        event.status,
        event.retryCount,
        event.createdAt
      ]
    );
    return event;
  }
}
