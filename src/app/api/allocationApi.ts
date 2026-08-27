import { api } from './axiosInstance'
import type { Allocation } from '@/types/financialPlan'

export interface AllocateFundsRequest {
  fromAccountId: string
  toAccountId: string
  amount: number
  date: string
  notes?: string
}

/**
 * SFS-ALLOC, plan-independent: moves money between any two accounts the profile owns. Used to
 * fund a Budget's account (a Budget is related to but distinct from a Financial Plan — SFS-001
 * §20 — so it never goes through `/financial-plans/{planId}/allocations`) and to cover a
 * transaction shortfall from the generic Transaction form.
 */
export const allocationApi = {
  allocate: (profileId: string, data: AllocateFundsRequest) =>
    api.post<Allocation>(`/financial-profiles/${profileId}/allocations`, data).then((r) => r.data),
}
