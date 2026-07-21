import { api } from './axiosInstance'
import type { CurrencyResponse, CreateCurrencyRequest } from '@/types/currency'

export const currencyApi = {
  list: () => api.get<CurrencyResponse[]>('/currencies').then((r) => r.data),

  create: (data: CreateCurrencyRequest) =>
    api.post<CurrencyResponse>('/currencies', data).then((r) => r.data),
}
