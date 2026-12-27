export type TenantState = 'active' | 'suspended' | 'decommissioned';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  region: string;
  state: TenantState;
  isSyntheticDemo: boolean;
  createdAt: string;
  updatedAt: string;
}
