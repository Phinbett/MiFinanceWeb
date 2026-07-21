import { api } from './axiosInstance'
import type {
  RecurringTransactionResponse,
  CreateRecurringTransactionRequest,
  UpdateRecurringTransactionRequest,
} from '@/types/recurring'

export const recurringApi = {
  list: (activeOnly?: boolean) =>
    api
      .get<RecurringTransactionResponse[]>('/recurring-transactions', {
        params: activeOnly !== undefined ? { activeOnly } : undefined,
      })
      .then((r) => r.data),

  get: (id: string) =>
    api
      .get<RecurringTransactionResponse>(`/recurring-transactions/${id}`)
      .then((r) => r.data),

  create: (data: CreateRecurringTransactionRequest) =>
    api
      .post<RecurringTransactionResponse>('/recurring-transactions', data)
      .then((r) => r.data),

  update: (id: string, data: UpdateRecurringTransactionRequest) =>
    api
      .put<RecurringTransactionResponse>(`/recurring-transactions/${id}`, data)
      .then((r) => r.data),

  delete: (id: string) => api.delete(`/recurring-transactions/${id}`),
}
