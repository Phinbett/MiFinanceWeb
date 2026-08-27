export type FinancialPlanType = 0 | 1 | 2
// 0=Goal, 1=Project, 2=Obligation

export type FinancialPlanStatus = 0 | 1 | 2 | 3 | 4
// 0=Draft, 1=Active, 2=Completed, 3=Cancelled, 4=Archived

export type AllocationStatus = 0 | 1
// 0=Active, 1=Reversed

export interface FinancialPlan {
  id: string
  financialProfileId: string
  accountId: string
  type: FinancialPlanType
  name: string
  targetAmount: number | null
  currentAmount: number
  status: FinancialPlanStatus
  notes: string | null
  startDate: string | null
  endDate: string | null
  completedAt: string | null
  cancelledAt: string | null
  archivedAt: string | null
  updatedAt: string
  createdAt: string
}

export interface Allocation {
  id: string
  financialProfileId: string
  fromAccountId: string
  toAccountId: string
  financialPlanId: string | null
  amount: number
  date: string
  status: AllocationStatus
  reversalOfAllocationId: string | null
  transactionId: string | null
  notes: string | null
  createdAt: string
}

export interface FinancialPlanHistory {
  id: string
  financialPlanId: string
  userId: string
  eventType: string
  timestamp: string
  amount: number | null
  previousValue: string | null
  newValue: string | null
  relatedTransactionId: string | null
  relatedAllocationId: string | null
  reference: string | null
  notes: string | null
  createdAt: string
}

export interface FinancialPlanProgress {
  financialPlanId: string
  targetAmount: number | null
  currentAmount: number
  remainingAmount: number | null
  progressPercentage: number | null
}

export interface CreatePlanRequest {
  accountId: string
  type: FinancialPlanType
  name: string
  targetAmount?: number
  endDate?: string
  notes?: string
}

export interface UpdatePlanRequest {
  name?: string
  targetAmount?: number
  endDate?: string
  notes?: string
}

export interface AllocateRequest {
  fromAccountId: string
  toAccountId: string
  amount: number
  date: string
  notes?: string
}
