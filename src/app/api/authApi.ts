import { api } from './axiosInstance'
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RefreshRequest,
  ChangePasswordRequest,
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

  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),

  revoke: (refreshToken: string) => api.post('/auth/revoke', { refreshToken }),

  changePassword: (data: ChangePasswordRequest) => api.post('/auth/change-password', data),

  requestPasswordReset: (data: RequestPasswordResetRequest) =>
    api.post('/auth/request-password-reset', data),

  resetPassword: (data: ResetPasswordRequest) => api.post('/auth/reset-password', data),
}
