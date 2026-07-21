import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  HiPlus, HiTrash, HiPencil, HiEye, 
  HiChevronLeft, HiChevronRight, HiMagnifyingGlass 
} from 'react-icons/hi2'
import { budgetApi } from '@/app/api/budgetApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCurrency, formatPercent } from '@/utils/format'
import { cn } from '@/utils/cn'
import toast from 'react-hot-toast'
import { BudgetFormModal } from './BudgetFormModal'
import type { BudgetResponse } from '@/types/budget'
import { debug } from '@/utils/debug'
import { useNavigate } from 'react-router-dom'

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

const ITEMS_PER_PAGE = 20

interface BudgetRowProps {
  index: number
  budget: BudgetResponse
  onEdit: (b: BudgetResponse) => void
  onDelete: (b: BudgetResponse) => void
}

function BudgetRow({ index, budget, onEdit, onDelete }: BudgetRowProps) {
  const pct = formatPercent(budget.actualSpending, budget.budgetAmount)
  const over = budget.actualSpending > budget.budgetAmount
  const monthName = budget.month ? MONTHS[budget.month - 1] : 'Annual'

  return (
    <tr className="border-b border-[var(--border)] hover:bg-[var(--background-light)]/40 transition-colors">
      <td className="px-4 py-2.5 text-sm text-[var(--text-muted)] text-center">{index}</td>
      <td className="px-4 py-2.5">
        <p className="text-sm font-medium text-[var(--text)]">{budget.accountName}</p>
      </td>
      <td className="px-4 py-2.5 text-sm text-[var(--text-secondary)]">
        {monthName} {budget.year}
      </td>
      <td className="px-4 py-2.5 text-right text-sm font-medium text-[var(--text)]">
        {formatCurrency(budget.budgetAmount)}
      </td>
      <td className="px-4 py-2.5 text-right">
        <span className={cn(
          'text-sm font-medium',
          over ? 'text-[var(--error)]' : 'text-[var(--text)]'
        )}>
          {formatCurrency(budget.actualSpending)}
        </span>
      </td>
      <td className="px-4 py-2.5 text-right">
        <div className="flex items-center justify-end gap-2">
          <span className="text-sm font-medium text-[var(--text)]">
            {formatCurrency(budget.remainingAmount)}
          </span>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-[60px]">
            <div className="w-full bg-gray-100 rounded-full h-1.5">
              <div
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  over ? 'bg-[var(--error)]' : pct > 75 ? 'bg-[var(--warning)]' : 'bg-[var(--primary)]',
                )}
                style={{ width: `${Math.min(100, pct)}%` }}
              />
            </div>
          </div>
          <span className={cn(
            'text-xs font-medium whitespace-nowrap',
            over ? 'text-[var(--error)]' : pct > 75 ? 'text-[var(--warning)]' : 'text-[var(--primary)]'
          )}>
            {pct}%
          </span>
        </div>
      </td>
      <td className="px-4 py-2.5">
        {over && (
          <Badge variant="error" className="text-xs">
            Over by {formatCurrency(Math.abs(budget.variance))}
          </Badge>
        )}
        {!over && budget.remainingAmount < budget.budgetAmount * 0.25 && (
          <Badge variant="warning" className="text-xs">
            Near limit
          </Badge>
        )}
        {!over && budget.remainingAmount >= budget.budgetAmount * 0.25 && (
          <Badge variant="success" className="text-xs">
            On track
          </Badge>
        )}
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-1">
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-blue-50 hover:text-blue-600 transition-colors"
            title="View Details"
          >
            <HiEye size={16} />
          </button>
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-amber-50 hover:text-amber-600 transition-colors"
            onClick={() => onEdit(budget)}
            title="Edit Budget"
          >
            <HiPencil size={16} />
          </button>
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500 transition-colors"
            onClick={() => onDelete(budget)}
            title="Delete Budget"
          >
            <HiTrash size={16} />
          </button>
        </div>
      </td>
    </tr>
  )
}

