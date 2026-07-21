import { api } from './axiosInstance'
import type {
  TransactionResponse,
  CreateTransactionRequest,
  UpdateTransactionRequest,
} from '@/types/transaction'

export const transactionApi = {
  list: () =>
    api.get<TransactionResponse[]>('/transactions').then((r) => r.data),

  get: (id: string) =>
    api.get<TransactionResponse>(`/transactions/${id}`).then((r) => r.data),

  create: (data: CreateTransactionRequest) =>
    api.post<TransactionResponse>('/transactions', data).then((r) => r.data),

  update: (id: string, data: UpdateTransactionRequest) =>
    api.put<TransactionResponse>(`/transactions/${id}`, data).then((r) => r.data),

  delete: (id: string) => api.delete(`/transactions/${id}`),
}
