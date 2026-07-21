import { api } from './axiosInstance'
import type {
  AccountTypeResponse,
  FinancialAccountResponse,
  CreateAccountRequest,
  UpdateAccountRequest,
  AccountBalanceResponse,
  AccountLedgerResponse,
} from '@/types/account'

export const accountApi = {
  // Account types
  listTypes: () =>
    api.get<AccountTypeResponse[]>('/account-types').then((r) => r.data),

  createType: (data: { name: string; description?: string; accountCategory: number }) =>
    api.post<AccountTypeResponse>('/account-types', data).then((r) => r.data),

  deleteType: (id: string) => api.delete(`/account-types/${id}`),

  // Financial accounts
  list: () =>
    api.get<FinancialAccountResponse[]>('/financial-accounts').then((r) => r.data),

  hierarchy: () =>
    api.get<FinancialAccountResponse[]>('/financial-accounts/hierarchy').then((r) => r.data),

  get: (id: string) =>
    api.get<FinancialAccountResponse>(`/financial-accounts/${id}`).then((r) => r.data),

  create: (data: CreateAccountRequest) =>
    api.post<FinancialAccountResponse>('/financial-accounts', data).then((r) => r.data),

  update: (id: string, data: UpdateAccountRequest) =>
    api.put<FinancialAccountResponse>(`/financial-accounts/${id}`, data).then((r) => r.data),

  delete: (id: string) => api.delete(`/financial-accounts/${id}`),

  balance: (id: string) =>
    api.get<AccountBalanceResponse>(`/financial-accounts/${id}/balance`).then((r) => r.data),

  ledger: (id: string, from?: string, to?: string) => {
    const params: Record<string, string> = {}
    if (from) params.from = from
    if (to) params.to = to
    return api
      .get<AccountLedgerResponse>(`/financial-accounts/${id}/ledger`, { params })
      .then((r) => r.data)
  },

  // Rebuild CurrentBalance for one account from its transaction ledger
  recalculate: (id: string) =>
    api.post(`/financial-accounts/${id}/recalculate`),

  // Rebuild CurrentBalance for every account the authenticated user owns
  recalculateAll: () =>
    api.post('/financial-accounts/recalculate-all'),
}
