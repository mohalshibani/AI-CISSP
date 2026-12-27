export type ProviderKind = 'entra' | 'okta' | 'aws_identity_center' | 'csv_import';

export type ConnectionStatus =
  | 'not_configured'
  | 'awaiting_authorization'
  | 'connected'
  | 'degraded'
  | 'reconnect_required'
  | 'disconnected';

export interface SourceConnection {
  id: string;
  tenantId: string;
  projectId: string;
  provider: ProviderKind;
  displayName: string;
  nativeTenantId: string;
  status: ConnectionStatus;
  secretReference: string; // ID or key reference into secret store; NEVER cleartext secrets
  configurationVersion: number;
  lastValidatedAt?: string;
  createdAt: string;
  updatedAt: string;
}
