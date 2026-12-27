export type FindingSeverity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';

export type FindingStatus =
  | 'open'
  | 'implementation_reported'
  | 'verification_pending'
  | 'verified_closed'
  | 'accepted_exception';

export interface Finding {
  id: string;
  tenantId: string;
  projectId: string;
  title: string;
  description: string;
  severity: FindingSeverity;
  status: FindingStatus;
  category: 'authentication' | 'lifecycle' | 'privileged_access' | 'hygiene' | 'governance';
  affectedResourceIds: string[];
  recommendation: string;
  remediatedById?: string;
  remediatedAt?: string;
  verifiedById?: string;
  verifiedAt?: string;
  evidenceArtifactIds: string[];
  version: number;
  createdAt: string;
  updatedAt: string;
}
