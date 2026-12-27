# Operational Recovery Runbook

## 1. Objectives and Scope
- **Recovery Point Objective (RPO)**: <= 1 hour (maximum tolerable data loss for workspace records and evidence).
- **Recovery Time Objective (RTO)**: <= 4 hours (maximum allowable downtime to restore workspace availability).
- **Scope**: Covers customer workspace databases (PostgreSQL), private object storage (evidence and deliverables), configuration secrets, and the deletion ledger replay.
- **Boundary**: Operational workspace recovery is strictly independent of customer emergency IAM access; customer identity systems maintain their own disaster recovery.

---

## 2. Backup Architecture
1. **Database Snapshots**:
   - Automated hourly PostgreSQL physical/WAL backups to encrypted, off-site storage.
   - Pre-backup point-in-time validation checking foreign key integrity and outbox backlog.
2. **Object Storage Replication**:
   - Versioned object store buckets for evidence artifacts (`evidence/`) and deliverable export packages (`exports/`).
   - Immutable write locks / object retention policies preventing deletion during active retention windows.
3. **Deletion Ledger (`deletion_ledger` table)**:
   - Records every tombstoned tenant, project, finding, or evidence record with UTC deletion timestamp and cryptographic digest.
   - Stored in a separate write-only append ledger.

---

## 3. Disaster Recovery Drill Procedure (OPS-01)

### Phase 1: Environment Isolation
- Provision an isolated recovery cell (e.g. `recovery-cell-01`) completely severed from customer networks and external connectors.
- Set environment variables to drill mode:
  ```env
  ENVIRONMENT=drill
  ALLOW_EXTERNAL_EGRESS=false
  ALLOW_CUSTOMER_WRITES=false
  ENABLE_READ_ONLY_CONNECTORS=false
  ```

### Phase 2: Database Restoration
1. Identify target point-in-time recovery timestamp ($T_{target}$).
2. Restore base PostgreSQL backup into isolated PostgreSQL instance.
3. Apply Write-Ahead Logs (WAL) up to $T_{target}$.
4. Verify relational integrity and composite foreign keys:
   ```sql
   -- Verify tenant and project foreign key consistency
   SELECT count(*) FROM projects p LEFT JOIN tenants t ON p.tenant_id = t.id WHERE t.id IS NULL;
   SELECT count(*) FROM findings f LEFT JOIN projects p ON f.tenant_id = p.tenant_id AND f.project_id = p.id WHERE p.id IS NULL;
   ```

### Phase 3: Object Storage Restoration
1. Restore object bucket snapshots matching $T_{target}$.
2. Verify SHA-256 digests of all evidence artifacts against the database catalog:
   ```sql
   SELECT id, file_name, sha256_digest FROM evidence_artifacts WHERE scan_status != 'rejected';
   ```

### Phase 4: Deletion Ledger Replay
- Replay all deletions recorded between $T_{target}$ and current time to prevent accidental resurrection of deleted personal data:
  ```sql
  -- Apply deletion tombstone replay
  UPDATE findings f
  SET deleted_at = dl.deleted_at
  FROM deletion_ledger dl
  WHERE f.tenant_id = dl.tenant_id AND f.id = dl.record_id AND dl.record_type = 'finding';
  ```

### Phase 5: Verification & Readiness Validation
- Execute verification checklist:
  - Run database migration test to confirm schema version matches release.
  - Run RLS isolation challenge: ensure `app_runtime` cannot read across tenant contexts.
  - Run deliverable digest validation: confirm frozen deliverable manifests match artifact digests.
- Record drill duration, RPO delta, RTO duration, and any anomalies in drill audit log.
