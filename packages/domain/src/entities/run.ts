export type CollectionKind = 'accounts' | 'groups' | 'memberships' | 'service_principals' | 'app_roles' | 'app_assignments';

export type RunStatus = 'queued' | 'running' | 'complete' | 'partial' | 'failed' | 'cancelled';

export interface DiscoveryRun {
  id: string;
  tenantId: string;
  projectId: string;
  sourceId: string;
  status: RunStatus;
  requestedCollections: CollectionKind[];
  completedCollections: CollectionKind[];
  itemCount: number;
  errorMessage?: string;
  observationWindowStart: string;
  observationWindowEnd?: string;
  connectorVersion: string;
  checkpointState?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}
