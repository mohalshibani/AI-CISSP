import type { ConnectorManifest } from '../types.js';

export const EntraConnectorManifest: ConnectorManifest = {
  id: 'entra-graph',
  displayName: 'Microsoft Entra ID (Microsoft Graph)',
  version: '1.0.0',
  readPermissions: [
    'User.Read.All',
    'Group.Read.All',
    'Application.Read.All'
  ],
  supportedObjectKinds: [
    'account',
    'group',
    'service_principal',
    'app_role',
    'application'
  ],
  unsupportedCoverage: [
    'Transitive nested group expansion in Graph v1.0 direct members endpoint',
    'Hidden group memberships (requires Directory.Read.All or privileged scopes not granted in MVP)',
    'Real-time conditional access evaluation (requires offline policy simulation)'
  ],
  notes: 'Strictly read-only adapter utilizing Microsoft Graph v1.0. Follows @odata.nextLink pagination and respects Retry-After headers.'
};
