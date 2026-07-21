import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  HiArrowTrendingUp, HiArrowTrendingDown, HiScale,
  HiExclamationCircle, HiPlus,
} from 'react-icons/hi2'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts'
import { dashboardApi } from '@/app/api/dashboardApi'
import { transactionApi } from '@/app/api/transactionApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { StatCard } from '@/components/shared/StatCard'
import { StatCardSkeleton } from '@/components/ui/Skeleton'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatCurrency, formatDate, formatRelative, TRANSACTION_TYPE_LABELS } from '@/utils/format'
import { useNavigate } from 'react-router-dom'

const PIE_COLORS = ['#1E5128', '#4E9F3D', '#6EBF5A', '#9FD882', '#C5EDAC', '#A3C4BC']

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
}

export function DashboardPage() {
  const navigate = useNavigate()

  const { data: dashboard, isLoading: dashLoading } = useQuery({
    queryKey: QUERY_KEYS.dashboard,
    queryFn: dashboardApi.get,
  })

  const { data: transactions = [], isLoading: txLoading } = useQuery({
    queryKey: QUERY_KEYS.transactions,
    queryFn: transactionApi.list,
  })

  const sym = dashboard?.currencySymbol ?? '$'
  const recentTx = transactions.slice(0, 6)

  const chartData = dashboard
    ? [
        { name: 'This Period', Income: dashboard.totalIncome, Expenses: dashboard.totalExpenses },
      ]
    : []

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Quick actions */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[var(--text)]">Overview</h2>
          <p className="text-xs text-[var(--text-muted)]">Your financial summary</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => navigate('/transactions?type=0')}>
            <HiArrowTrendingUp size={14} /> Income
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/transactions?type=1')}>
            <HiArrowTrendingDown size={14} /> Expense
          </Button>
          <Button size="sm" variant="ghost" onClick={() => navigate('/transactions?type=2')}>
            <HiPlus size={14} /> Transfer
          </Button>
        </div>
      </motion.div>

      {/* Stat Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {dashLoading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              title="Total Income"
              value={formatCurrency(dashboard?.totalIncome ?? 0, sym)}
              icon={<HiArrowTrendingUp />}
              accent="success"
            />
            <StatCard
              title="Total Expenses"
              value={formatCurrency(dashboard?.totalExpenses ?? 0, sym)}
              icon={<HiArrowTrendingDown />}
              accent="error"
            />
            <StatCard
              title="Net Balance"
              value={formatCurrency(dashboard?.netBalance ?? 0, sym)}
              icon={<HiScale />}
              accent={dashboard && dashboard.netBalance >= 0 ? 'success' : 'error'}
            />
            <StatCard
              title="Obligations"
              value={formatCurrency(dashboard?.totalObligationRemaining ?? 0, sym)}
              subtitle={`${dashboard?.activeObligations ?? 0} active`}
              icon={<HiExclamationCircle />}
              accent="warning"
            />
          </>
        )}
      </motion.div>

      {/* Charts row */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Income vs Expense */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Income vs Expenses</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="income" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4E9F3D" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#4E9F3D" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="expense" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#DC3545" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#DC3545" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(25,26,25,0.05)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${sym}${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(val: unknown, name: unknown) => [formatCurrency(Number(val), sym), String(name)]}
                contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }}
              />
              <Area type="monotone" dataKey="Income" stroke="#4E9F3D" strokeWidth={2} fill="url(#income)" />
              <Area type="monotone" dataKey="Expenses" stroke="#DC3545" strokeWidth={2} fill="url(#expense)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Spending by Category */}
        <Card>
          <CardHeader>
            <CardTitle>Spending</CardTitle>
          </CardHeader>
          {(dashboard?.spendingByCategory ?? []).length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={dashboard?.spendingByCategory ?? []}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={75}
                  innerRadius={45}
                  strokeWidth={0}
                >
                  {(dashboard?.spendingByCategory ?? []).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: unknown) => formatCurrency(Number(val), sym)}
                  contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No spending data" description="Add transactions to see spending breakdown" />
          )}
        </Card>
      </motion.div>

      {/* Recent Transactions */}
      <motion.div variants={itemVariants}>
        <Card padding="none">
          <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => navigate('/transactions')}>
              View all →
            </Button>
          </div>
          {txLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="w-9 h-9 rounded-xl bg-gray-100" />
                  <div className="flex-1">
                    <div className="h-3.5 w-32 bg-gray-100 rounded mb-1.5" />
                    <div className="h-3 w-20 bg-gray-100 rounded" />
                  </div>
                  <div className="h-4 w-16 bg-gray-100 rounded" />
                </div>
              ))}
            </div>
          ) : recentTx.length === 0 ? (
            <EmptyState
              title="No transactions yet"
              description="Record your first income or expense"
              action={{ label: 'Add Transaction', onClick: () => navigate('/transactions') }}
            />
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {recentTx.map((tx) => {
                const isIncome = tx.transactionType === 0
                const isExpense = tx.transactionType === 1
                const amount = tx.entries.reduce((s, e) => s + e.amount, 0)

                return (
                  <div
                    key={tx.id}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 ${
                        isIncome
                          ? 'bg-green-50 text-green-600'
                          : isExpense
                          ? 'bg-red-50 text-red-500'
                          : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      {isIncome ? '↑' : isExpense ? '↓' : '⇄'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--text)] truncate">{tx.description}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {TRANSACTION_TYPE_LABELS[tx.transactionType]} · {formatRelative(tx.transactionDate)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-semibold ${
                          isIncome ? 'text-green-600' : isExpense ? 'text-red-500' : 'text-[var(--text)]'
                        }`}
                      >
                        {isIncome ? '+' : isExpense ? '-' : ''}
                        {formatCurrency(amount, sym)}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">{formatDate(tx.transactionDate)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </motion.div>

      {/* Obligations */}
      {(dashboard?.obligations ?? []).length > 0 && (
        <motion.div variants={itemVariants}>
          <Card padding="none">
            <div className="px-5 py-4 border-b border-[var(--border)]">
              <CardTitle>Outstanding Obligations</CardTitle>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {dashboard!.obligations.map((ob) => {
                const pct = Math.min(100, Math.round((ob.totalPaid / ob.totalAmount) * 100))
                return (
                  <div key={ob.name} className="px-5 py-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <div>
                        <p className="text-sm font-medium text-[var(--text)]">{ob.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">Due {formatDate(ob.dueDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-[var(--text)]">
                          {formatCurrency(ob.remainingAmount, sym)}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">remaining</p>
                      </div>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div
                        className="bg-[var(--primary)] h-1.5 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {formatCurrency(ob.totalPaid, sym)} paid
                      </span>
                      <Badge variant={pct >= 100 ? 'success' : pct >= 50 ? 'info' : 'warning'}>
                        {pct}%
                      </Badge>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </motion.div>
      )}

      {/* Quick Stats */}
      {dashboard && (
        <motion.div variants={itemVariants} className="grid grid-cols-3 gap-4">
          <Card className="text-center">
            <p className="text-2xl font-bold text-[var(--primary)]">{dashboard.activeTasks}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Active Tasks</p>
          </Card>
          <Card className="text-center">
            <p className="text-2xl font-bold text-[var(--primary)]">{dashboard.activeActivities}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Activities</p>
          </Card>
          <Card className="text-center">
            <p className="text-2xl font-bold text-[var(--primary)]">{dashboard.activeObligations}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Obligations</p>
          </Card>
        </motion.div>
      )}
    </motion.div>
  )
}
