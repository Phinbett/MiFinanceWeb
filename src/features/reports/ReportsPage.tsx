import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { reportApi } from '@/app/api/reportApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Select } from '@/components/ui/Select'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCurrency, formatDateTime } from '@/utils/format'
import { useAuth } from '@/app/auth/AuthContext'

const PIE_COLORS = ['#1E5128', '#4E9F3D', '#6EBF5A', '#9FD882', '#C5EDAC', '#A3C4BC']
const TIMELINE_LABELS: Record<string, string> = {
  Transaction: 'Transaction',
  PlanEvent: 'Plan Event',
  LoanRepayment: 'Loan Repayment',
  LoanAdjustment: 'Loan Adjustment',
}

const now = new Date()
const YEAR_OPTIONS = [now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2].map((y) => ({
  value: String(y),
  label: String(y),
}))

export function ReportsPage() {
  const { financialProfileId } = useAuth()
  const [year, setYear] = useState(now.getFullYear())

  const { data: netWorth, isLoading: netWorthLoading } = useQuery({
    queryKey: QUERY_KEYS.netWorth(financialProfileId!),
    queryFn: () => reportApi.netWorth(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const { data: incomeVsExpense, isLoading: iveLoading } = useQuery({
    queryKey: QUERY_KEYS.incomeVsExpense(financialProfileId!, year),
    queryFn: () => reportApi.incomeVsExpense(financialProfileId!, year),
    enabled: !!financialProfileId,
  })

  const { data: cashFlow } = useQuery({
    queryKey: QUERY_KEYS.cashFlow(financialProfileId!, year),
    queryFn: () => reportApi.cashFlow(financialProfileId!, year),
    enabled: !!financialProfileId,
  })

  const { data: timeline = [], isLoading: timelineLoading } = useQuery({
    queryKey: QUERY_KEYS.timeline(financialProfileId!),
    queryFn: () => reportApi.timeline(financialProfileId!, 30),
    enabled: !!financialProfileId,
  })

  const chartData = incomeVsExpense
    ? [{ name: String(year), Income: incomeVsExpense.totalIncome, Expenses: incomeVsExpense.totalExpenses }]
    : []

  const pieData = incomeVsExpense?.expenseBreakdown.map((e) => ({ name: e.accountName, value: e.amount })) ?? []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">Reports</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">Net worth, income vs. expenses, cash flow and activity</p>
        </div>
        <Select
          options={YEAR_OPTIONS}
          value={String(year)}
          onChange={(e) => setYear(Number(e.target.value))}
          className="w-28"
        />
      </div>

      {/* Net Worth */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {netWorthLoading ? (
          <>
            <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
          </>
        ) : (
          <>
            <Card>
              <p className="text-xs text-[var(--text-muted)] mb-1">Total Assets</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(netWorth?.totalAssets ?? 0)}</p>
            </Card>
            <Card>
              <p className="text-xs text-[var(--text-muted)] mb-1">Total Liabilities</p>
              <p className="text-2xl font-bold text-red-500">{formatCurrency(netWorth?.totalLiabilities ?? 0)}</p>
            </Card>
            <Card>
              <p className="text-xs text-[var(--text-muted)] mb-1">Net Worth</p>
              <p className="text-2xl font-bold text-[var(--primary)]">{formatCurrency(netWorth?.netWorth ?? 0)}</p>
            </Card>
          </>
        )}
      </div>

      {/* Income vs Expense + Cash Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Income vs Expenses ({year})</CardTitle></CardHeader>
          {iveLoading ? (
            <Skeleton className="h-52" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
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
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(val: unknown, name: unknown) => [formatCurrency(Number(val)), String(name)]} contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
                <Area type="monotone" dataKey="Income" stroke="#4E9F3D" strokeWidth={2} fill="url(#income)" />
                <Area type="monotone" dataKey="Expenses" stroke="#DC3545" strokeWidth={2} fill="url(#expense)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
          <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-[var(--border)]">
            <div><p className="text-xs text-[var(--text-muted)]">Net Cash Flow</p><p className="text-sm font-semibold text-[var(--text)]">{formatCurrency(incomeVsExpense?.netCashFlow ?? 0)}</p></div>
            <div><p className="text-xs text-[var(--text-muted)]">Total Inflows</p><p className="text-sm font-semibold text-green-600">{formatCurrency(cashFlow?.totalInflows ?? 0)}</p></div>
            <div><p className="text-xs text-[var(--text-muted)]">Total Outflows</p><p className="text-sm font-semibold text-red-500">{formatCurrency(cashFlow?.totalOutflows ?? 0)}</p></div>
          </div>
        </Card>

        <Card>
          <CardHeader><CardTitle>Expense Breakdown</CardTitle></CardHeader>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} innerRadius={45} strokeWidth={0}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val: unknown) => formatCurrency(Number(val))} contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No expense data" description="Record expenses to see a breakdown" />
          )}
        </Card>
      </div>

      {/* Timeline */}
      <Card padding="none">
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <CardTitle>Activity Timeline</CardTitle>
        </div>
        {timelineLoading ? (
          <div className="p-5 space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : timeline.length === 0 ? (
          <EmptyState title="No activity yet" description="Financial activity will appear here" />
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {timeline.map((entry, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                <div>
                  <p className="text-sm font-medium text-[var(--text)]">{entry.description}</p>
                  <p className="text-xs text-[var(--text-muted)]">{TIMELINE_LABELS[entry.category] ?? entry.category} · {formatDateTime(entry.timestamp)}</p>
                </div>
                {entry.amount !== null && (
                  <span className="text-sm font-semibold text-[var(--text)]">{formatCurrency(entry.amount)}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
