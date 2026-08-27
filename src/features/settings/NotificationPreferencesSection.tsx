import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { notificationApi } from '@/app/api/notificationApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Card } from '@/components/ui/Card'
import { NOTIFICATION_TYPE_LABELS } from '@/utils/format'
import { debug } from '@/utils/debug'

const NOTIFICATION_TYPES = [0, 1, 2, 3, 4]

export function NotificationPreferencesSection() {
  const qc = useQueryClient()

  const { data: preferences = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.notificationPreferences(),
    queryFn: notificationApi.getPreferences,
  })

  const updateMutation = useMutation({
    mutationFn: (data: { notificationType: number; inApp: boolean; email: boolean; push: boolean }) =>
      notificationApi.updatePreferences({ preferences: [data] }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.notificationPreferences() })
      debug.success('Notifications', 'Preference updated')
    },
    onError: (err) => {
      toast.error('Failed to update preference')
      debug.error('Notifications', 'Preference update failed', err)
    },
  })

  const preferenceFor = (type: number) =>
    preferences.find((p) => p.notificationType === type) ?? { notificationType: type, inApp: true, email: true, push: false }

  return (
    <div className="max-w-2xl">
      <Card>
        <p className="text-sm font-semibold text-[var(--text)] mb-1">Notification Preferences</p>
        <p className="text-xs text-[var(--text-muted)] mb-4">Choose how you're notified for each event type.</p>

        <div className="flex items-center px-3 pb-2 border-b border-[var(--border)]">
          <span className="flex-1" />
          {(['App', 'Email', 'Push'] as const).map((label) => (
            <span key={label} className="w-16 text-center text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">
              {label}
            </span>
          ))}
        </div>

        {isLoading ? (
          <p className="text-sm text-[var(--text-muted)] py-4">Loading…</p>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {NOTIFICATION_TYPES.map((type) => {
              const pref = preferenceFor(type)
              return (
                <div key={type} className="flex items-center px-3 py-3">
                  <span className="flex-1 text-sm font-medium text-[var(--text)]">{NOTIFICATION_TYPE_LABELS[type]}</span>
                  {(['inApp', 'email', 'push'] as const).map((channel) => (
                    <span key={channel} className="w-16 flex justify-center">
                      <input
                        type="checkbox"
                        checked={pref[channel]}
                        onChange={(e) =>
                          updateMutation.mutate({
                            notificationType: type,
                            inApp: channel === 'inApp' ? e.target.checked : pref.inApp,
                            email: channel === 'email' ? e.target.checked : pref.email,
                            push: channel === 'push' ? e.target.checked : pref.push,
                          })
                        }
                        className="accent-[var(--primary)] w-4 h-4 cursor-pointer"
                      />
                    </span>
                  ))}
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
