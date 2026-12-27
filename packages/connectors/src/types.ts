import type { ObjectKind } from '@identity/domain';

export interface ConnectorManifest {
  id: string;
  displayName: string;
  version: string;
  readPermissions: string[];
  supportedObjectKinds: ObjectKind[];
  unsupportedCoverage: string[];
  notes: string;
}

export interface SourceCredentials {
  clientId: string;
  clientSecret?: string;
  tenantId: string;
  extra?: Record<string, string>;
}

export interface ValidationResult {
  isValid: boolean;
  nativeTenantId: string;
  grantedScopes: string[];
  errorMessage?: string;
  limitations?: string[];
}

export interface RawObservation {
  kind: string;
  externalId: string;
  displayName: string;
  rawPayload: Record<string, unknown>;
}

export interface NormalizedObservation {
  kind: ObjectKind;
  externalId: string;
  displayName: string;
  attributes: Record<string, unknown>;
}

export interface PageResult {
  observations: RawObservation[];
  nextCheckpoint?: string;
  hasMore: boolean;
  requestId?: string;
}

export interface ConnectorAdapter {
  manifest(): ConnectorManifest;
  validateConnection(credentials: SourceCredentials): Promise<ValidationResult>;
  readPage(credentials: SourceCredentials, collectionKind: string, checkpoint?: string): Promise<PageResult>;
  normalize(rawObservations: RawObservation[]): NormalizedObservation[];
  readDelta?(credentials: SourceCredentials, collectionKind: string, checkpoint: string): Promise<PageResult>;
}
