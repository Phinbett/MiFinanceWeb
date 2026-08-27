export interface AppNotification {
  id: string
  userId: string
  type: number
  channel: number
  status: number
  title: string
  body: string
  data: string | null
  sentAt: string | null
  readAt: string | null
  createdAt: string
}

export interface NotificationPreference {
  id: string
  userId: string
  notificationType: number
  inApp: boolean
  email: boolean
  push: boolean
}

export interface UpdateNotificationPreferencesRequest {
  preferences: Array<{ notificationType: number; inApp: boolean; email: boolean; push: boolean }>
}
