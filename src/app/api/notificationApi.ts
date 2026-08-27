import { api } from './axiosInstance'
import type { AppNotification, NotificationPreference, UpdateNotificationPreferencesRequest } from '@/types/notification'

export const notificationApi = {
  list: () => api.get<AppNotification[]>('/notifications').then((r) => r.data),

  markRead: (id: string) => api.put(`/notifications/${id}/read`),

  markAllRead: () => api.post('/notifications/mark-all-read'),

  getPreferences: () => api.get<NotificationPreference[]>('/notifications/preferences').then((r) => r.data),

  updatePreferences: (data: UpdateNotificationPreferencesRequest) =>
    api.put('/notifications/preferences', data),
}
