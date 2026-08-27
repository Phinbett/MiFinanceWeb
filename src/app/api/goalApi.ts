import { api } from './axiosInstance'
import type { FinancialPlan, FinancialPlanProgress, Allocation } from '@/types/financialPlan'
import type { CreateGoalRequest, GoalAllocateRequest, GoalWithdrawRequest } from '@/types/goal'

export const goalApi = {
  create: (profileId: string, data: CreateGoalRequest) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/goals`, data).then((r) => r.data),

  allocate: (profileId: string, goalId: string, data: GoalAllocateRequest) =>
    api.post<Allocation>(`/financial-profiles/${profileId}/goals/${goalId}/allocate`, data).then((r) => r.data),

  withdraw: (profileId: string, goalId: string, data: GoalWithdrawRequest) =>
    api.post<Allocation>(`/financial-profiles/${profileId}/goals/${goalId}/withdraw`, data).then((r) => r.data),

  complete: (profileId: string, goalId: string) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/goals/${goalId}/complete`).then((r) => r.data),

  archive: (profileId: string, goalId: string) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/goals/${goalId}/archive`).then((r) => r.data),

  progress: (profileId: string, goalId: string) =>
    api.get<FinancialPlanProgress>(`/financial-profiles/${profileId}/goals/${goalId}/progress`).then((r) => r.data),
}
