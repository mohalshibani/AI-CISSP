-- ==============================================================================
-- 005_intake_schema.sql
-- Isolated public inquiry storage and notification outbox (ARCH-01)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS inquiries (
    id UUID PRIMARY KEY,
    reference VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    organization VARCHAR(150) NOT NULL,
    topic VARCHAR(50) NOT NULL,
    role VARCHAR(100),
    message TEXT,
    marketing_consent BOOLEAN NOT NULL DEFAULT false,
    ip_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS intake_outbox (
    id UUID PRIMARY KEY,
    inquiry_id UUID NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL DEFAULT 'new_inquiry',
    payload JSONB NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    retry_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON inquiries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_intake_outbox_pending ON intake_outbox(status, created_at) WHERE status = 'pending';
