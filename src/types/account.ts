export type AccountType = 0 | 1 | 2 | 3 | 4
// 0=Asset, 1=Liability, 2=Income, 3=Expense, 4=Equity

export interface Account {
  id: string
  financialProfileId: string
  name: string
  type: AccountType
  category: string | null
  parentAccountId: string | null
  openingBalance: number
  isSystem: boolean
  isArchived: boolean
  createdAt: string
}

export interface CreateAccountRequest {
  name: string
  type: AccountType
  category?: string | null
  parentAccountId?: string | null
  openingBalance: number
}
