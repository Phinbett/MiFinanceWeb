export interface AccountBalanceItem {
  accountId: string
  accountName: string
  accountType: number
  balance: number
}

export interface NetWorthReport {
  totalAssets: number
  totalLiabilities: number
  netWorth: number
  baseCurrency: string
  accounts: AccountBalanceItem[]
  generatedAt: string
}

export interface AccountAmountItem {
  accountId: string
  accountName: string
  amount: number
}

export interface IncomeVsExpenseReport {
  year: number
  month: number | null
  totalIncome: number
  totalExpenses: number
  netCashFlow: number
  incomeBreakdown: AccountAmountItem[]
  expenseBreakdown: AccountAmountItem[]
  baseCurrency: string
  generatedAt: string
}

export interface CashFlowReport {
  year: number
  month: number | null
  totalInflows: number
  totalOutflows: number
  netCashFlow: number
  baseCurrency: string
  generatedAt: string
}

export type TimelineCategory = 'Transaction' | 'PlanEvent' | 'LoanRepayment' | 'LoanAdjustment'

export interface TimelineEntry {
  timestamp: string
  category: TimelineCategory
  description: string
  amount: number | null
  relatedEntityId: string | null
}
