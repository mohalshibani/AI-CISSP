export type WorkspaceRole =
  | 'TenantAdmin'
  | 'ProjectLead'
  | 'Consultant'
  | 'CustomerApprover'
  | 'Verifier'
  | 'Auditor'
  | 'Collector';

export type ActionIdentifier =
  | 'inventory.read'
  | 'evidence.upload'
  | 'plan.draft'
  | 'plan.submit'
  | 'plan.approve'
  | 'finding.create'
  | 'finding.remediate'
  | 'finding.verify'
  | 'deliverable.submit'
  | 'deliverable.accept'
  | 'export.create'
  | 'export.download'
  | 'member.manage'
  | 'source.manage'
  | 'collection.run';

export interface UserPrincipal {
  id: string;
  issuer: string;
  subject: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface TenantMembership {
  id: string;
  tenantId: string;
  principalId: string;
  role: WorkspaceRole;
  isActive: boolean;
  expiresAt?: string;
  createdAt: string;
}

export interface ProjectMembership {
  id: string;
  tenantId: string;
  projectId: string;
  principalId: string;
  projectRole: WorkspaceRole;
  createdAt: string;
}

export interface Invitation {
  id: string;
  tenantId: string;
  projectId?: string;
  tokenHash: string;
  targetEmail: string;
  targetRole: WorkspaceRole;
  approvedIdpIssuer: string;
  expiresAt: string;
  acceptedAt?: string;
  acceptedByPrincipalId?: string;
  createdAt: string;
}
