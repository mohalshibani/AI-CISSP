export interface AuditLogEntry {
  id: string;
  tenantId?: string;
  projectId?: string;
  actorId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  revisionDigest?: string;
  outcome: 'success' | 'denied' | 'failure';
  details?: Record<string, unknown>;
  correlationId: string;
  timestamp: string;
}

export interface OutboxEvent {
  id: string;
  tenantId?: string;
  eventType: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'published' | 'failed';
  retryCount: number;
  createdAt: string;
}
