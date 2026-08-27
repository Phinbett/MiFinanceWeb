import { api } from './axiosInstance'
import type { Account, CreateAccountRequest } from '@/types/account'

export const accountApi = {
  list: (profileId: string) =>
    api.get<Account[]>(`/financial-profiles/${profileId}/accounts`).then((r) => r.data),

  get: (profileId: string, id: string) =>
    api.get<Account>(`/financial-profiles/${profileId}/accounts/${id}`).then((r) => r.data),

  create: (profileId: string, data: CreateAccountRequest) =>
    api.post<Account>(`/financial-profiles/${profileId}/accounts`, data).then((r) => r.data),

  delete: (profileId: string, id: string) =>
    api.delete(`/financial-profiles/${profileId}/accounts/${id}`),
}
