export type LoanStatus = 0 | 1 | 2 | 3
// 0=Draft, 1=Active, 2=Completed, 3=Archived

export type LoanAdjustmentType = 0 | 1 | 2 | 3 | 4
// 0=Penalty, 1=AdministrativeFee, 2=Waiver, 3=Correction, 4=Other

export interface Loan {
  id: string
  financialProfileId: string
  name: string
  lenderName: string
  principalAmount: number
  totalPayable: number
  interestAmount: number
  destinationAccountId: string
  startDate: string
  notes: string | null
  status: LoanStatus
  completedAt: string | null
  archivedAt: string | null
  updatedAt: string
  createdAt: string
}

export interface LoanAdjustment {
  id: string
  loanId: string
  userId: string
  type: LoanAdjustmentType
  amount: number
  reason: string
  notes: string | null
  timestamp: string
  createdAt: string
}

export interface LoanRepayment {
  id: string
  loanId: string
  transactionId: string
  amount: number
  date: string
  createdAt: string
}

export interface LoanSummary {
  loanId: string
  principalAmount: number
  totalPayable: number
  interestAmount: number
  amountPaid: number
  outstandingLiability: number
}

export interface CreateLoanRequest {
  name: string
  lenderName: string
  principalAmount: number
  totalPayable: number
  destinationAccountId: string
  date: string
  notes?: string
}

export interface RepayLoanRequest {
  fromAccountId: string
  amount: number
  date: string
  notes?: string
}

export interface AdjustLiabilityRequest {
  type: LoanAdjustmentType
  amount: number
  reason: string
  notes?: string
}
