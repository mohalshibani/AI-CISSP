import type { PoolClient } from 'pg';
import type {
  SourceConnection,
  DiscoveryRun,
  SourceObject,
  SourceEdge,
  ApplicationCatalogItem,
  ObjectKind,
  RunStatus
} from '@identity/domain';

export class InventoryRepository {
  constructor(private client: PoolClient) {}

  async createSourceConnection(conn: SourceConnection): Promise<SourceConnection> {
    await this.client.query(
      `INSERT INTO source_connections 
       (id, tenant_id, project_id, provider, display_name, native_tenant_id, status, secret_reference, configuration_version, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        conn.id,
        conn.tenantId,
        conn.projectId,
        conn.provider,
        conn.displayName,
        conn.nativeTenantId,
        conn.status,
        conn.secretReference,
        conn.configurationVersion,
        conn.createdAt,
        conn.updatedAt
      ]
    );
    return conn;
  }

  async listSourceConnections(tenantId: string, projectId: string): Promise<SourceConnection[]> {
    const res = await this.client.query(
      'SELECT * FROM source_connections WHERE tenant_id = $1 AND project_id = $2 ORDER BY display_name ASC',
      [tenantId, projectId]
    );
    return res.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      projectId: row.project_id,
      provider: row.provider,
      displayName: row.display_name,
      nativeTenantId: row.native_tenant_id,
      status: row.status,
      secretReference: row.secret_reference,
      configurationVersion: row.configuration_version,
      lastValidatedAt: row.last_validated_at ? row.last_validated_at.toISOString() : undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString()
    }));
  }

  async createDiscoveryRun(run: DiscoveryRun): Promise<DiscoveryRun> {
    await this.client.query(
      `INSERT INTO discovery_runs
       (id, tenant_id, project_id, source_id, status, requested_collections, completed_collections, item_count, observation_window_start, connector_version, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        run.id,
        run.tenantId,
        run.projectId,
        run.sourceId,
        run.status,
        JSON.stringify(run.requestedCollections),
        JSON.stringify(run.completedCollections),
        run.itemCount,
        run.observationWindowStart,
        run.connectorVersion,
        run.createdAt
      ]
    );
    return run;
  }

  async updateDiscoveryRunStatus(
    tenantId: string,
    runId: string,
    status: RunStatus,
    itemCount: number,
    completedCollections: string[],
    errorMessage?: string
  ): Promise<void> {
    await this.client.query(
      `UPDATE discovery_runs
       SET status = $1, item_count = $2, completed_collections = $3, error_message = $4, completed_at = NOW()
       WHERE tenant_id = $5 AND id = $6`,
      [status, itemCount, JSON.stringify(completedCollections), errorMessage || null, tenantId, runId]
    );
  }

  async upsertSourceObject(obj: SourceObject): Promise<SourceObject> {
    await this.client.query(
      `INSERT INTO source_objects
       (id, tenant_id, project_id, source_id, kind, external_id, display_name, attributes, collected_at, is_deleted, version)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (tenant_id, source_id, kind, external_id) DO UPDATE
       SET display_name = EXCLUDED.display_name,
           attributes = EXCLUDED.attributes,
           collected_at = EXCLUDED.collected_at,
           is_deleted = false,
           version = source_objects.version + 1`,
      [
        obj.id,
        obj.tenantId,
        obj.projectId,
        obj.sourceId,
        obj.kind,
        obj.externalId,
        obj.displayName,
        JSON.stringify(obj.attributes),
        obj.collectedAt,
        obj.isDeleted,
        obj.version
      ]
    );
    return obj;
  }

  async listSourceObjects(
    tenantId: string,
    projectId: string,
    options?: { kind?: ObjectKind; limit?: number; cursor?: string }
  ): Promise<{ items: SourceObject[]; nextCursor?: string }> {
    const limit = options?.limit || 50;
    const values: unknown[] = [tenantId, projectId];
    let query = `SELECT * FROM source_objects WHERE tenant_id = $1 AND project_id = $2 AND is_deleted = false`;

    if (options?.kind) {
      values.push(options.kind);
      query += ` AND kind = $${values.length}`;
    }

    if (options?.cursor) {
      values.push(options.cursor);
      query += ` AND display_name > $${values.length}`;
    }

    values.push(limit + 1);
    query += ` ORDER BY display_name ASC LIMIT $${values.length}`;

    const res = await this.client.query(query, values);
    const hasMore = res.rows.length > limit;
    const rows = hasMore ? res.rows.slice(0, limit) : res.rows;
    const nextCursor = hasMore ? rows[rows.length - 1].display_name : undefined;

    const items: SourceObject[] = rows.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      projectId: r.project_id,
      sourceId: r.source_id,
      kind: r.kind,
      externalId: r.external_id,
      displayName: r.display_name,
      attributes: r.attributes,
      collectedAt: r.collected_at.toISOString(),
      providerUpdatedAt: r.provider_updated_at ? r.provider_updated_at.toISOString() : undefined,
      isDeleted: r.is_deleted,
      version: r.version
    }));

    return { items, nextCursor };
  }

  async upsertApplicationCatalog(app: ApplicationCatalogItem): Promise<ApplicationCatalogItem> {
    await this.client.query(
      `INSERT INTO application_catalog
       (id, tenant_id, project_id, name, owner, protocol, business_criticality, source_connection_id, auth_coverage, lifecycle_coverage, entitlement_coverage, verification_coverage, notes, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (id) DO UPDATE
       SET name = EXCLUDED.name, owner = EXCLUDED.owner, protocol = EXCLUDED.protocol,
           business_criticality = EXCLUDED.business_criticality,
           auth_coverage = EXCLUDED.auth_coverage, lifecycle_coverage = EXCLUDED.lifecycle_coverage,
           entitlement_coverage = EXCLUDED.entitlement_coverage, verification_coverage = EXCLUDED.verification_coverage,
           notes = EXCLUDED.notes`,
      [
        app.id,
        app.tenantId,
        app.projectId,
        app.name,
        app.owner || null,
        app.protocol,
        app.businessCriticality,
        app.sourceConnectionId,
        app.authCoverage,
        app.lifecycleCoverage,
        app.entitlementCoverage,
        app.verificationCoverage,
        app.notes || null,
        new Date().toISOString()
      ]
    );
    return app;
  }

  async listApplicationCatalog(tenantId: string, projectId: string): Promise<ApplicationCatalogItem[]> {
    const res = await this.client.query(
      'SELECT * FROM application_catalog WHERE tenant_id = $1 AND project_id = $2 ORDER BY name ASC',
      [tenantId, projectId]
    );
    return res.rows.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      projectId: r.project_id,
      name: r.name,
      owner: r.owner,
      protocol: r.protocol,
      businessCriticality: r.business_criticality,
      sourceConnectionId: r.source_connection_id,
      authCoverage: r.auth_coverage,
      lifecycleCoverage: r.lifecycle_coverage,
      entitlementCoverage: r.entitlement_coverage,
      verificationCoverage: r.verification_coverage,
      notes: r.notes
    }));
  }
}
