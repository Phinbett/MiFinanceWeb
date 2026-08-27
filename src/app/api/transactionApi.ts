import { api } from './axiosInstance'
import type {
  Transaction,
  RecordIncomeRequest,
  RecordExpenseRequest,
  TransferRequest,
} from '@/types/transaction'

export const transactionApi = {
  list: (profileId: string) =>
    api.get<Transaction[]>(`/financial-profiles/${profileId}/transactions`).then((r) => r.data),

  recordIncome: (profileId: string, data: RecordIncomeRequest) =>
    api.post<Transaction>(`/financial-profiles/${profileId}/transactions/income`, data).then((r) => r.data),

  recordExpense: (profileId: string, data: RecordExpenseRequest) =>
    api.post<Transaction>(`/financial-profiles/${profileId}/transactions/expense`, data).then((r) => r.data),

  transfer: (profileId: string, data: TransferRequest) =>
    api.post<Transaction>(`/financial-profiles/${profileId}/transactions/transfer`, data).then((r) => r.data),
}
