import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { HiPlus, HiMagnifyingGlass, HiArrowUp, HiArrowDown, HiArrowsRightLeft } from 'react-icons/hi2'
import { transactionApi } from '@/app/api/transactionApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCurrency, formatDate, TRANSACTION_TYPE_LABELS } from '@/utils/format'
import { cn } from '@/utils/cn'
import { useAuth } from '@/app/auth/AuthContext'
import { TransactionFormModal } from './TransactionFormModal'

const TYPE_BADGE: Record<number, 'success' | 'error' | 'info' | 'warning'> = {
  0: 'success',
  1: 'error',
  2: 'info',
}

const TYPE_ICON: Record<number, React.ReactNode> = {
  0: <HiArrowUp className="text-green-600" size={16} />,
  1: <HiArrowDown className="text-red-500" size={16} />,
  2: <HiArrowsRightLeft className="text-blue-600" size={16} />,
}

export function TransactionsPage() {
  const { financialProfileId } = useAuth()
  const [formOpen, setFormOpen] = useState(false)
  const [typeFilter, setTypeFilter] = useState<number | null>(null)
  const [search, setSearch] = useState('')

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.transactions(financialProfileId!),
    queryFn: () => transactionApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts(financialProfileId!),
    queryFn: () => accountApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const accountName = useMemo(() => Object.fromEntries(accounts.map((a) => [a.id, a.name])), [accounts])

  const filtered = useMemo(() => {
    let result = transactions
    if (typeFilter !== null) result = result.filter((t) => t.type === typeFilter)
    const q = search.toLowerCase().trim()
    if (q) {
      result = result.filter(
        (t) =>
          (t.description ?? '').toLowerCase().includes(q) ||
          (t.reference ?? '').toLowerCase().includes(q),
      )
    }
    return result
  }, [transactions, typeFilter, search])

  const totalIncome = useMemo(() => transactions.filter((t) => t.type === 0).reduce((s, t) => s + t.amount, 0), [transactions])
  const totalExpense = useMemo(() => transactions.filter((t) => t.type === 1).reduce((s, t) => s + t.amount, 0), [transactions])

  const typeCounts = useMemo(() => {
    const counts: Record<number, number> = { 0: 0, 1: 0, 2: 0 }
    transactions.forEach((t) => { if (t.type <= 2) counts[t.type] = (counts[t.type] || 0) + 1 })
    return counts
  }, [transactions])

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">Transactions</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">{transactions.length} total transactions</p>
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5"
        >
          <HiPlus size={14} /> New Transaction
        </button>
      </div>

      <div className="glass-morphism p-6 rounded-xl bg-white">
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">Total Income</p>
            <p className="text-xl font-bold text-green-600">{formatCurrency(totalIncome)}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">Total Expenses</p>
            <p className="text-xl font-bold text-red-500">{formatCurrency(totalExpense)}</p>
          </div>
          <div className={cn('rounded-lg p-4', totalIncome - totalExpense >= 0 ? 'bg-blue-50' : 'bg-amber-50')}>
            <p className="text-xs text-[var(--text-muted)] mb-1">Net</p>
            <p className={cn('text-xl font-bold', totalIncome - totalExpense >= 0 ? 'text-blue-600' : 'text-amber-600')}>
              {formatCurrency(totalIncome - totalExpense)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex gap-1.5 flex-wrap flex-1">
            <button
              onClick={() => setTypeFilter(null)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-medium transition-colors', typeFilter === null ? 'bg-[var(--primary)] text-white' : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]')}
            >
              All ({transactions.length})
            </button>
            {[0, 1, 2].map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(type === typeFilter ? null : type)}
                className={cn('px-3 py-1.5 rounded-lg text-xs font-medium transition-colors', typeFilter === type ? 'bg-[var(--primary)] text-white' : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]')}
              >
                {TRANSACTION_TYPE_LABELS[type]} ({typeCounts[type] || 0})
              </button>
            ))}
          </div>

          <div className="relative ml-auto">
            <HiMagnifyingGlass size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            <input
              type="text"
              placeholder="Search transactions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 pl-8 pr-3 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-white text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-gray-50/80">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Description</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Accounts</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Type</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Date</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Amount</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(5)].map((_, i) => <tr key={i}><td colSpan={5} className="px-4 py-3"><Skeleton className="h-8 w-full" /></td></tr>)
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <EmptyState
                      title={search || typeFilter !== null ? 'No matching transactions' : 'No transactions yet'}
                      description={search || typeFilter !== null ? 'Try adjusting your search or filter' : 'Record your first income or expense'}
                      action={!search && typeFilter === null ? { label: 'Add Transaction', onClick: () => setFormOpen(true) } : undefined}
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const isIncome = t.type === 0
                  const isExpense = t.type === 1
                  return (
                    <tr key={t.id} className="border-b border-[var(--border)] hover:bg-[var(--background-light)]/40 transition-colors">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', isIncome ? 'bg-green-50' : isExpense ? 'bg-red-50' : 'bg-blue-50')}>
                            {TYPE_ICON[t.type] ?? TYPE_ICON[2]}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[var(--text)]">{t.description ?? TRANSACTION_TYPE_LABELS[t.type]}</p>
                            {t.reference && <span className="text-xs text-[var(--text-muted)]">Ref: {t.reference}</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--text-secondary)]">
                        {accountName[t.creditAccountId] ?? '—'} → {accountName[t.debitAccountId] ?? '—'}
                      </td>
                      <td className="px-4 py-2.5"><Badge variant={TYPE_BADGE[t.type] ?? 'info'}>{TRANSACTION_TYPE_LABELS[t.type]}</Badge></td>
                      <td className="px-4 py-2.5 text-sm text-[var(--text-secondary)]">{formatDate(t.date)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <span className={cn('text-sm font-bold', isIncome ? 'text-green-600' : isExpense ? 'text-red-500' : 'text-[var(--text)]')}>
                          {isIncome ? '+' : isExpense ? '-' : ''}{formatCurrency(t.amount)}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TransactionFormModal open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  )
}
