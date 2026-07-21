export interface BudgetResponse {
  id: string
  accountId: string
  accountName: string
  year: number
  month: number | null
  budgetAmount: number
  actualSpending: number
  remainingAmount: number
  variance: number
  notes: string | null
  isActive: boolean
  createdAt: string
}

export interface BudgetSummaryResponse {
  year: number
  month: number | null
  totalBudgeted: number
  totalSpent: number
  totalRemaining: number
  budgets: BudgetResponse[]
}

export interface CreateBudgetRequest {
  accountId: string
  year: number
  month?: number | null
  budgetAmount: number
  notes?: string
}

export interface UpdateBudgetRequest {
  budgetAmount?: number
  notes?: string
  isActive?: boolean
}
