-- ==============================================================================
-- 002_findings_and_plans.sql
-- Findings, versioned migration plans, immutable decisions, and deliverable reviews
-- ==============================================================================

CREATE TABLE IF NOT EXISTS findings (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    severity VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'open',
    category VARCHAR(50) NOT NULL,
    affected_resource_ids JSONB NOT NULL DEFAULT '[]',
    recommendation TEXT NOT NULL,
    remediated_by_id UUID REFERENCES user_principals(id) ON DELETE SET NULL,
    remediated_at TIMESTAMPTZ,
    verified_by_id UUID REFERENCES user_principals(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    evidence_artifact_ids JSONB NOT NULL DEFAULT '[]',
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT uq_finding_composite UNIQUE (tenant_id, project_id, id),
    CONSTRAINT fk_finding_project FOREIGN KEY (tenant_id, project_id)
        REFERENCES projects(tenant_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS finding_transitions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    finding_id UUID NOT NULL,
    from_status VARCHAR(50) NOT NULL,
    to_status VARCHAR(50) NOT NULL,
    actor_id UUID NOT NULL REFERENCES user_principals(id) ON DELETE RESTRICT,
    notes TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_transition_finding FOREIGN KEY (tenant_id, project_id, finding_id)
        REFERENCES findings(tenant_id, project_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS migration_plans (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    current_revision_id UUID,
    approved_revision_id UUID,
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT uq_plan_composite UNIQUE (tenant_id, project_id, id),
    CONSTRAINT fk_plan_project FOREIGN KEY (tenant_id, project_id)
        REFERENCES projects(tenant_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS plan_revisions (
    id UUID PRIMARY KEY,
    plan_id UUID NOT NULL REFERENCES migration_plans(id) ON DELETE RESTRICT,
    revision_number INT NOT NULL,
    revision_digest VARCHAR(64) NOT NULL, -- SHA-256 hash of immutable contents
    author_id UUID NOT NULL REFERENCES user_principals(id) ON DELETE RESTRICT,
    summary TEXT NOT NULL,
    waves JSONB NOT NULL,
    baseline_run_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_plan_revision UNIQUE (plan_id, revision_number)
);

CREATE TABLE IF NOT EXISTS decisions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    kind VARCHAR(50) NOT NULL,
    target_id UUID NOT NULL,
    target_revision_digest VARCHAR(64) NOT NULL,
    outcome VARCHAR(30) NOT NULL,
    decided_by_id UUID NOT NULL REFERENCES user_principals(id) ON DELETE RESTRICT,
    rationale TEXT NOT NULL,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_decision_project FOREIGN KEY (tenant_id, project_id)
        REFERENCES projects(tenant_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS deliverables (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    current_revision_id UUID,
    accepted_revision_id UUID,
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT uq_deliverable_composite UNIQUE (tenant_id, project_id, id),
    CONSTRAINT fk_deliverable_project FOREIGN KEY (tenant_id, project_id)
        REFERENCES projects(tenant_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS deliverable_revisions (
    id UUID PRIMARY KEY,
    deliverable_id UUID NOT NULL REFERENCES deliverables(id) ON DELETE RESTRICT,
    revision_number INT NOT NULL,
    revision_digest VARCHAR(64) NOT NULL, -- SHA-256 of frozen included record IDs & digests
    included_finding_ids JSONB NOT NULL DEFAULT '[]',
    included_plan_revision_id UUID,
    included_evidence_ids JSONB NOT NULL DEFAULT '[]',
    summary TEXT NOT NULL,
    submitted_by_id UUID NOT NULL REFERENCES user_principals(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_deliverable_revision UNIQUE (deliverable_id, revision_number)
);

CREATE INDEX IF NOT EXISTS idx_findings_tenant_status ON findings(tenant_id, project_id, status);
CREATE INDEX IF NOT EXISTS idx_decisions_tenant ON decisions(tenant_id, project_id, created_at DESC);
