export type NotificationType = 0 | 1 | 2 | 3 | 4
// 0=PasswordReset, 1=EmailVerification, 2=Reminder, 3=System, 4=Security

export type DeliveryChannel = 0 | 1 | 2
// 0=InApp, 1=Email, 2=Push

export type NotificationStatus = 0 | 1 | 2 | 3
// 0=Pending, 1=Sent, 2=Failed, 3=Read

export interface NotificationResponse {
  id: string
  type: NotificationType
  channel: DeliveryChannel
  status: NotificationStatus
  title: string
  body: string
  data: unknown | null
  sentAt: string
  readAt: string | null
  createdAt: string
}

export interface NotificationPreference {
  notificationType: NotificationType
  inApp: boolean
  email: boolean
  push: boolean
}

export interface NotificationPreferencesResponse {
  preferences: NotificationPreference[]
}
