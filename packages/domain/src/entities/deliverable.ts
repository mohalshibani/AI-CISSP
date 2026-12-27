export type DeliverableStatus = 'draft' | 'submitted' | 'accepted' | 'rejected' | 'superseded';

export interface DeliverableRevision {
  id: string;
  deliverableId: string;
  revisionNumber: number;
  revisionDigest: string; // SHA-256 of included record versions
  includedFindingIds: string[];
  includedPlanRevisionId: string;
  includedEvidenceIds: string[];
  summary: string;
  submittedByPrincipalId: string;
  createdAt: string;
}

export interface Deliverable {
  id: string;
  tenantId: string;
  projectId: string;
  title: string;
  description: string;
  status: DeliverableStatus;
  currentRevisionId?: string;
  acceptedRevisionId?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}
