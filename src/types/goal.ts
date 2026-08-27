export interface CreateGoalRequest {
  savingsAccountId: string
  name: string
  targetAmount: number
  targetDate?: string
  notes?: string
}

export interface GoalAllocateRequest {
  fromAccountId: string
  amount: number
  date: string
  notes?: string
}

export interface GoalWithdrawRequest {
  destinationAccountId: string
  amount: number
  date: string
  notes?: string
}
