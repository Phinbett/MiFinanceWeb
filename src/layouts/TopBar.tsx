import { HiBell, HiMagnifyingGlass, HiUser } from 'react-icons/hi2'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/auth/AuthContext'
import { useQuery } from '@tanstack/react-query'
import { notificationApi } from '@/app/api/notificationApi'
import { QUERY_KEYS } from '@/constants/queryKeys'

const ROUTE_LABELS: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/accounts': 'Accounts',
  '/transactions': 'Transactions',
  '/budgets': 'Budgets',
  '/recurring': 'Recurring Transactions',
  '/reports': 'Reports',
  '/currencies': 'Currencies',
  '/notifications': 'Notifications',
  '/profile': 'Profile',
  '/settings': 'Settings',
}

export function TopBar() {
  const { user } = useAuth()
  const location = useLocation()

  const { data: notifications = [] } = useQuery({
    queryKey: QUERY_KEYS.notifications,
    queryFn: notificationApi.list,
    enabled: !!user,
  })

  const unread = notifications.filter((n) => n.status !== 3).length
  const pageTitle = ROUTE_LABELS[location.pathname] ?? 'Mi Finance'

  return (
    <header className="h-14 bg-white border-b border-[var(--border)] flex items-center justify-between px-6 shrink-0 shadow-[0_1px_3px_var(--shadow)]">
      <h2 className="text-sm font-semibold text-[var(--text)]">{pageTitle}</h2>

      <div className="flex items-center gap-2">
        {/* Search — placeholder affordance */}
        <button
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-gray-100 transition-colors"
          aria-label="Search"
        >
          <HiMagnifyingGlass size={16} />
        </button>

        {/* Notifications */}
        <Link
          to="/notifications"
          className="relative w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-gray-100 transition-colors"
          aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ''}`}
        >
          <HiBell size={16} />
          {unread > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-[var(--error)] rounded-full text-white text-[9px] flex items-center justify-center font-bold">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Link>

        {/* User Avatar */}
        <Link
          to="/profile"
          className="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center text-white hover:bg-[var(--primary-light)] transition-colors"
          aria-label="Profile"
        >
          {user?.profilePhotoUrl ? (
            <img
              src={user.profilePhotoUrl}
              alt={user.name}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <HiUser size={14} />
          )}
        </Link>
      </div>
    </header>
  )
}
