import { useQuery } from '@tanstack/react-query'
import { HiCreditCard, HiFlag, HiScale, HiCalendarDays } from 'react-icons/hi2'
import { useAuth } from '@/app/auth/AuthContext'
import { reportApi } from '@/app/api/reportApi'
import { accountApi } from '@/app/api/accountApi'
import { financialPlanApi } from '@/app/api/financialPlanApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Card } from '@/components/ui/Card'
import { StatCard } from '@/components/shared/StatCard'
import { StatCardSkeleton } from '@/components/ui/Skeleton'
import { formatCurrency, formatDate } from '@/utils/format'

export function ProfileSection() {
  const { user, financialProfileId } = useAuth()

  const { data: netWorth, isLoading: netWorthLoading } = useQuery({
    queryKey: QUERY_KEYS.netWorth(financialProfileId!),
    queryFn: () => reportApi.netWorth(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts(financialProfileId!),
    queryFn: () => accountApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const { data: plans = [] } = useQuery({
    queryKey: QUERY_KEYS.financialPlans(financialProfileId!),
    queryFn: () => financialPlanApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const activeGoals = plans.filter((p) => p.type === 0 && p.status === 1)

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[var(--primary)] flex items-center justify-center shrink-0">
            <span className="text-white text-2xl font-bold">{user?.displayName.charAt(0).toUpperCase()}</span>
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold text-[var(--text)] truncate">{user?.displayName}</p>
            <p className="text-sm text-[var(--text-muted)] truncate">{user?.email}</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {netWorthLoading ? (
          <>
            <StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard title="Net Worth" value={formatCurrency(netWorth?.netWorth ?? 0)} icon={<HiScale />} accent={netWorth && netWorth.netWorth >= 0 ? 'success' : 'error'} />
            <StatCard title="Accounts" value={String(accounts.length)} icon={<HiCreditCard />} accent="info" />
            <StatCard title="Active Goals" value={String(activeGoals.length)} icon={<HiFlag />} accent="warning" />
            <StatCard title="Base Currency" value={netWorth?.baseCurrency ?? '—'} icon={<HiCalendarDays />} accent="primary" />
          </>
        )}
      </div>

      <Card>
        <p className="text-sm font-semibold text-[var(--text)] mb-3">Account Information</p>
        <div className="space-y-3">
          <div className="flex justify-between text-sm py-2 border-b border-[var(--border)]">
            <span className="text-[var(--text-muted)]">Display Name</span>
            <span className="font-medium text-[var(--text)]">{user?.displayName}</span>
          </div>
          <div className="flex justify-between text-sm py-2 border-b border-[var(--border)]">
            <span className="text-[var(--text-muted)]">Email</span>
            <span className="font-medium text-[var(--text)]">{user?.email}</span>
          </div>
          <div className="flex justify-between text-sm py-2">
            <span className="text-[var(--text-muted)]">Base Currency</span>
            <span className="font-medium text-[var(--text)]">{netWorth?.baseCurrency ?? '—'}</span>
          </div>
        </div>
        <p className="text-xs text-[var(--text-muted)] mt-4">
          Profile editing isn't available yet — this section will grow once the backend's Profile module ships.
          {netWorth?.generatedAt && ` Figures last refreshed ${formatDate(netWorth.generatedAt, 'MMM d, yyyy h:mm a')}.`}
        </p>
      </Card>
    </div>
  )
}
