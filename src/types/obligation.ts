export interface ObligationResponse {
  id: string
  name: string
  totalAmount: number
  amountPaid: number
  remainingAmount: number
  dueDate: string
  isRecurring: boolean
  currencyCode: string
  currencySymbol: string
  createdAt: string
}

export interface CreateObligationRequest {
  name: string
  totalAmount: number
  dueDate: string
  isRecurring: boolean
}

export interface ObligationPaymentRequest {
  amount: number
  datePaid: string
  notes?: string
}
