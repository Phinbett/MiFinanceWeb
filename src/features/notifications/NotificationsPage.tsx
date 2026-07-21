import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { HiCheckCircle, HiBell } from 'react-icons/hi2'
import { notificationApi } from '@/app/api/notificationApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { PageHeader } from '@/components/shared/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatRelative, NOTIFICATION_TYPE_LABELS } from '@/utils/format'
import { cn } from '@/utils/cn'
import toast from 'react-hot-toast'
import { debug } from '@/utils/debug'

const TYPE_VARIANT: Record<number, 'primary' | 'success' | 'info' | 'warning' | 'error'> = {
  0: 'warning',
  1: 'info',
  2: 'primary',
  3: 'default' as 'primary',
  4: 'error',
}

export function NotificationsPage() {
  const qc = useQueryClient()

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.notifications,
    queryFn: notificationApi.list,
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => {
      debug.action('Notifications', `Mark notification as read`, { id })
      return notificationApi.markRead(id)
    },
    onSuccess: (_result, id) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.notifications })
      debug.success('Notifications', 'Notification marked as read', { id })
    },
    onError: (err, id) => {
      toast.error('Failed to mark as read')
      debug.error('Notifications', 'Failed to mark notification as read', { id, err })
    },
  })

  const unread = notifications.filter((n) => n.status !== 3)
  const read = notifications.filter((n) => n.status === 3)

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={`${unread.length} unread`}
      />

      {isLoading ? (
        <Card padding="none">
          <div className="p-4 space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex gap-3 animate-pulse">
                <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-48 mb-2" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : notifications.length === 0 ? (
        <Card>
          <EmptyState icon={<HiBell />} title="No notifications" description="You're all caught up!" />
        </Card>
      ) : (
        <div className="space-y-4">
          {unread.length > 0 && (
            <Card padding="none">
              <div className="px-5 py-3 border-b border-[var(--border)] flex items-center justify-between">
                <p className="text-sm font-semibold text-[var(--text)]">Unread ({unread.length})</p>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {unread.map((n) => (
                  <motion.div
                    key={n.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-start gap-3 px-5 py-4 bg-[var(--background-light)]/40 hover:bg-gray-50 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] shrink-0 mt-0.5">
                      <HiBell size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-semibold text-[var(--text)]">{n.title}</p>
                        <Badge variant={TYPE_VARIANT[n.type] as 'primary'}>
                          {NOTIFICATION_TYPE_LABELS[n.type]}
                        </Badge>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)]">{n.body}</p>
                      <p className="text-xs text-[var(--text-muted)] mt-1">{formatRelative(n.sentAt)}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markReadMutation.mutate(n.id)}
                      loading={markReadMutation.isPending}
                    >
                      <HiCheckCircle size={14} /> Mark read
                    </Button>
                  </motion.div>
                ))}
              </div>
            </Card>
          )}

          {read.length > 0 && (
            <Card padding="none">
              <div className="px-5 py-3 border-b border-[var(--border)]">
                <p className="text-sm font-semibold text-[var(--text-muted)]">Read ({read.length})</p>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {read.map((n) => (
                  <div key={n.id} className={cn('flex items-start gap-3 px-5 py-4 opacity-60')}>
                    <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 shrink-0 mt-0.5">
                      <HiBell size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--text)]">{n.title}</p>
                      <p className="text-sm text-[var(--text-secondary)]">{n.body}</p>
                      <p className="text-xs text-[var(--text-muted)] mt-1">{formatRelative(n.sentAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
