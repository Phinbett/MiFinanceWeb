export type AccountCategory = 0 | 1 | 2 | 3 | 4
// 0=Asset, 1=Liability, 2=Equity, 3=Income, 4=Expense

export interface AccountTypeResponse {
  id: string
  name: string
  description: string | null
  accountCategory: AccountCategory
  isLiabilityType: boolean
  isSystemType: boolean
}

// Account Templates — read-only, shared chart-of-accounts definition
export interface AccountTemplateResponse {
  id: string
  code: string
  name: string
  accountTypeId: string
  accountTypeName: string
  parentTemplateId: string | null
  parentTemplateName: string | null
  displayOrder: number
  icon: string | null
  isSystem: boolean
  defaultBudgetable: boolean
  defaultVisible: boolean
  children: AccountTemplateResponse[] | null
}

export interface FinancialAccountResponse {
  id: string
  name: string
  description: string | null
  accountTypeId: string
  accountTypeName: string
  accountCategory: AccountCategory
  isLiabilityType: boolean
  parentAccountId: string | null
  parentAccountName: string | null
  openingBalance: number
  currentBalance: number
  currencyId: string | null
  currencyCode: string | null
  currencySymbol: string | null
  isActive: boolean
  isSystemAccount: boolean
  // Added: templateId is set when account was created from a template; null for custom accounts
  templateId: string | null
  // Added: convenience inverse of isSystemAccount
  isCustom: boolean
  displayOrder: number
  createdAt: string
  children: FinancialAccountResponse[] | null
}

export interface CreateAccountRequest {
  name: string
  description?: string
  accountTypeId: string
  parentAccountId?: string | null
  openingBalance?: number
  currencyId?: string | null
  displayOrder?: number
}

export interface UpdateAccountRequest {
  name?: string
  description?: string
  isActive?: boolean
  parentAccountId?: string | null
  openingBalance?: number
  displayOrder?: number
}

export interface AccountBalanceResponse {
  accountId: string
  accountName: string
  openingBalance: number
  currentBalance: number
  totalInflows: number
  totalOutflows: number
  currencyCode: string
  currencySymbol: string
}

export interface LedgerEntry {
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

export interface AccountLedgerResponse {
  accountId: string
  accountName: string
  openingBalance: number
  entries: LedgerEntry[]
  currencyCode: string
  currencySymbol: string
}
