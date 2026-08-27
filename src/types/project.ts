export interface CreateProjectRequest {
  accountId: string
  name: string
  startDate?: string
  expectedCompletionDate?: string
  notes?: string
}

export interface RecordExpenditureRequest {
  amount: number
  currency: string
  date: string
  description?: string
  reference?: string
}

export interface ProjectProgress {
  projectId: string
  allocated: number
  spent: number
  remaining: number
  progressPercentage: number | null
}
