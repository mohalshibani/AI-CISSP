-- ==============================================================================
-- 003_evidence_audit_outbox.sql
-- Evidence storage tracking, immutable audit log, outbox, and deletion ledger
-- ==============================================================================

CREATE TABLE IF NOT EXISTS evidence_artifacts (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    storage_key VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL,
    sha256_digest VARCHAR(64) NOT NULL,
    scan_status VARCHAR(50) NOT NULL DEFAULT 'quarantined',
    scan_result_notes TEXT,
    uploaded_by_id UUID NOT NULL REFERENCES user_principals(id) ON DELETE RESTRICT,
    retention_expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT uq_evidence_composite UNIQUE (tenant_id, project_id, id),
    CONSTRAINT fk_evidence_project FOREIGN KEY (tenant_id, project_id)
        REFERENCES projects(tenant_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS audit_log (
    id UUID PRIMARY KEY,
    tenant_id UUID,
    project_id UUID,
    actor_id UUID NOT NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID NOT NULL,
    revision_digest VARCHAR(64),
    outcome VARCHAR(30) NOT NULL,
    details JSONB NOT NULL DEFAULT '{}',
    correlation_id VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS outbox_events (
    id UUID PRIMARY KEY,
    tenant_id UUID,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    retry_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS deletion_ledger (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    project_id UUID,
    record_type VARCHAR(100) NOT NULL,
    record_id UUID NOT NULL,
    sha256_digest VARCHAR(64) NOT NULL,
    deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_tenant ON audit_log(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox_events(status, created_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_evidence_tenant_status ON evidence_artifacts(tenant_id, project_id, scan_status);
