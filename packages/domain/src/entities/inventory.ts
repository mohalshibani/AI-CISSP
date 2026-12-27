export type ObjectKind = 'account' | 'group' | 'service_principal' | 'app_role' | 'application';
export type EdgeKind = 'member_of' | 'assigned_role' | 'owns';

export interface SourceObject {
  id: string;
  tenantId: string;
  projectId: string;
  sourceId: string;
  kind: ObjectKind;
  externalId: string;
  displayName: string;
  attributes: Record<string, unknown>;
  collectedAt: string;
  providerUpdatedAt?: string;
  isDeleted: boolean;
  version: number;
}

export interface SourceEdge {
  id: string;
  tenantId: string;
  projectId: string;
  sourceId: string;
  kind: EdgeKind;
  fromObjectId: string;
  toObjectId: string;
  properties: Record<string, unknown>;
  collectedAt: string;
}

export interface ApplicationCatalogItem {
  id: string;
  tenantId: string;
  projectId: string;
  name: string;
  owner?: string;
  protocol: 'SAML' | 'OIDC' | 'WS-Fed' | 'OAuth2' | 'LDAP' | 'Kerberos' | 'Custom';
  businessCriticality: 'Tier 1' | 'Tier 2' | 'Tier 3';
  sourceConnectionId: string;
  authCoverage: boolean;
  lifecycleCoverage: boolean;
  entitlementCoverage: boolean;
  verificationCoverage: boolean;
  notes?: string;
}
