import { api } from './axiosInstance'
import type {
  IncomeVsExpenseResponse,
  AccountStatementResponse,
  BudgetVsActualResponse,
  NetWorthResponse,
  BalanceSheetResponse,
} from '@/types/reports'

export const reportApi = {
  incomeVsExpense: (year: number, month?: number) =>
    api
      .get<IncomeVsExpenseResponse>('/reports/income-vs-expense', {
        params: month !== undefined ? { year, month } : { year },
      })
      .then((r) => r.data),

  accountStatement: (accountId: string, from: string, to: string) =>
    api
      .get<AccountStatementResponse>('/reports/account-statement', {
        params: { accountId, from, to },
      })
      .then((r) => r.data),

  cashFlow: (year: number, month?: number) =>
    api
      .get('/reports/cash-flow', {
        params: month !== undefined ? { year, month } : { year },
      })
      .then((r) => r.data),

  budgetVsActual: (year: number, month?: number) =>
    api
      .get<BudgetVsActualResponse>('/reports/budget-vs-actual', {
        params: month !== undefined ? { year, month } : { year },
      })
      .then((r) => r.data),

  netWorth: () => api.get<NetWorthResponse>('/net-worth').then((r) => r.data),

  balanceSheet: () =>
    api.get<BalanceSheetResponse>('/balance-sheet').then((r) => r.data),
}
