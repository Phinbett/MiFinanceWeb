import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'

interface StatCardProps {
  title: string
  value: string
  subtitle?: string
  icon?: ReactNode
  trend?: {
    value: string
    positive: boolean
  }
  accent?: 'primary' | 'success' | 'warning' | 'error' | 'info'
  className?: string
}

const accentMap = {
  primary: 'bg-[var(--primary)]/10 text-[var(--primary)]',
  success: 'bg-green-50 text-green-600',
  warning: 'bg-yellow-50 text-yellow-600',
  error: 'bg-red-50 text-red-600',
  info: 'bg-blue-50 text-blue-600',
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  accent = 'primary',
  className,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'bg-white rounded-xl p-5 border border-[var(--border)] shadow-[0_1px_4px_var(--shadow)] hover:shadow-[0_2px_8px_var(--shadow)] transition-shadow',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wide mb-2">
            {title}
          </p>
          <p className="text-2xl font-bold text-[var(--text)] truncate">{value}</p>
          {subtitle && (
            <p className="text-xs text-[var(--text-muted)] mt-1">{subtitle}</p>
          )}
          {trend && (
            <p
              className={cn(
                'text-xs font-medium mt-1.5',
                trend.positive ? 'text-green-600' : 'text-red-500',
              )}
            >
              {trend.positive ? '↑' : '↓'} {trend.value}
            </p>
          )}
        </div>
        {icon && (
          <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0', accentMap[accent])}>
            {icon}
          </div>
        )}
      </div>
    </motion.div>
  )
}
