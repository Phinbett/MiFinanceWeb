export interface AuthResponse {
  userId: string
  name: string
  email: string
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt: string
  emailVerified: boolean
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
}

export interface LoginFailureResponse {
  success: false
  errorCode: 'INVALID_CREDENTIALS' | 'ACCOUNT_LOCKED' | 'RATE_LIMIT_EXCEEDED'
  message: string
  remainingAttempts: number
  isLocked: boolean
  remainingSeconds: number | null
  lockExpiresAt: string | null
  showForgotPasswordSuggestion: boolean
}

export interface RefreshRequest {
  refreshToken: string
}

export interface RequestPasswordResetRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  newPassword: string
  confirmPassword: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}
