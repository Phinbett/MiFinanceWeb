import { api } from './axiosInstance'
import type {
  BudgetResponse,
  BudgetSummaryResponse,
  CreateBudgetRequest,
  UpdateBudgetRequest,
} from '@/types/budget'

export const budgetApi = {
  list: (year?: number, month?: number) => {
    const params: Record<string, number> = {}
    if (year) params.year = year
    if (month) params.month = month
    return api.get<BudgetResponse[]>('/budgets', { params }).then((r) => r.data)
  },

  summary: (year: number, month?: number) => {
    const params: Record<string, number> = { year }
    if (month) params.month = month
    return api.get<BudgetSummaryResponse>('/budgets/summary', { params }).then((r) => r.data)
  },

  get: (id: string) =>
    api.get<BudgetResponse>(`/budgets/${id}`).then((r) => r.data),

  create: (data: CreateBudgetRequest) =>
    api.post<BudgetResponse>('/budgets', data).then((r) => r.data),

  update: (id: string, data: UpdateBudgetRequest) =>
    api.put<BudgetResponse>(`/budgets/${id}`, data).then((r) => r.data),

  delete: (id: string) => api.delete(`/budgets/${id}`),
}
