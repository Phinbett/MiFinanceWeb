import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { HiBellSlash, HiCheck } from 'react-icons/hi2'
import { notificationApi } from '@/app/api/notificationApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatRelative, NOTIFICATION_TYPE_LABELS } from '@/utils/format'
import { cn } from '@/utils/cn'

const TYPE_VARIANT: Record<number, 'success' | 'error' | 'warning' | 'info' | 'default'> = {
  0: 'info',
  1: 'success',
  2: 'error',
  3: 'warning',
  4: 'warning',
}

export function NotificationsPage() {
  const qc = useQueryClient()

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.notifications(),
    queryFn: notificationApi.list,
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.notifications() }),
  })

  const markAllReadMutation = useMutation({
    mutationFn: notificationApi.markAllRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.notifications() }),
  })

  const unreadCount = notifications.filter((n) => !n.readAt).length

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">Notifications</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            {notifications.length} total · {unreadCount} unread
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={() => markAllReadMutation.mutate()}
            disabled={markAllReadMutation.isPending}
            className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <HiCheck size={14} /> Mark all read
          </button>
        )}
      </div>

      <Card padding="none">
        {isLoading ? (
          <div className="p-5 space-y-3">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState icon={<HiBellSlash size={28} />} title="No notifications" description="You're all caught up!" />
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={cn('flex items-start justify-between gap-3 px-5 py-4 transition-colors', !n.readAt && 'bg-[var(--primary)]/[0.03]')}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={TYPE_VARIANT[n.type] ?? 'default'}>{NOTIFICATION_TYPE_LABELS[n.type] ?? 'Notification'}</Badge>
                    {!n.readAt && <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)]" />}
                  </div>
                  <p className="text-sm font-medium text-[var(--text)]">{n.title}</p>
                  <p className="text-sm text-[var(--text-muted)] mt-0.5">{n.body}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1.5">{formatRelative(n.createdAt)}</p>
                </div>
                {!n.readAt && (
                  <button
                    onClick={() => markReadMutation.mutate(n.id)}
                    className="text-xs text-[var(--primary)] font-medium hover:underline shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
