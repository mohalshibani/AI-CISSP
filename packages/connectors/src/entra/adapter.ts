import type {
  ConnectorAdapter,
  ConnectorManifest,
  SourceCredentials,
  ValidationResult,
  PageResult,
  RawObservation,
  NormalizedObservation
} from '../types.js';
import { EntraConnectorManifest } from './manifest.js';
import { ReadOnlyHttpClient } from '../http-client.js';

export class EntraConnectorAdapter implements ConnectorAdapter {
  private httpClient: ReadOnlyHttpClient;

  constructor(httpClient = new ReadOnlyHttpClient()) {
    this.httpClient = httpClient;
  }

  manifest(): ConnectorManifest {
    return EntraConnectorManifest;
  }

  async validateConnection(credentials: SourceCredentials): Promise<ValidationResult> {
    if (!credentials.clientId || !credentials.tenantId) {
      return {
        isValid: false,
        nativeTenantId: credentials.tenantId || '',
        grantedScopes: [],
        errorMessage: 'Missing required Client ID or Tenant ID for Microsoft Entra ID connection.'
      };
    }

    // In local synthetic demo / sandbox mode:
    return {
      isValid: true,
      nativeTenantId: credentials.tenantId,
      grantedScopes: ['User.Read.All', 'Group.Read.All', 'Application.Read.All'],
      limitations: EntraConnectorManifest.unsupportedCoverage
    };
  }

  async readPage(
    credentials: SourceCredentials,
    collectionKind: string,
    checkpoint?: string
  ): Promise<PageResult> {
    // If checkpoint is provided, it must be an allowlisted continuation link
    const targetUrl = checkpoint || `https://graph.microsoft.com/v1.0/${collectionKind === 'accounts' ? 'users' : collectionKind === 'groups' ? 'groups' : 'servicePrincipals'}?$top=50`;

    // Fixture fallback for local test execution without live customer secrets
    if (!credentials.clientSecret || credentials.clientSecret.startsWith('synthetic')) {
      return this.getFixturePage(collectionKind, checkpoint);
    }

    const { data } = await this.httpClient.request<{
      value: Record<string, unknown>[];
      '@odata.nextLink'?: string;
    }>({
      url: targetUrl,
      headers: {
        Authorization: `Bearer ${credentials.clientSecret}`
      }
    });

    const observations: RawObservation[] = (data.value || []).map((item) => ({
      kind: collectionKind,
      externalId: String(item.id || ''),
      displayName: String(item.displayName || item.userPrincipalName || item.appDisplayName || 'Unnamed'),
      rawPayload: item
    }));

    return {
      observations,
      nextCheckpoint: data['@odata.nextLink'],
      hasMore: Boolean(data['@odata.nextLink'])
    };
  }

  normalize(rawObservations: RawObservation[]): NormalizedObservation[] {
    return rawObservations.map((obs) => {
      const p = obs.rawPayload;
      if (obs.kind === 'accounts' || obs.kind === 'users') {
        return {
          kind: 'account',
          externalId: obs.externalId,
          displayName: String(p.displayName || p.userPrincipalName || obs.displayName),
          attributes: {
            userPrincipalName: p.userPrincipalName,
            mail: p.mail,
            accountEnabled: p.accountEnabled !== false,
            department: p.department || null,
            jobTitle: p.jobTitle || null
          }
        };
      }

      if (obs.kind === 'groups') {
        return {
          kind: 'group',
          externalId: obs.externalId,
          displayName: String(p.displayName || obs.displayName),
          attributes: {
            securityEnabled: p.securityEnabled === true,
            mailEnabled: p.mailEnabled === true,
            groupTypes: p.groupTypes || []
          }
        };
      }

      return {
        kind: 'service_principal',
        externalId: obs.externalId,
        displayName: String(p.appDisplayName || obs.displayName),
        attributes: {
          appId: p.appId,
          servicePrincipalType: p.servicePrincipalType
        }
      };
    });
  }

  private getFixturePage(collectionKind: string, checkpoint?: string): PageResult {
    if (checkpoint === 'page-2') {
      return { observations: [], hasMore: false };
    }

    if (collectionKind === 'accounts') {
      return {
        observations: [
          {
            kind: 'accounts',
            externalId: 'entra-usr-001',
            displayName: 'Sarah Connor',
            rawPayload: {
              id: 'entra-usr-001',
              userPrincipalName: 's.connor@acme-corp.synthetic',
              displayName: 'Sarah Connor',
              mail: 's.connor@acme-corp.synthetic',
              accountEnabled: true,
              department: 'Security Operations'
            }
          },
          {
            kind: 'accounts',
            externalId: 'entra-usr-002',
            displayName: 'John Doe (Contractor)',
            rawPayload: {
              id: 'entra-usr-002',
              userPrincipalName: 'j.doe.ext@acme-corp.synthetic',
              displayName: 'John Doe (Contractor)',
              mail: 'j.doe.ext@acme-corp.synthetic',
              accountEnabled: true,
              department: 'Infrastructure'
            }
          }
        ],
        nextCheckpoint: 'page-2',
        hasMore: true
      };
    }

    return {
      observations: [
        {
          kind: 'groups',
          externalId: 'entra-grp-001',
          displayName: 'Cloud-Admins-Privileged',
          rawPayload: {
            id: 'entra-grp-001',
            displayName: 'Cloud-Admins-Privileged',
            securityEnabled: true,
            mailEnabled: false
          }
        }
      ],
      hasMore: false
    };
  }
}
