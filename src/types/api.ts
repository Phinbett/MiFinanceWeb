export interface ApiErrorResponse {
  success: false
  code: string
  message: string
  errors?: Record<string, string[]>
  traceId?: string
}
