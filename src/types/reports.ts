export interface AccountBreakdown {
  accountId: string
  accountName: string
  amount: number
}

export interface IncomeVsExpenseResponse {
  year: number
  month: number | null
  totalIncome: number
  totalExpenses: number
  netCashFlow: number
  incomeBreakdown: AccountBreakdown[]
  expenseBreakdown: AccountBreakdown[]
  currencyCode: string
  currencySymbol: string
  generatedAt: string
}

export interface StatementEntry {
  transactionId: string
  entryId: string
  transactionDate: string
  description: string
  notes: string | null
  amount: number
  isCredit: boolean
  runningBalance: number
  counterpartAccountName: string | null
}

export interface AccountStatementResponse {
  accountId: string
  accountName: string
  accountTypeName: string
  fromDate: string
  toDate: string
  openingBalance: number
  closingBalance: number
  totalCredits: number
  totalDebits: number
  entries: StatementEntry[]
  currencyCode: string
  currencySymbol: string
  generatedAt: string
}

export interface BudgetVsActualItem {
  budgetId: string
  accountId: string
  accountName: string
  budgetAmount: number
  actualAmount: number
  variance: number
  isOverBudget: boolean
}

export interface BudgetVsActualResponse {
  year: number
  month: number | null
  totalBudgeted: number
  totalActual: number
  totalVariance: number
  items: BudgetVsActualItem[]
  currencyCode: string
  currencySymbol: string
  generatedAt: string
}

export interface NetWorthResponse {
  totalAssets: number
  totalLiabilities: number
  netWorth: number
  cashBalance: number
  savingsBalance: number
  investmentBalance: number
  assetBalance: number
  currencyCode: string
  currencySymbol: string
  generatedAt: string
}

export interface BalanceSheetSection {
  label: string
  accounts: Array<{ id: string; name: string; currentBalance: number }>
  subtotal: number
}

export interface BalanceSheetResponse {
  cashAccounts: BalanceSheetSection
  bankAccounts: BalanceSheetSection
  savingsAccounts: BalanceSheetSection
  investmentAccounts: BalanceSheetSection
  assetAccounts: BalanceSheetSection
  emergencyFundAccounts: BalanceSheetSection
  businessAccounts: BalanceSheetSection
  totalAssets: number
  loanAccounts: BalanceSheetSection
  creditAccounts: BalanceSheetSection
  totalLiabilities: number
  netWorth: number
  currencyCode: string
  currencySymbol: string
  generatedAt: string
}
