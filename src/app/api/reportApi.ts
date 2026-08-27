import { api } from './axiosInstance'
import type { NetWorthReport, IncomeVsExpenseReport, CashFlowReport, TimelineEntry } from '@/types/reports'
import type { Allocation } from '@/types/financialPlan'

export const reportApi = {
  netWorth: (profileId: string) =>
    api.get<NetWorthReport>(`/financial-profiles/${profileId}/reports/net-worth`).then((r) => r.data),

  incomeVsExpense: (profileId: string, year: number, month?: number) =>
    api
      .get<IncomeVsExpenseReport>(`/financial-profiles/${profileId}/reports/income-vs-expense`, {
        params: month !== undefined ? { year, month } : { year },
      })
      .then((r) => r.data),

  cashFlow: (profileId: string, year: number, month?: number) =>
    api
      .get<CashFlowReport>(`/financial-profiles/${profileId}/reports/cash-flow`, {
        params: month !== undefined ? { year, month } : { year },
      })
      .then((r) => r.data),

  allocationHistory: (profileId: string, financialPlanId?: string) =>
    api
      .get<Allocation[]>(`/financial-profiles/${profileId}/reports/allocations`, {
        params: financialPlanId ? { financialPlanId } : undefined,
      })
      .then((r) => r.data),

  timeline: (profileId: string, take = 50) =>
    api
      .get<TimelineEntry[]>(`/financial-profiles/${profileId}/reports/timeline`, { params: { take } })
      .then((r) => r.data),
}
