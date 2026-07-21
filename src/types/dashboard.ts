export interface SpendingCategory {
  category: string
  amount: number
}

export interface ObligationSummary {
  name: string
  totalAmount: number
  totalPaid: number
  remainingAmount: number
  dueDate: string
}

export interface DashboardResponse {
  totalIncome: number
  totalExpenses: number
  netBalance: number
  spendingByCategory: SpendingCategory[]
  obligations: ObligationSummary[]
  totalObligationRemaining: number
  currencyCode: string
  currencySymbol: string
  activeTasks: number
  activeActivities: number
  activeObligations: number
}
