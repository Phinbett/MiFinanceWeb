export const QUERY_KEYS = {
  accounts: (profileId: string) => ['accounts', profileId] as const,
  account: (profileId: string, id: string) => ['accounts', profileId, id] as const,
  transactions: (profileId: string) => ['transactions', profileId] as const,
  financialPlans: (profileId: string) => ['financial-plans', profileId] as const,
  financialPlan: (profileId: string, id: string) => ['financial-plans', profileId, id] as const,
  financialPlanProgress: (profileId: string, id: string) => ['financial-plans', profileId, id, 'progress'] as const,
  financialPlanHistory: (profileId: string, id: string) => ['financial-plans', profileId, id, 'history'] as const,
  goalProgress: (profileId: string, id: string) => ['goals', profileId, id, 'progress'] as const,
  projectProgress: (profileId: string, id: string) => ['projects', profileId, id, 'progress'] as const,
  loans: (profileId: string) => ['loans', profileId] as const,
  loan: (profileId: string, id: string) => ['loans', profileId, id] as const,
  loanSummary: (profileId: string, id: string) => ['loans', profileId, id, 'summary'] as const,
  loanRepayments: (profileId: string, id: string) => ['loans', profileId, id, 'repayments'] as const,
  loanAdjustments: (profileId: string, id: string) => ['loans', profileId, id, 'adjustments'] as const,
  netWorth: (profileId: string) => ['reports', profileId, 'net-worth'] as const,
  incomeVsExpense: (profileId: string, year: number, month?: number) =>
    ['reports', profileId, 'income-vs-expense', year, month] as const,
  cashFlow: (profileId: string, year: number, month?: number) =>
    ['reports', profileId, 'cash-flow', year, month] as const,
  allocationHistory: (profileId: string, planId?: string) =>
    ['reports', profileId, 'allocations', planId] as const,
  timeline: (profileId: string) => ['reports', profileId, 'timeline'] as const,
  notifications: () => ['notifications'] as const,
  notificationPreferences: () => ['notifications', 'preferences'] as const,
  budgets: (profileId: string) => ['budgets', profileId] as const,
  budgetStatuses: (profileId: string) => ['budgets', profileId, 'status'] as const,
}
