import { api } from './axiosInstance'
import type { FinancialPlan } from '@/types/financialPlan'
import type { Transaction } from '@/types/transaction'
import type { CreateProjectRequest, RecordExpenditureRequest, ProjectProgress } from '@/types/project'

export const projectApi = {
  create: (profileId: string, data: CreateProjectRequest) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/projects`, data).then((r) => r.data),

  recordExpenditure: (profileId: string, projectId: string, data: RecordExpenditureRequest) =>
    api.post<Transaction>(`/financial-profiles/${profileId}/projects/${projectId}/expenditure`, data).then((r) => r.data),

  close: (profileId: string, projectId: string) =>
    api.post<FinancialPlan>(`/financial-profiles/${profileId}/projects/${projectId}/close`).then((r) => r.data),

  progress: (profileId: string, projectId: string) =>
    api.get<ProjectProgress>(`/financial-profiles/${profileId}/projects/${projectId}/progress`).then((r) => r.data),
}
