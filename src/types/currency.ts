export interface CurrencyResponse {
  id: string
  name: string
  code: string
  symbol: string
  isSystemCurrency: boolean
}

export interface CreateCurrencyRequest {
  name: string
  code: string
  symbol: string
}
