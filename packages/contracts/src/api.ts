import { z } from 'zod';

export const PaginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20)
});

export const StartRunSchema = z.object({
  mode: z.enum(['full', 'delta']).default('full'),
  collections: z.array(z.enum([
    'accounts',
    'groups',
    'memberships',
    'service_principals',
    'app_roles',
    'app_assignments'
  ])).min(1)
});

export const CreateFindingSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(5000),
  severity: z.enum(['Critical', 'High', 'Medium', 'Low', 'Informational']),
  category: z.enum(['authentication', 'lifecycle', 'privileged_access', 'hygiene', 'governance']),
  affectedResourceIds: z.array(z.string()).default([]),
  recommendation: z.string().min(10).max(5000),
  evidenceArtifactIds: z.array(z.string()).default([])
});

export const TransitionFindingSchema = z.object({
  targetStatus: z.enum(['implementation_reported', 'verification_pending', 'verified_closed', 'accepted_exception']),
  notes: z.string().min(5).max(2000),
  evidenceArtifactIds: z.array(z.string()).optional()
});

export const MigrationWaveSchema = z.object({
  waveNumber: z.number().int().min(1),
  name: z.string().min(2).max(100),
  targetApplications: z.array(z.string()),
  dependencyWaveNumbers: z.array(z.number().int()),
  cutoverWindow: z.string(),
  rollbackPlan: z.string(),
  positiveTestDefinitions: z.array(z.string()),
  negativeTestDefinitions: z.array(z.string())
});

export const SubmitPlanRevisionSchema = z.object({
  summary: z.string().min(5).max(1000),
  waves: z.array(MigrationWaveSchema).min(1),
  baselineRunId: z.string().uuid()
});

export const PlanDecisionSchema = z.object({
  revisionId: z.string().uuid(),
  revisionDigest: z.string().length(64),
  decision: z.enum(['approved', 'rejected']),
  rationale: z.string().min(5).max(2000)
});

export const DeliverableDecisionSchema = z.object({
  revisionId: z.string().uuid(),
  revisionDigest: z.string().length(64),
  decision: z.enum(['approved', 'rejected']),
  rationale: z.string().min(5).max(2000)
});

export const InviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['TenantAdmin', 'ProjectLead', 'Consultant', 'CustomerApprover', 'Verifier', 'Auditor']),
  projectId: z.string().uuid().optional(),
  idpIssuer: z.string().url()
});

export const AcceptInviteSchema = z.object({
  inviteToken: z.string().min(16)
});
