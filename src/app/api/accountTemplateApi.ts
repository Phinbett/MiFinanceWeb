import { api } from './axiosInstance'
import type { AccountTemplateResponse } from '@/types/account'

export const accountTemplateApi = {
  list: () =>
    api.get<AccountTemplateResponse[]>('/account-templates').then((r) => r.data),

  hierarchy: () =>
    api.get<AccountTemplateResponse[]>('/account-templates/hierarchy').then((r) => r.data),

  get: (id: string) =>
    api.get<AccountTemplateResponse>(`/account-templates/${id}`).then((r) => r.data),

  getByCode: (code: string) =>
    api.get<AccountTemplateResponse>(`/account-templates/by-code/${code}`).then((r) => r.data),
}
