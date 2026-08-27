export interface Budget {
  id: string
  financialProfileId: string
  accountId: string
  name: string
  amount: number
  lastBreachedPeriod: string | null
  createdAt: string
}

export interface CreateBudgetRequest {
  name: string
  amount: number
  accountId: string
}

export interface BudgetStatus {
  budgetId: string
  name: string
  accountId: string
  amount: number
  spent: number
  percentUsed: number
  isBreached: boolean
}
