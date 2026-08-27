import { api } from './axiosInstance'
import type {
  FinancialPlan,
  FinancialPlanHistory,
  FinancialPlanProgress,
  Allocation,
  CreatePlanRequest,
  UpdatePlanRequest,
  AllocateRequest,
} from '@/types/financialPlan'

export const financialPlanApi = {
  list: (profileId: string) =>
    api.get<FinancialPlan[]>(`/financial-profiles/${profileId}/financial-plans`).then((r) => r.data),

  get: (profileId: string, planId: string) =>
    api.get<FinancialPlan>(`/financial-profiles/${profileId}/financial-plans/${planId}`).then((r) => r.data),

  create: (profileId: string, data: CreatePlanRequest) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/financial-plans`, data).then((r) => r.data),

  update: (profileId: string, planId: string, data: UpdatePlanRequest) =>
    api.put<FinancialPlan>(`/financial-profiles/${profileId}/financial-plans/${planId}`, data).then((r) => r.data),

  activate: (profileId: string, planId: string) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/financial-plans/${planId}/activate`).then((r) => r.data),

  complete: (profileId: string, planId: string) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/financial-plans/${planId}/complete`).then((r) => r.data),

  cancel: (profileId: string, planId: string, reason?: string) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/financial-plans/${planId}/cancel`, { reason }).then((r) => r.data),

  archive: (profileId: string, planId: string) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/financial-plans/${planId}/archive`).then((r) => r.data),

  progress: (profileId: string, planId: string) =>
    api.get<FinancialPlanProgress>(`/financial-profiles/${profileId}/financial-plans/${planId}/progress`).then((r) => r.data),

  history: (profileId: string, planId: string) =>
    api.get<FinancialPlanHistory[]>(`/financial-profiles/${profileId}/financial-plans/${planId}/history`).then((r) => r.data),

  allocate: (profileId: string, planId: string, data: AllocateRequest) =>
    api.post<Allocation>(`/financial-profiles/${profileId}/financial-plans/${planId}/allocations`, data).then((r) => r.data),

  reverseAllocation: (profileId: string, allocationId: string, notes?: string) =>
    api
      .post<Allocation>(`/financial-profiles/${profileId}/financial-plans/allocations/${allocationId}/reverse`, { notes })
      .then((r) => r.data),
}
