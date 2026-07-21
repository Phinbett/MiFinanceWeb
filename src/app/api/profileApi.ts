import { api } from './axiosInstance'
import type { ProfileResponse, UpdateProfileRequest } from '@/types/profile'
import type { ChangePasswordRequest } from '@/types/auth'

export const profileApi = {
  get: () => api.get<ProfileResponse>('/profile').then((r) => r.data),

  update: (data: UpdateProfileRequest) =>
    api.put<ProfileResponse>('/profile', data).then((r) => r.data),

  changePassword: (data: ChangePasswordRequest) =>
    api.post('/profile/change-password', data),
}
