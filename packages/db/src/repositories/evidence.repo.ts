import type { PoolClient } from 'pg';
import type { EvidenceArtifact, ScanStatus } from '@identity/domain';

export class EvidenceRepository {
  constructor(private client: PoolClient) {}

  async createEvidence(artifact: EvidenceArtifact): Promise<EvidenceArtifact> {
    await this.client.query(
      `INSERT INTO evidence_artifacts
       (id, tenant_id, project_id, file_name, storage_key, mime_type, size_bytes, sha256_digest, scan_status, uploaded_by_id, retention_expires_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        artifact.id,
        artifact.tenantId,
        artifact.projectId,
        artifact.fileName,
        artifact.storageKey,
        artifact.mimeType,
        artifact.sizeBytes,
        artifact.sha256Digest,
        artifact.scanStatus,
        artifact.uploadedByPrincipalId,
        artifact.retentionExpiresAt,
        artifact.createdAt,
        artifact.updatedAt
      ]
    );
    return artifact;
  }

  async getEvidenceById(tenantId: string, projectId: string, id: string): Promise<EvidenceArtifact | null> {
    const res = await this.client.query(
      'SELECT * FROM evidence_artifacts WHERE tenant_id = $1 AND project_id = $2 AND id = $3',
      [tenantId, projectId, id]
    );
    if (res.rowCount === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      tenantId: r.tenant_id,
      projectId: r.project_id,
      fileName: r.file_name,
      storageKey: r.storage_key,
      mimeType: r.mime_type,
      sizeBytes: Number(r.size_bytes),
      sha256Digest: r.sha256_digest,
      scanStatus: r.scan_status as ScanStatus,
      scanResultNotes: r.scan_result_notes || undefined,
      uploadedByPrincipalId: r.uploaded_by_id,
      retentionExpiresAt: r.retention_expires_at.toISOString(),
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString()
    };
  }

  async listEvidence(tenantId: string, projectId: string): Promise<EvidenceArtifact[]> {
    const res = await this.client.query(
      'SELECT * FROM evidence_artifacts WHERE tenant_id = $1 AND project_id = $2 ORDER BY created_at DESC',
      [tenantId, projectId]
    );
    return res.rows.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      projectId: r.project_id,
      fileName: r.file_name,
      storageKey: r.storage_key,
      mimeType: r.mime_type,
      sizeBytes: Number(r.size_bytes),
      sha256Digest: r.sha256_digest,
      scanStatus: r.scan_status as ScanStatus,
      scanResultNotes: r.scan_result_notes || undefined,
      uploadedByPrincipalId: r.uploaded_by_id,
      retentionExpiresAt: r.retention_expires_at.toISOString(),
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString()
    }));
  }

  async updateScanStatus(id: string, scanStatus: ScanStatus, scanNotes?: string): Promise<void> {
    await this.client.query(
      `UPDATE evidence_artifacts
       SET scan_status = $1, scan_result_notes = $2, updated_at = NOW()
       WHERE id = $3`,
      [scanStatus, scanNotes || null, id]
    );
  }
}
