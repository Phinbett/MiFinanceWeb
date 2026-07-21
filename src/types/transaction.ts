export type TransactionType = 0 | 1 | 2 | 3
// 0=Income, 1=Expense, 2=Transfer, 3=Adjustment

export interface TransactionEntryResponse {
  id: string
  sourceAccountId: string | null
  sourceAccountName: string | null
  destinationAccountId: string | null
  destinationAccountName: string | null
  amount: number
  notes: string | null
  createdAt: string
}

export interface TransactionResponse {
  id: string
  transactionType: TransactionType
  referenceNumber: string | null
  description: string
  transactionDate: string
  createdAt: string
  entries: TransactionEntryResponse[]
}

export interface CreateTransactionEntryRequest {
  sourceAccountId?: string | null
  destinationAccountId?: string | null
  amount: number
  notes?: string
}

export interface CreateTransactionRequest {
  transactionType: TransactionType
  description: string
  transactionDate?: string
  referenceNumber?: string
  entries: CreateTransactionEntryRequest[]
}

export interface UpdateTransactionRequest {
  description?: string
  referenceNumber?: string
  transactionDate?: string
  // When included, old entry balance effects are reversed and new entries applied atomically
  entries?: CreateTransactionEntryRequest[]
}