export function BudgetsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<BudgetResponse | null>(null)
  const [deleting, setDeleting] = useState<BudgetResponse | null>(null)
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  const { data: budgets = [], isLoading } = useQuery({
    queryKey: [...QUERY_KEYS.budgets, year, month],
    queryFn: () => budgetApi.list(year, month),
  })

  const { data: summary } = useQuery({
    queryKey: [...QUERY_KEYS.budgetSummary, year, month],
    queryFn: () => budgetApi.summary(year, month),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      debug.action('Budgets', `Delete budget: "${deleting?.accountName}"`, { id })
      return budgetApi.delete(id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] })
      toast.success('Budget deleted')
      debug.success('Budgets', 'Budget deleted', { id: deleting?.id, account: deleting?.accountName })
      setDeleting(null)
    },
    onError: (err) => {
      toast.error('Failed to delete budget')
      debug.error('Budgets', 'Failed to delete budget', err)
    },
  })

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return budgets
    return budgets.filter((b) => 
      b.accountName.toLowerCase().includes(q) ||
      (b.month ? MONTHS[b.month - 1].toLowerCase().includes(q) : 'annual'.includes(q)) ||
      b.year.toString().includes(q)
    )
  }, [budgets, search])

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    const end = start + ITEMS_PER_PAGE
    return filtered.slice(start, end)
  }, [filtered, currentPage])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)

  const totalBudgeted = useMemo(
    () => filtered.reduce((sum, b) => sum + b.budgetAmount, 0),
    [filtered]
  )

  const totalSpent = useMemo(
    () => filtered.reduce((sum, b) => sum + b.actualSpending, 0),
    [filtered]
  )

  const totalRemaining = totalBudgeted - totalSpent

  return (
    <div className="min-h-screen bg-[var(--background)] p-6">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-sm text-[var(--text-muted)] mb-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="hover:text-[var(--primary)] transition-colors"
        >
          Dashboard
        </button>
        <span>/</span>
        <span className="text-[var(--text)] font-medium">Budgets</span>
      </nav>

      <div className="glass-morphism p-6 rounded-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Budgets</h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Set and track your spending targets
            </p>
          </div>
        </div>

        {/* Period selector and Summary */}
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            <select
              value={year}
              onChange={(e) => {
                setYear(+e.target.value)
                setCurrentPage(1)
              }}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-sm bg-white text-[var(--text)]"
            >
              {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <div className="flex gap-1 flex-wrap">
              {MONTHS.map((m, i) => (
                <button
                  key={m}
                  onClick={() => {
                    setMonth(i + 1)
                    setCurrentPage(1)
                  }}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-medium transition-colors',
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

          {/* Summary Cards */}
          {summary && (
            <div className="flex items-center gap-4 ml-auto">
              <div className="text-right">
                <p className="text-xs text-[var(--text-muted)]">Budgeted</p>
                <p className="text-sm font-bold text-[var(--text)]">{formatCurrency(summary.totalBudgeted)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[var(--text-muted)]">Spent</p>
                <p className="text-sm font-bold text-[var(--error)]">{formatCurrency(summary.totalSpent)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[var(--text-muted)]">Remaining</p>
                <p className={cn('text-sm font-bold', summary.totalRemaining >= 0 ? 'text-green-600' : 'text-[var(--error)]')}>
                  {formatCurrency(summary.totalRemaining)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {/* Search - Left */}
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <HiMagnifyingGlass
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
            />
            <input
              type="text"
              placeholder="Search budgets..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-white text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
            />
          </div>

          {/* Add Button - Right */}
          <Button 
            size="sm" 
            onClick={() => { setEditing(null); setFormOpen(true) }}
            className="ml-auto"
          >
            <HiPlus size={14} /> New Budget
          </Button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-gray-50/80">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-10">#</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Account Name</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Period</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Budget</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Spent</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Remaining</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Progress</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Status</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-32">Actions</th>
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
                      title={search ? 'No matching budgets' : 'No budgets for this period'}
                      description={
                        search 
                          ? 'Try adjusting your search'
                          : 'Create a budget to start tracking your spending'
                      }
                      action={
                        !search
                          ? { label: 'Create Budget', onClick: () => setFormOpen(true) }
                          : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginatedData.map((budget, idx) => {
                  const globalIndex = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1
                  return (
                    <BudgetRow
                      key={budget.id}
                      index={globalIndex}
                      budget={budget}
                      onEdit={(b) => { setEditing(b); setFormOpen(true) }}
                      onDelete={setDeleting}
                    />
                  )
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border)] bg-gray-50/80">
                <td colSpan={3} className="px-4 py-2.5 text-xs font-semibold text-[var(--text-muted)]">
                  {filtered.length} budget{filtered.length !== 1 ? 's' : ''}
                  {search && ' (filtered)'}
                </td>
                <td className="px-4 py-2.5 text-right text-sm font-bold text-[var(--text)]">
                  {formatCurrency(totalBudgeted)}
                </td>
                <td className="px-4 py-2.5 text-right text-sm font-bold text-[var(--error)]">
                  {formatCurrency(totalSpent)}
                </td>
                <td className="px-4 py-2.5 text-right text-sm font-bold">
                  <span className={cn(totalRemaining >= 0 ? 'text-green-600' : 'text-[var(--error)]')}>
                    {formatCurrency(totalRemaining)}
                  </span>
                </td>
                <td colSpan={3} />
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

      <BudgetFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null) }}
        budget={editing}
        defaultYear={year}
        defaultMonth={month}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Delete Budget"
        description={`Delete budget for "${deleting?.accountName}"?`}
        confirmLabel="Delete"
      />
    </div>
  )
}