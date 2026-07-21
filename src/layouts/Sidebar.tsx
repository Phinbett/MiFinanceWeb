import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  HiHome, HiCreditCard, HiArrowsRightLeft, HiChartBar, HiCalendar,
  HiDocumentChartBar, HiCurrencyDollar, HiBell, HiUser, HiCog6Tooth,
  HiArrowRightOnRectangle, HiChevronLeft, HiChevronRight,
} from 'react-icons/hi2'
import { useAuth } from '@/app/auth/AuthContext'
import { cn } from '@/utils/cn'
import toast from 'react-hot-toast'

const NAV_ITEMS = [
  { to: '/dashboard', icon: HiHome, label: 'Dashboard' },
  { to: '/accounts', icon: HiCreditCard, label: 'Accounts' },
  { to: '/transactions', icon: HiArrowsRightLeft, label: 'Transactions' },
  { to: '/budgets', icon: HiChartBar, label: 'Budgets' },
  { to: '/recurring', icon: HiCalendar, label: 'Recurring' },
  { to: '/reports', icon: HiDocumentChartBar, label: 'Reports' },
  { to: '/currencies', icon: HiCurrencyDollar, label: 'Currencies' },
  { to: '/notifications', icon: HiBell, label: 'Notifications' },
] as const

const BOTTOM_ITEMS = [
  { to: '/profile', icon: HiUser, label: 'Profile' },
  { to: '/settings', icon: HiCog6Tooth, label: 'Settings' },
] as const

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    toast.success('Signed out successfully')
    navigate('/login')
  }

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 64 : 220 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="flex flex-col bg-[var(--primary)] h-full overflow-hidden shrink-0 relative"
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-3 gap-3 border-b border-white/10">
        <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-base">M</span>
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden"
            >
              <p className="text-white font-bold text-sm whitespace-nowrap">Mi Finance</p>
              <p className="text-white/50 text-[10px] whitespace-nowrap">Personal Finance</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-14 w-6 h-6 rounded-full bg-white border border-[var(--border)] shadow-sm flex items-center justify-center text-[var(--text-secondary)] hover:bg-gray-50 z-10 transition-colors"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <HiChevronRight size={12} /> : <HiChevronLeft size={12} />}
      </button>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-white/20 text-white'
                  : 'text-white/70 hover:bg-white/10 hover:text-white',
                collapsed && 'justify-center px-2',
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="shrink-0" />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.1 }}
                  className="whitespace-nowrap overflow-hidden"
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="border-t border-white/10 py-3 px-2 flex flex-col gap-0.5">
        {BOTTOM_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-white/20 text-white'
                  : 'text-white/70 hover:bg-white/10 hover:text-white',
                collapsed && 'justify-center px-2',
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="shrink-0" />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.1 }}
                  className="whitespace-nowrap"
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}

        {/* User + Logout */}
        {!collapsed && user && (
          <div className="mt-2 px-2.5 py-2">
            <p className="text-white text-xs font-medium truncate">{user.name}</p>
            <p className="text-white/50 text-[10px] truncate">{user.email}</p>
          </div>
        )}

        <button
          onClick={handleLogout}
          className={cn(
            'flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-all duration-150 w-full mt-1',
            collapsed && 'justify-center px-2',
          )}
          title={collapsed ? 'Sign Out' : undefined}
        >
          <HiArrowRightOnRectangle size={18} className="shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.1 }}
                className="whitespace-nowrap"
              >
                Sign Out
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  )
}
