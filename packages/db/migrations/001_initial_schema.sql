-- ==============================================================================
-- 001_initial_schema.sql
-- Core multi-tenant customer delivery workspace schema
-- ==============================================================================

CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    region VARCHAR(50) NOT NULL DEFAULT 'eu-central-1',
    state VARCHAR(30) NOT NULL DEFAULT 'active',
    is_synthetic_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_principals (
    id UUID PRIMARY KEY,
    issuer VARCHAR(255) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    display_name VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_principal_issuer_subject UNIQUE (issuer, subject)
);

CREATE TABLE IF NOT EXISTS tenant_memberships (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    principal_id UUID NOT NULL REFERENCES user_principals(id) ON DELETE RESTRICT,
    role VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tenant_principal UNIQUE (tenant_id, principal_id)
);

CREATE TABLE IF NOT EXISTS projects (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status VARCHAR(50) NOT NULL DEFAULT 'scoping',
    scope_summary TEXT NOT NULL DEFAULT '',
    target_completion_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT uq_project_tenant_id UNIQUE (tenant_id, id),
    CONSTRAINT uq_project_slug UNIQUE (tenant_id, slug)
);

CREATE TABLE IF NOT EXISTS project_memberships (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    principal_id UUID NOT NULL REFERENCES user_principals(id) ON DELETE RESTRICT,
    project_role VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_project_membership_project FOREIGN KEY (tenant_id, project_id) 
        REFERENCES projects(tenant_id, id) ON DELETE RESTRICT,
    CONSTRAINT uq_project_membership UNIQUE (tenant_id, project_id, principal_id)
);

CREATE TABLE IF NOT EXISTS source_connections (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    provider VARCHAR(50) NOT NULL,
    display_name VARCHAR(150) NOT NULL,
    native_tenant_id VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'not_configured',
    secret_reference VARCHAR(255) NOT NULL,
    configuration_version INT NOT NULL DEFAULT 1,
    last_validated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT uq_source_connection_composite UNIQUE (tenant_id, project_id, id),
    CONSTRAINT fk_source_connection_project FOREIGN KEY (tenant_id, project_id) 
        REFERENCES projects(tenant_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS discovery_runs (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    source_id UUID NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'queued',
    requested_collections JSONB NOT NULL DEFAULT '[]',
    completed_collections JSONB NOT NULL DEFAULT '[]',
    item_count INT NOT NULL DEFAULT 0,
    error_message TEXT,
    observation_window_start TIMESTAMPTZ NOT NULL,
    observation_window_end TIMESTAMPTZ,
    connector_version VARCHAR(50) NOT NULL DEFAULT '1.0.0',
    checkpoint_state TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT uq_discovery_run_composite UNIQUE (tenant_id, project_id, id),
    CONSTRAINT fk_run_source FOREIGN KEY (tenant_id, project_id, source_id) 
        REFERENCES source_connections(tenant_id, project_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS source_objects (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    source_id UUID NOT NULL,
    kind VARCHAR(50) NOT NULL,
    external_id VARCHAR(255) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    attributes JSONB NOT NULL DEFAULT '{}',
    collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    provider_updated_at TIMESTAMPTZ,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    version INT NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    CONSTRAINT uq_source_object_external UNIQUE (tenant_id, source_id, kind, external_id),
    CONSTRAINT fk_source_object_source FOREIGN KEY (tenant_id, project_id, source_id)
        REFERENCES source_connections(tenant_id, project_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS source_edges (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    source_id UUID NOT NULL,
    kind VARCHAR(50) NOT NULL,
    from_object_id UUID NOT NULL REFERENCES source_objects(id) ON DELETE CASCADE,
    to_object_id UUID NOT NULL REFERENCES source_objects(id) ON DELETE CASCADE,
    properties JSONB NOT NULL DEFAULT '{}',
    collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT fk_source_edge_source FOREIGN KEY (tenant_id, project_id, source_id)
        REFERENCES source_connections(tenant_id, project_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS application_catalog (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    project_id UUID NOT NULL,
    name VARCHAR(150) NOT NULL,
    owner VARCHAR(150),
    protocol VARCHAR(50) NOT NULL DEFAULT 'SAML',
    business_criticality VARCHAR(50) NOT NULL DEFAULT 'Tier 2',
    source_connection_id UUID NOT NULL,
    auth_coverage BOOLEAN NOT NULL DEFAULT false,
    lifecycle_coverage BOOLEAN NOT NULL DEFAULT false,
    entitlement_coverage BOOLEAN NOT NULL DEFAULT false,
    verification_coverage BOOLEAN NOT NULL DEFAULT false,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT fk_app_catalog_project FOREIGN KEY (tenant_id, project_id)
        REFERENCES projects(tenant_id, id) ON DELETE RESTRICT
);

-- Tenant-prefixed performance indices
CREATE INDEX IF NOT EXISTS idx_projects_tenant ON projects(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_source_objects_tenant_kind ON source_objects(tenant_id, project_id, kind, collected_at DESC);
CREATE INDEX IF NOT EXISTS idx_source_edges_tenant ON source_edges(tenant_id, project_id, from_object_id);
