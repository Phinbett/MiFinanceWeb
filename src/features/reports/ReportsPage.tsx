import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { reportApi } from '@/app/api/reportApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { StatCard } from '@/components/shared/StatCard'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCurrency } from '@/utils/format'
import { cn } from '@/utils/cn'

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

type Report = 'income-expense' | 'budget-vs-actual' | 'balance-sheet' | 'net-worth'

export function ReportsPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [activeReport, setActiveReport] = useState<Report>('income-expense')

  const { data: incomeExpense, isLoading: ieLoading } = useQuery({
    queryKey: [...QUERY_KEYS.reportIncomeVsExpense, year, month],
    queryFn: () => reportApi.incomeVsExpense(year, month),
    enabled: activeReport === 'income-expense',
  })

  const { data: budgetVsActual, isLoading: bvaLoading } = useQuery({
    queryKey: [...QUERY_KEYS.reportBudgetVsActual, year, month],
    queryFn: () => reportApi.budgetVsActual(year, month),
    enabled: activeReport === 'budget-vs-actual',
  })

  const { data: netWorth, isLoading: nwLoading } = useQuery({
    queryKey: QUERY_KEYS.netWorth,
    queryFn: reportApi.netWorth,
    enabled: activeReport === 'net-worth',
  })

  const { data: balanceSheet, isLoading: bsLoading } = useQuery({
    queryKey: QUERY_KEYS.balanceSheet,
    queryFn: reportApi.balanceSheet,
    enabled: activeReport === 'balance-sheet',
  })

  const TAB_ITEMS: { key: Report; label: string }[] = [
    { key: 'income-expense', label: 'Income vs Expenses' },
    { key: 'budget-vs-actual', label: 'Budget vs Actual' },
    { key: 'balance-sheet', label: 'Balance Sheet' },
    { key: 'net-worth', label: 'Net Worth' },
  ]

  const sym = incomeExpense?.currencySymbol ?? netWorth?.currencySymbol ?? balanceSheet?.currencySymbol ?? '$'

  return (
    <div>
      <PageHeader title="Reports" description="Financial insights and analysis" />

      {/* Tab Navigation */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {TAB_ITEMS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveReport(key)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              activeReport === key
                ? 'bg-[var(--primary)] text-white'
                : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Period selector for period-based reports */}
      {(activeReport === 'income-expense' || activeReport === 'budget-vs-actual') && (
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          <select
            value={year}
            onChange={(e) => setYear(+e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-sm bg-white"
          >
            {[now.getFullYear() - 1, now.getFullYear()].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <div className="flex gap-1 flex-wrap">
            {MONTHS.map((m, i) => (
              <button
                key={m}
                onClick={() => setMonth(i + 1)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
                  month === i + 1
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Income vs Expense */}
      {activeReport === 'income-expense' && (
        <div className="space-y-4">
          {ieLoading ? (
            <div className="grid grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
            </div>
          ) : incomeExpense ? (
            <>
              <div className="grid grid-cols-3 gap-4">
                <StatCard
                  title="Total Income"
                  value={formatCurrency(incomeExpense.totalIncome, incomeExpense.currencySymbol)}
                  accent="success"
                />
                <StatCard
                  title="Total Expenses"
                  value={formatCurrency(incomeExpense.totalExpenses, incomeExpense.currencySymbol)}
                  accent="error"
                />
                <StatCard
                  title="Net Cash Flow"
                  value={formatCurrency(incomeExpense.netCashFlow, incomeExpense.currencySymbol)}
                  accent={incomeExpense.netCashFlow >= 0 ? 'success' : 'error'}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader><CardTitle>Income Breakdown</CardTitle></CardHeader>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={incomeExpense.incomeBreakdown} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(25,26,25,0.05)" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `${sym}${(v/1000).toFixed(0)}k`} />
                      <YAxis dataKey="accountName" type="category" tick={{ fontSize: 11 }} width={80} />
                      <Tooltip formatter={(v: unknown) => formatCurrency(Number(v), sym)} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="amount" fill="#4E9F3D" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Expense Breakdown</CardTitle></CardHeader>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={incomeExpense.expenseBreakdown} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(25,26,25,0.05)" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `${sym}${(v/1000).toFixed(0)}k`} />
                      <YAxis dataKey="accountName" type="category" tick={{ fontSize: 11 }} width={80} />
                      <Tooltip formatter={(v: unknown) => formatCurrency(Number(v), sym)} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="amount" fill="#DC3545" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Budget vs Actual */}
      {activeReport === 'budget-vs-actual' && (
        <div className="space-y-4">
          {bvaLoading ? (
            <Skeleton className="h-64 rounded-xl" />
          ) : budgetVsActual ? (
            <>
              <div className="grid grid-cols-3 gap-4">
                <StatCard title="Total Budgeted" value={formatCurrency(budgetVsActual.totalBudgeted, sym)} />
                <StatCard title="Total Actual" value={formatCurrency(budgetVsActual.totalActual, sym)} accent="warning" />
                <StatCard
                  title="Variance"
                  value={formatCurrency(Math.abs(budgetVsActual.totalVariance), sym)}
                  accent={budgetVsActual.totalVariance <= 0 ? 'success' : 'error'}
                />
              </div>
              <Card padding="none">
                <table className="w-full text-sm">
                  <thead className="border-b border-[var(--border)] bg-gray-50">
                    <tr>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-[var(--text-muted)]">Account</th>
                      <th className="text-right px-5 py-3 text-xs font-semibold text-[var(--text-muted)]">Budget</th>
                      <th className="text-right px-5 py-3 text-xs font-semibold text-[var(--text-muted)]">Actual</th>
                      <th className="text-right px-5 py-3 text-xs font-semibold text-[var(--text-muted)]">Variance</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {budgetVsActual.items.map((item) => (
                      <tr key={item.budgetId} className="hover:bg-gray-50">
                        <td className="px-5 py-3 font-medium text-[var(--text)]">{item.accountName}</td>
                        <td className="px-5 py-3 text-right">{formatCurrency(item.budgetAmount, sym)}</td>
                        <td className="px-5 py-3 text-right">{formatCurrency(item.actualAmount, sym)}</td>
                        <td className={cn('px-5 py-3 text-right font-medium', item.isOverBudget ? 'text-red-500' : 'text-green-600')}>
                          {item.isOverBudget ? '+' : '-'}{formatCurrency(Math.abs(item.variance), sym)}
                        </td>
                        <td className="px-5 py-3">
                          {item.isOverBudget && (
                            <span className="text-xs text-red-500 font-medium">Over budget</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </>
          ) : null}
        </div>
      )}

      {/* Net Worth */}
      {activeReport === 'net-worth' && (
        <div className="space-y-4">
          {nwLoading ? (
            <div className="grid grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
            </div>
          ) : netWorth ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StatCard title="Total Assets" value={formatCurrency(netWorth.totalAssets, netWorth.currencySymbol)} accent="success" />
              <StatCard title="Total Liabilities" value={formatCurrency(netWorth.totalLiabilities, netWorth.currencySymbol)} accent="error" />
              <StatCard title="Net Worth" value={formatCurrency(netWorth.netWorth, netWorth.currencySymbol)} accent={netWorth.netWorth >= 0 ? 'primary' : 'error'} />
              <StatCard title="Cash" value={formatCurrency(netWorth.cashBalance, netWorth.currencySymbol)} />
              <StatCard title="Savings" value={formatCurrency(netWorth.savingsBalance, netWorth.currencySymbol)} />
              <StatCard title="Investments" value={formatCurrency(netWorth.investmentBalance, netWorth.currencySymbol)} />
            </div>
          ) : null}
        </div>
      )}

      {/* Balance Sheet */}
      {activeReport === 'balance-sheet' && (
        <div className="space-y-4">
          {bsLoading ? (
            <Skeleton className="h-64 rounded-xl" />
          ) : balanceSheet ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Assets */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--text-secondary)]">Assets</h3>
                {[
                  balanceSheet.cashAccounts,
                  balanceSheet.bankAccounts,
                  balanceSheet.savingsAccounts,
                  balanceSheet.investmentAccounts,
                  balanceSheet.assetAccounts,
                  balanceSheet.emergencyFundAccounts,
                  balanceSheet.businessAccounts,
                ].map((section) => (
                  section.subtotal > 0 && (
                    <Card key={section.label} padding="sm">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-[var(--text)]">{section.label}</span>
                        <span className="text-sm font-bold text-green-600">{formatCurrency(section.subtotal, sym)}</span>
                      </div>
                    </Card>
                  )
                ))}
                <Card className="bg-[var(--background-light)]">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[var(--text)]">Total Assets</span>
                    <span className="font-bold text-green-600">{formatCurrency(balanceSheet.totalAssets, sym)}</span>
                  </div>
                </Card>
              </div>

              {/* Liabilities + Net Worth */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--text-secondary)]">Liabilities</h3>
                {[balanceSheet.loanAccounts, balanceSheet.creditAccounts].map((section) => (
                  section.subtotal > 0 && (
                    <Card key={section.label} padding="sm">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-[var(--text)]">{section.label}</span>
                        <span className="text-sm font-bold text-red-500">{formatCurrency(section.subtotal, sym)}</span>
                      </div>
                    </Card>
                  )
                ))}
                <Card className="bg-[var(--background-light)]">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[var(--text)]">Total Liabilities</span>
                    <span className="font-bold text-red-500">{formatCurrency(balanceSheet.totalLiabilities, sym)}</span>
                  </div>
                </Card>
                <Card className="bg-[var(--primary)] text-white">
                  <div className="flex justify-between">
                    <span className="font-semibold">Net Worth</span>
                    <span className="font-bold text-lg">{formatCurrency(balanceSheet.netWorth, sym)}</span>
                  </div>
                </Card>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
