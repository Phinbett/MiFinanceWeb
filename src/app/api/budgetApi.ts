import { api } from './axiosInstance'
import type { Budget, BudgetStatus, CreateBudgetRequest } from '@/types/budget'

export const budgetApi = {
  list: (profileId: string) =>
    api.get<Budget[]>(`/financial-profiles/${profileId}/budgets`).then((r) => r.data),

  statuses: (profileId: string) =>
    api.get<BudgetStatus[]>(`/financial-profiles/${profileId}/budgets/status`).then((r) => r.data),

  create: (profileId: string, data: CreateBudgetRequest) =>
    api.post<Budget>(`/financial-profiles/${profileId}/budgets`, data).then((r) => r.data),

  delete: (profileId: string, id: string) =>
    api.delete(`/financial-profiles/${profileId}/budgets/${id}`),
}
