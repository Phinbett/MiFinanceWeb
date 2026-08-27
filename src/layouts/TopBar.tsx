import { HiMagnifyingGlass, HiUser, HiBell } from 'react-icons/hi2'
import { Link, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/app/auth/AuthContext'
import { notificationApi } from '@/app/api/notificationApi'
import { QUERY_KEYS } from '@/constants/queryKeys'

const ROUTE_LABELS: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/accounts': 'Accounts',
  '/transactions': 'Transactions',
  '/budgets': 'Budgets',
  '/goals': 'Goals',
  '/projects': 'Projects',
  '/loans': 'Loans',
  '/reports': 'Reports',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
}

export function TopBar() {
  const { user } = useAuth()
  const location = useLocation()

  const { data: notifications = [] } = useQuery({
    queryKey: QUERY_KEYS.notifications(),
    queryFn: notificationApi.list,
    refetchInterval: 60_000,
  })
  const unreadCount = notifications.filter((n) => !n.readAt).length

  const pageTitle = ROUTE_LABELS[location.pathname] ?? 'Mi Finance'

  return (
    <header className="h-14 bg-white border-b border-[var(--border)] flex items-center justify-between px-6 shrink-0 shadow-[0_1px_3px_var(--shadow)]">
      <h2 className="text-sm font-semibold text-[var(--text)]">{pageTitle}</h2>

      <div className="flex items-center gap-2">
        <button
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-gray-100 transition-colors"
          aria-label="Search"
        >
          <HiMagnifyingGlass size={16} />
        </button>

        <Link
          to="/notifications"
          className="relative w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-gray-100 transition-colors"
          aria-label="Notifications"
        >
          <HiBell size={16} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[var(--error)] text-white text-[9px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <Link
          to="/settings"
          className="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center text-white hover:bg-[var(--primary-light)] transition-colors"
          aria-label="Settings"
        >
          <span className="text-xs font-bold">{user?.displayName ? user.displayName.charAt(0).toUpperCase() : <HiUser size={14} />}</span>
        </Link>
      </div>
    </header>
  )
}
