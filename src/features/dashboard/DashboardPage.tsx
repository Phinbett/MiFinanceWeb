import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { HiArrowTrendingUp, HiArrowTrendingDown, HiScale, HiFlag, HiPlus } from 'react-icons/hi2'
import { useNavigate } from 'react-router-dom'
import { reportApi } from '@/app/api/reportApi'
import { financialPlanApi } from '@/app/api/financialPlanApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { StatCard } from '@/components/shared/StatCard'
import { StatCardSkeleton } from '@/components/ui/Skeleton'
import { Card, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatCurrency, formatDateTime, FINANCIAL_PLAN_STATUS_LABELS } from '@/utils/format'
import { useAuth } from '@/app/auth/AuthContext'

const now = new Date()

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
}
const itemVariants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }

export function DashboardPage() {
  const { financialProfileId } = useAuth()
  const navigate = useNavigate()

  const { data: netWorth, isLoading: netWorthLoading } = useQuery({
    queryKey: QUERY_KEYS.netWorth(financialProfileId!),
    queryFn: () => reportApi.netWorth(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const { data: incomeVsExpense, isLoading: iveLoading } = useQuery({
    queryKey: QUERY_KEYS.incomeVsExpense(financialProfileId!, now.getFullYear(), now.getMonth() + 1),
    queryFn: () => reportApi.incomeVsExpense(financialProfileId!, now.getFullYear(), now.getMonth() + 1),
    enabled: !!financialProfileId,
  })

  const { data: timeline = [], isLoading: timelineLoading } = useQuery({
    queryKey: QUERY_KEYS.timeline(financialProfileId!),
    queryFn: () => reportApi.timeline(financialProfileId!, 6),
    enabled: !!financialProfileId,
  })

  const { data: plans = [] } = useQuery({
    queryKey: QUERY_KEYS.financialPlans(financialProfileId!),
    queryFn: () => financialPlanApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const activeGoals = plans.filter((p) => p.type === 0 && p.status === 1)

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[var(--text)]">Overview</h2>
          <p className="text-xs text-[var(--text-muted)]">Your financial summary — {now.toLocaleString('default', { month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => navigate('/transactions')}>
            <HiPlus size={14} /> New Transaction
          </Button>
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {netWorthLoading || iveLoading ? (
          <>
            <StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard title="Total Income (Month)" value={formatCurrency(incomeVsExpense?.totalIncome ?? 0)} icon={<HiArrowTrendingUp />} accent="success" />
            <StatCard title="Total Expenses (Month)" value={formatCurrency(incomeVsExpense?.totalExpenses ?? 0)} icon={<HiArrowTrendingDown />} accent="error" />
            <StatCard
              title="Net Worth"
              value={formatCurrency(netWorth?.netWorth ?? 0)}
              icon={<HiScale />}
              accent={netWorth && netWorth.netWorth >= 0 ? 'success' : 'error'}
            />
            <StatCard title="Active Goals" value={String(activeGoals.length)} icon={<HiFlag />} accent="warning" />
          </>
        )}
      </motion.div>

      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Activity */}
        <Card padding="none">
          <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => navigate('/reports')}>View all →</Button>
          </div>
          {timelineLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="w-9 h-9 rounded-xl bg-gray-100" />
                  <div className="flex-1"><div className="h-3.5 w-32 bg-gray-100 rounded mb-1.5" /><div className="h-3 w-20 bg-gray-100 rounded" /></div>
                </div>
              ))}
            </div>
          ) : timeline.length === 0 ? (
            <EmptyState title="No activity yet" description="Record your first transaction" action={{ label: 'Add Transaction', onClick: () => navigate('/transactions') }} />
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {timeline.map((entry, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text)] truncate">{entry.description}</p>
                    <p className="text-xs text-[var(--text-muted)]">{formatDateTime(entry.timestamp)}</p>
                  </div>
                  {entry.amount !== null && (
                    <span className="text-sm font-semibold text-[var(--text)] shrink-0">{formatCurrency(entry.amount)}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Active Goals */}
        <Card padding="none">
          <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <CardTitle>Goals</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => navigate('/goals')}>View all →</Button>
          </div>
          {activeGoals.length === 0 ? (
            <EmptyState title="No active goals" description="Create a savings goal to track progress" action={{ label: 'Create Goal', onClick: () => navigate('/goals') }} />
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {activeGoals.slice(0, 5).map((goal) => {
                const target = goal.targetAmount ?? 0
                const pct = target > 0 ? Math.min(100, Math.round((goal.currentAmount / target) * 100)) : 0
                return (
                  <div key={goal.id} className="px-5 py-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-sm font-medium text-[var(--text)]">{goal.name}</p>
                      <Badge variant={pct >= 100 ? 'success' : 'info'}>{pct}%</Badge>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5 mb-1">
                      <div className="bg-[var(--primary)] h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {formatCurrency(goal.currentAmount)} of {formatCurrency(target)} · {FINANCIAL_PLAN_STATUS_LABELS[goal.status]}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </motion.div>
    </motion.div>
  )
}
