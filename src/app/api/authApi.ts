import { api } from './axiosInstance'
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RefreshRequest,
  RequestPasswordResetRequest,
  ResetPasswordRequest,
} from '@/types/auth'

export const authApi = {
  register: (data: RegisterRequest) =>
    api.post<AuthResponse>('/auth/register', data).then((r) => r.data),

  login: (data: LoginRequest) =>
    api.post<AuthResponse>('/auth/login', data).then((r) => r.data),

  refresh: (data: RefreshRequest) =>
    api.post<AuthResponse>('/auth/refresh', data).then((r) => r.data),

  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),

  requestPasswordReset: (data: RequestPasswordResetRequest) =>
    api.post<{ message: string }>('/auth/request-password-reset', data).then((r) => r.data),

  resetPassword: (data: ResetPasswordRequest) =>
    api.post('/auth/reset-password', data),

  sendVerification: () =>
    api.post<{ message: string }>('/auth/send-verification').then((r) => r.data),

  verifyEmail: (token: string) =>
    api.post('/auth/verify-email', { token }),
}
