export type ProjectStatus = 'scoping' | 'discovery' | 'assessment' | 'planning' | 'execution' | 'verification' | 'completed';

export interface Project {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  description: string;
  status: ProjectStatus;
  scopeSummary: string;
  targetCompletionDate?: string;
  createdAt: string;
  updatedAt: string;
}
