import type { TransactionType } from './transaction'

export type FrequencyType = 0 | 1 | 2
// 0=Daily, 1=Weekly, 2=Monthly

export interface RecurringTransactionResponse {
  id: string
  description: string
  transactionType: TransactionType
  sourceAccountId: string | null
  sourceAccountName: string | null
  destinationAccountId: string | null
  destinationAccountName: string | null
  amount: number
  frequencyType: FrequencyType
  interval: number
  nextExecutionDate: string
  endDate: string | null
  isActive: boolean
  createdAt: string
}

export interface CreateRecurringTransactionRequest {
  description: string
  transactionType: TransactionType
  sourceAccountId?: string | null
  destinationAccountId?: string | null
  amount: number
  frequencyType: FrequencyType
  interval: number
  nextExecutionDate: string
  endDate?: string | null
}

export interface UpdateRecurringTransactionRequest {
  amount?: number
  nextExecutionDate?: string
  isActive?: boolean
}
