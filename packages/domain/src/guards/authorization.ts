import { ActionIdentifier, WorkspaceRole } from '../entities/user.js';
import { PlanRevision } from '../entities/plan.js';
import { Finding } from '../entities/finding.js';

export const ROLE_PERMISSIONS: Record<WorkspaceRole, ActionIdentifier[]> = {
  TenantAdmin: [
    'member.manage',
    'source.manage',
    'inventory.read'
  ],
  ProjectLead: [
    'inventory.read',
    'evidence.upload',
    'plan.draft',
    'plan.submit',
    'finding.create',
    'finding.remediate',
    'deliverable.submit',
    'collection.run'
  ],
  Consultant: [
    'inventory.read',
    'evidence.upload',
    'plan.draft',
    'finding.create',
    'finding.remediate'
  ],
  CustomerApprover: [
    'inventory.read',
    'plan.approve',
    'deliverable.accept',
    'export.create',
    'export.download'
  ],
  Verifier: [
    'inventory.read',
    'finding.verify'
  ],
  Auditor: [
    'inventory.read',
    'export.download'
  ],
  Collector: [
    'collection.run'
  ]
};

export function hasActionPermission(role: WorkspaceRole, action: ActionIdentifier): boolean {
  const allowed = ROLE_PERMISSIONS[role];
  return allowed ? allowed.includes(action) : false;
}

/**
 * WORKFLOW-01: Plan creators cannot approve their own plans.
 */
export function canApprovePlanRevision(actorPrincipalId: string, revision: PlanRevision): { allowed: boolean; reason?: string } {
  if (actorPrincipalId === revision.authorId) {
    return {
      allowed: false,
      reason: 'Segregation of duties violation: Plan creator cannot approve their own submitted revision.'
    };
  }
  return { allowed: true };
}

/**
 * WORKFLOW-02: Remediators cannot verify their own finding closure.
 */
export function canVerifyFindingRemediation(actorPrincipalId: string, finding: Finding): { allowed: boolean; reason?: string } {
  if (finding.remediatedById && actorPrincipalId === finding.remediatedById) {
    return {
      allowed: false,
      reason: 'Segregation of duties violation: Recorded implementer cannot verify their own reported remediation.'
    };
  }
  return { allowed: true };
}
