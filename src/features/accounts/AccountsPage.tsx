import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { HiPlus, HiTrash, HiEye, HiMagnifyingGlass } from 'react-icons/hi2'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { accountApi } from '@/app/api/accountApi'
import { reportApi } from '@/app/api/reportApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCurrency, ACCOUNT_TYPE_LABELS } from '@/utils/format'
import { cn } from '@/utils/cn'
import { useAuth } from '@/app/auth/AuthContext'
import type { Account } from '@/types/account'
import { AccountFormModal } from './AccountFormModal'

const TYPE_BADGE: Record<number, 'success' | 'error' | 'info' | 'primary' | 'warning'> = {
  0: 'success',
  1: 'error',
  2: 'info',
  3: 'primary',
  4: 'warning',
}

export function AccountsPage() {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState<Account | null>(null)
  const [search, setSearch] = useState('')
  const [typeFilters, setTypeFilters] = useState<Set<number>>(new Set())

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.accounts(financialProfileId!),
    queryFn: () => accountApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const { data: netWorth } = useQuery({
    queryKey: QUERY_KEYS.netWorth(financialProfileId!),
    queryFn: () => reportApi.netWorth(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const balanceByAccountId = useMemo(
    () => Object.fromEntries((netWorth?.accounts ?? []).map((a) => [a.accountId, a.balance])),
    [netWorth],
  )

  const deleteMutation = useMutation({
    mutationFn: (id: string) => accountApi.delete(financialProfileId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts', financialProfileId] })
      qc.invalidateQueries({ queryKey: ['reports', financialProfileId] })
      toast.success('Account archived')
      setDeleting(null)
    },
    onError: () => toast.error('Failed to archive account — it may be a system account'),
  })

  const types = useMemo(() => [...new Set(accounts.map((a) => a.type))].sort(), [accounts])

  const toggleType = (t: number) => {
    const next = new Set(typeFilters)
    if (next.has(t)) next.delete(t)
    else next.add(t)
    setTypeFilters(next)
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return accounts.filter((a) => {
      const matchSearch = !q || a.name.toLowerCase().includes(q) || (a.category ?? '').toLowerCase().includes(q)
      const matchType = typeFilters.size === 0 || typeFilters.has(a.type)
      return matchSearch && matchType
    })
  }, [accounts, search, typeFilters])

  const totalBalance = useMemo(
    () => filtered.filter((a) => a.type === 0).reduce((s, a) => s + (balanceByAccountId[a.id] ?? a.openingBalance), 0),
    [filtered, balanceByAccountId],
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">Accounts</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            {accounts.length} account{accounts.length !== 1 ? 's' : ''} · {netWorth?.baseCurrency ?? 'USD'}
          </p>
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5"
        >
          <HiPlus size={14} /> New Account
        </button>
      </div>

      <div className="glass-morphism p-6 rounded-xl bg-white">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex gap-1.5 flex-wrap flex-1">
            <button
              onClick={() => setTypeFilters(new Set())}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                typeFilters.size === 0 ? 'bg-[var(--primary)] text-white' : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
              )}
            >
              All
            </button>
            {types.map((t) => (
              <button
                key={t}
                onClick={() => toggleType(t)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                  typeFilters.has(t) ? 'bg-[var(--primary)] text-white' : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
                )}
              >
                {ACCOUNT_TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          <div className="relative ml-auto">
            <HiMagnifyingGlass size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            <input
              type="text"
              placeholder="Search accounts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 pl-8 pr-3 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-white text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-gray-50/80">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Account Name</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Category</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Type</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Opening Balance</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Current Balance</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-24">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(4)].map((_, i) => (
                  <tr key={i}><td colSpan={6} className="px-4 py-3"><Skeleton className="h-8 w-full" /></td></tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <EmptyState
                      title={search || typeFilters.size > 0 ? 'No matching accounts' : 'No accounts yet'}
                      description={search || typeFilters.size > 0 ? 'Try adjusting your search or filter' : 'Create your first account to start tracking'}
                      action={!search && typeFilters.size === 0 ? { label: 'Create Account', onClick: () => setFormOpen(true) } : undefined}
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((account) => {
                  const balance = balanceByAccountId[account.id] ?? account.openingBalance
                  return (
                    <tr key={account.id} className="border-b border-[var(--border)] hover:bg-[var(--background-light)]/40 transition-colors">
                      <td className="px-4 py-2.5">
                        <p className="text-sm font-medium text-[var(--text)]">{account.name}</p>
                        {account.isSystem && <span className="text-[10px] text-[var(--text-muted)]">System account</span>}
                      </td>
                      <td className="px-4 py-2.5 text-sm text-[var(--text-secondary)]">{account.category ?? '-'}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant={TYPE_BADGE[account.type]}>{ACCOUNT_TYPE_LABELS[account.type]}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right text-sm text-[var(--text-secondary)]">
                        {formatCurrency(account.openingBalance)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span className={cn('text-sm font-bold', account.type === 1 ? 'text-[var(--error)]' : 'text-[var(--primary)]')}>
                          {formatCurrency(balance)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-blue-50 hover:text-blue-600 transition-colors"
                            onClick={() => navigate(`/accounts/${account.id}/ledger`)}
                            title="View Ledger"
                          >
                            <HiEye size={16} />
                          </button>
                          {!account.isSystem && (
                            <button
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500 transition-colors"
                              onClick={() => setDeleting(account)}
                              title="Archive Account"
                            >
                              <HiTrash size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-[var(--border)] bg-gray-50/80">
                  <td colSpan={4} className="px-4 py-2.5 text-xs font-semibold text-[var(--text-muted)]">
                    {filtered.length} account{filtered.length !== 1 ? 's' : ''}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="text-sm font-bold text-[var(--primary)]">{formatCurrency(totalBalance)}</span>
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      <AccountFormModal open={formOpen} onClose={() => setFormOpen(false)} />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Archive Account"
        description={`Archive "${deleting?.name}"? It will no longer appear in active lists, but its history is preserved.`}
        confirmLabel="Archive"
      />
    </div>
  )
}
