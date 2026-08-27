export type TransactionType = 0 | 1 | 2 | 3 | 4 | 5 | 6
// 0=Income, 1=Expense, 2=Transfer, 3=OpeningBalance, 4=ManualAdjustment, 5=DailyLog, 6=Recurring

export interface Transaction {
  id: string
  financialProfileId: string
  type: TransactionType
  amount: number
  currency: string
  date: string
  debitAccountId: string
  creditAccountId: string
  description: string | null
  reference: string | null
  reversalOfTransactionId: string | null
  financialPlanId: string | null
  createdAt: string
}

export interface RecordIncomeRequest {
  toAccountId: string
  amount: number
  currency: string
  date: string
  description?: string
  reference?: string
}

export interface RecordExpenseRequest {
  fromAccountId: string
  amount: number
  currency: string
  date: string
  description?: string
  reference?: string
}

export interface TransferRequest {
  fromAccountId: string
  toAccountId: string
  amount: number
  currency: string
  date: string
  description?: string
  reference?: string
}
