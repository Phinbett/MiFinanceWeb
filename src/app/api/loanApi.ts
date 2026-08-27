import { api } from './axiosInstance'
import type {
  Loan,
  LoanAdjustment,
  LoanRepayment,
  LoanSummary,
  CreateLoanRequest,
  RepayLoanRequest,
  AdjustLiabilityRequest,
} from '@/types/loan'

export const loanApi = {
  list: (profileId: string) =>
    api.get<Loan[]>(`/financial-profiles/${profileId}/loans`).then((r) => r.data),

  get: (profileId: string, loanId: string) =>
    api.get<Loan>(`/financial-profiles/${profileId}/loans/${loanId}`).then((r) => r.data),

  create: (profileId: string, data: CreateLoanRequest) =>
    api.post<Loan>(`/financial-profiles/${profileId}/loans`, data).then((r) => r.data),

  repay: (profileId: string, loanId: string, data: RepayLoanRequest) =>
    api.post<LoanRepayment>(`/financial-profiles/${profileId}/loans/${loanId}/repayments`, data).then((r) => r.data),

  adjustLiability: (profileId: string, loanId: string, data: AdjustLiabilityRequest) =>
    api.post<LoanAdjustment>(`/financial-profiles/${profileId}/loans/${loanId}/adjustments`, data).then((r) => r.data),

  complete: (profileId: string, loanId: string) =>
    api.post<Loan>(`/financial-profiles/${profileId}/loans/${loanId}/complete`).then((r) => r.data),

  archive: (profileId: string, loanId: string) =>
    api.post<Loan>(`/financial-profiles/${profileId}/loans/${loanId}/archive`).then((r) => r.data),

  summary: (profileId: string, loanId: string) =>
    api.get<LoanSummary>(`/financial-profiles/${profileId}/loans/${loanId}/summary`).then((r) => r.data),

  repayments: (profileId: string, loanId: string) =>
    api.get<LoanRepayment[]>(`/financial-profiles/${profileId}/loans/${loanId}/repayments`).then((r) => r.data),

  adjustments: (profileId: string, loanId: string) =>
    api.get<LoanAdjustment[]>(`/financial-profiles/${profileId}/loans/${loanId}/adjustments`).then((r) => r.data),
}
