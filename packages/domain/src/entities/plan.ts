export type PlanStatus =
  | 'draft'
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'withdrawn'
  | 'expired';

export interface MigrationWave {
  waveNumber: number;
  name: string;
  targetApplications: string[];
  dependencyWaveNumbers: number[];
  cutoverWindow: string;
  rollbackPlan: string;
  positiveTestDefinitions: string[];
  negativeTestDefinitions: string[];
}

export interface PlanRevision {
  id: string;
  planId: string;
  revisionNumber: number;
  revisionDigest: string; // SHA-256 of frozen content
  authorId: string;
  summary: string;
  waves: MigrationWave[];
  baselineRunId: string;
  createdAt: string;
}

export interface MigrationPlan {
  id: string;
  tenantId: string;
  projectId: string;
  title: string;
  description: string;
  status: PlanStatus;
  currentRevisionId?: string;
  approvedRevisionId?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}
