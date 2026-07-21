import { api } from './axiosInstance'
import type {
  ObligationResponse,
  CreateObligationRequest,
  ObligationPaymentRequest,
} from '@/types/obligation'

export const obligationApi = {
  list: () =>
    api.get<ObligationResponse[]>('/obligations').then((r) => r.data),

  create: (data: CreateObligationRequest) =>
    api.post<ObligationResponse>('/obligations', data).then((r) => r.data),

  addPayment: (id: string, data: ObligationPaymentRequest) =>
    api.post(`/obligations/${id}/payment`, data),
}
