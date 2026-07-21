import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  HiPlus, HiPencil, HiTrash, HiEye, HiArrowPath, HiCalculator,
  HiMagnifyingGlass, HiChevronLeft, HiChevronRight,
} from 'react-icons/hi2'
import { accountApi } from '@/app/api/accountApi'
import { budgetApi } from '@/app/api/budgetApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCurrency, ACCOUNT_CATEGORY_LABELS } from '@/utils/format'
import { cn } from '@/utils/cn'
import type { FinancialAccountResponse } from '@/types/account'
import type { BudgetResponse } from '@/types/budget'
import { AccountFormModal } from './AccountFormModal'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

const CATEGORY_BADGE: Record<number, 'success' | 'error' | 'info' | 'primary' | 'warning'> = {
  0: 'success',
  1: 'error',
  2: 'info',
  3: 'primary',
  4: 'warning',
}

const now = new Date()
const ITEMS_PER_PAGE = 15

interface AccountRowProps {
  index: number
  account: FinancialAccountResponse
  budget: BudgetResponse | undefined
  onEdit: (a: FinancialAccountResponse) => void
  onDelete: (a: FinancialAccountResponse) => void
  onToggleActive: (a: FinancialAccountResponse) => void
  toggling: boolean
}

function AccountRow({ index, account, budget, onEdit, onDelete, onToggleActive, toggling }: AccountRowProps) {
  const navigate = useNavigate()
  const sym = account.currencySymbol ?? '$'

  return (
    <tr className="border-b border-[var(--border)] hover:bg-[var(--background-light)]/40 transition-colors">
      <td className="px-4 py-2.5 text-sm text-[var(--text-muted)] text-center">{index}</td>
      <td className="px-4 py-2.5">
        <p className="text-sm font-medium text-[var(--text)]">{account.name}</p>
      </td>
      <td className="px-4 py-2.5 text-sm text-[var(--text-secondary)] max-w-[180px] truncate">
        {account.description ?? '-'}
      </td>
      <td className="px-4 py-2.5">
        <Badge variant={CATEGORY_BADGE[account.accountCategory]}>
          {ACCOUNT_CATEGORY_LABELS[account.accountCategory]}
        </Badge>
      </td>
      <td className="px-4 py-2.5 text-right text-sm font-medium text-[var(--text)]">
        {budget ? formatCurrency(budget.budgetAmount, sym) : '-'}
      </td>
      <td className="px-4 py-2.5 text-right">
        {budget ? (
          <div>
            <span
              className={cn(
                'text-sm font-medium',
                budget.actualSpending > budget.budgetAmount ? 'text-[var(--error)]' : 'text-[var(--text)]',
              )}
            >
              {formatCurrency(budget.actualSpending, sym)}
            </span>
            {budget.actualSpending > budget.budgetAmount && (
              <span className="text-xs text-[var(--error)] block">Over budget</span>
            )}
          </div>
        ) : (
          <span className="text-sm text-[var(--text-muted)]">-</span>
        )}
      </td>
      <td className="px-4 py-2.5 text-right">
        <span className="text-sm font-medium text-[var(--text)]">
          {formatCurrency(account.openingBalance, sym)}
        </span>
      </td>
      <td className="px-4 py-2.5 text-right">
        <span
          className={cn(
            'text-sm font-bold',
            account.isLiabilityType ? 'text-[var(--error)]' : 'text-[var(--primary)]',
          )}
        >
          {formatCurrency(account.currentBalance, sym)}
        </span>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-1">
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-blue-50 hover:text-blue-600 transition-colors"
            onClick={() => navigate(`/accounts/${account.id}/ledger`)}
            title="View Ledger"
          >
            <HiEye size={16} />
          </button>
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-amber-50 hover:text-amber-600 transition-colors"
            onClick={() => onEdit(account)}
            title="Edit Account"
          >
            <HiPencil size={16} />
          </button>
          <button
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center transition-colors text-sm',
              account.isActive 
                ? 'text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500' 
                : 'text-[var(--text-muted)] hover:bg-green-50 hover:text-green-600',
            )}
            onClick={() => onToggleActive(account)}
            disabled={toggling}
            title={account.isActive ? 'Mark as Inactive' : 'Mark as Active'}
          >
            {account.isActive ? '🟢' : '🔴'}
          </button>
          {account.isCustom ? (
            <button
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500 transition-colors"
              onClick={() => onDelete(account)}
              title="Delete Account"
            >
              <HiTrash size={16} />
            </button>
          ) : (
            <span className="w-8" />
          )}
        </div>
      </td>
    </tr>
  )
}

