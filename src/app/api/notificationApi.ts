import { api } from './axiosInstance'
import type {
  NotificationResponse,
  NotificationPreferencesResponse,
  NotificationPreference,
} from '@/types/notification'

export const notificationApi = {
  list: () =>
    api.get<NotificationResponse[]>('/notifications').then((r) => r.data),

  markRead: (id: string) => api.put(`/notifications/${id}/read`),

  getPreferences: () =>
    api
      .get<NotificationPreferencesResponse>('/notifications/preferences')
      .then((r) => r.data),

  updatePreferences: (preferences: NotificationPreference[]) =>
    api.put('/notifications/preferences', { preferences }),
}
