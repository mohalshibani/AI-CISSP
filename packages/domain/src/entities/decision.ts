export type DecisionKind = 'plan_approval' | 'deliverable_acceptance' | 'risk_exception';
export type DecisionOutcome = 'approved' | 'rejected';

export interface Decision {
  id: string;
  tenantId: string;
  projectId: string;
  kind: DecisionKind;
  targetId: string; // Plan ID or Deliverable ID or Finding ID
  targetRevisionDigest: string; // Cryptographic hash of content at decision time
  outcome: DecisionOutcome;
  decidedByPrincipalId: string;
  rationale: string;
  expiresAt?: string;
  createdAt: string;
}