export function AccountsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FinancialAccountResponse | null>(null)
  const [deleting, setDeleting] = useState<FinancialAccountResponse | null>(null)
  const [search, setSearch] = useState('')
  const [categoryFilters, setCategoryFilters] = useState<Set<number>>(new Set())
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)

  const { data: accounts = [], isLoading: accountsLoading } = useQuery({
    queryKey: QUERY_KEYS.accounts,
    queryFn: accountApi.list,
  })

  useQuery({
    queryKey: QUERY_KEYS.accountHierarchy,
    queryFn: accountApi.hierarchy,
  })

  const { data: budgets = [] } = useQuery({
    queryKey: [...QUERY_KEYS.budgets, now.getFullYear(), now.getMonth() + 1],
    queryFn: () => budgetApi.list(now.getFullYear(), now.getMonth() + 1),
  })

  const budgetByAccountId = useMemo(
    () => Object.fromEntries(budgets.map((b) => [b.accountId, b])),
    [budgets],
  )

  const deleteMutation = useMutation({
    mutationFn: (id: string) => accountApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] })
      toast.success('Account deleted')
      setDeleting(null)
    },
    onError: () => {
      toast.error('Failed to delete account')
    },
  })

  const toggleActiveMutation = useMutation({
    mutationFn: (account: FinancialAccountResponse) => {
      const next = !account.isActive
      setTogglingId(account.id)
      return accountApi.update(account.id, { isActive: next })
    },
    onSuccess: (_result, account) => {
      qc.invalidateQueries({ queryKey: ['accounts'] })
      const next = !account.isActive
      toast.success(`"${account.name}" ${next ? 'activated' : 'deactivated'}`)
      setTogglingId(null)
    },
    onError: () => {
      toast.error('Failed to update account status')
      setTogglingId(null)
    },
  })

  const recalculateAllMutation = useMutation({
    mutationFn: () => accountApi.recalculateAll(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] })
      toast.success('All account balances recalculated from ledger')
    },
    onError: () => {
      toast.error('Recalculation failed')
    },
  })

  const categories = useMemo(
    () => [...new Set(accounts.map((a) => a.accountCategory))].sort(),
    [accounts],
  )

  const toggleCategory = (cat: number) => {
    const newFilters = new Set(categoryFilters)
    if (newFilters.has(cat)) {
      newFilters.delete(cat)
    } else {
      newFilters.add(cat)
    }
    setCategoryFilters(newFilters)
    setCurrentPage(1)
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return accounts.filter((a) => {
      const matchSearch =
        !q ||
        a.name.toLowerCase().includes(q) ||
        (a.description ?? '').toLowerCase().includes(q) ||
        a.accountTypeName.toLowerCase().includes(q)
      const matchCategory = categoryFilters.size === 0 || categoryFilters.has(a.accountCategory)
      return matchSearch && matchCategory
    })
  }, [accounts, search, categoryFilters])

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    const end = start + ITEMS_PER_PAGE
    return filtered.slice(start, end)
  }, [filtered, currentPage])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)

  const totalBalance = useMemo(
    () => filtered.filter((a) => !a.isLiabilityType).reduce((s, a) => s + a.currentBalance, 0),
    [filtered],
  )

  const isLoading = accountsLoading

  return (
    <div className="min-h-screen bg-[var(--background)] p-2 sm:p-4 md:p-6 lg:p-8">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-sm text-[var(--text-muted)] mb-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="hover:text-[var(--primary)] transition-colors"
        >
          Dashboard
        </button>
        <span>/</span>
        <span className="text-[var(--text)] font-medium">Accounts</span>
      </nav>

      <div className="dark: glass-morphism p-6 rounded-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Accounts</h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              {accounts.length} accounts · {accounts.filter((a) => a.isActive).length} active
            </p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {/* Category Filters - Left */}
          <div className="flex gap-1.5 flex-wrap flex-1">
            <button
              onClick={() => {
                setCategoryFilters(new Set())
                setCurrentPage(1)
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                categoryFilters.size === 0
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
              )}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                  categoryFilters.has(cat)
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
                )}
              >
                {ACCOUNT_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          {/* Action Buttons - Middle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => qc.invalidateQueries({ queryKey: ['accounts'] })}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors flex items-center gap-1.5"
            >
              <HiArrowPath size={14} /> Refresh
            </button>
            <button
              onClick={() => recalculateAllMutation.mutate()}
              disabled={recalculateAllMutation.isPending}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <HiCalculator size={14} /> {recalculateAllMutation.isPending ? 'Recalculating...' : 'Recalculate'}
            </button>
          </div>

          {/* Search and Add - Right */}
          <div className="flex items-center gap-2 ml-auto">
            <div className="relative">
              <HiMagnifyingGlass
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
              />
              <input
                type="text"
                placeholder="Search accounts..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setCurrentPage(1)
                }}
                className="w-64 pl-8 pr-3 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-white text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
              />
            </div>
            <button
              onClick={() => { setEditing(null); setFormOpen(true) }}
              className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5"
            >
              <HiPlus size={14} /> New Account
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-gray-50/80">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-10">#</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Account Name</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Description</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Type</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Budget</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Actual</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Opening Balance</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Balance</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-44">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={9} className="px-4 py-3">
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center">
                    <EmptyState
                      title={search || categoryFilters.size > 0 ? 'No matching accounts' : 'No accounts yet'}
                      description={
                        search || categoryFilters.size > 0
                          ? 'Try adjusting your search or filter'
                          : 'Create your first financial account to start tracking'
                      }
                      action={
                        !search && categoryFilters.size === 0
                          ? { label: 'Create Account', onClick: () => setFormOpen(true) }
                          : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginatedData.map((account, idx) => {
                  const globalIndex = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1
                  return (
                    <AccountRow
                      key={account.id}
                      index={globalIndex}
                      account={account}
                      budget={budgetByAccountId[account.id]}
                      onEdit={(a) => { setEditing(a); setFormOpen(true) }}
                      onDelete={setDeleting}
                      onToggleActive={(a) => toggleActiveMutation.mutate(a)}
                      toggling={togglingId === account.id}
                    />
                  )
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border)] bg-gray-50/80">
                <td colSpan={4} className="px-4 py-2.5 text-xs font-semibold text-[var(--text-muted)]">
                  {filtered.length} account{filtered.length !== 1 ? 's' : ''}
                  {(search || categoryFilters.size > 0) && ' (filtered)'}
                </td>
                <td className="px-4 py-2.5 text-right" colSpan={2}>
                  <span className="text-xs text-[var(--text-muted)]">Total Net Assets</span>
                </td>
                <td className="px-4 py-2.5 text-right" colSpan={2}>
                  <span className="text-sm font-bold text-[var(--primary)]">
                    {formatCurrency(totalBalance)}
                  </span>
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-[var(--border)]">
            <span className="text-sm text-[var(--text-muted)]">
              Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to{' '}
              {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} of {filtered.length} entries
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded-lg text-sm font-medium border border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <HiChevronLeft size={14} /> Previous
              </button>
              <span className="text-sm text-[var(--text)] px-3">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded-lg text-sm font-medium border border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                Next <HiChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <AccountFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null) }}
        account={editing}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Delete Account"
        description={`Are you sure you want to delete "${deleting?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  )
}