import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  HiPlus, HiTrash, HiPencil, HiPause, HiPlay, HiEye,
  HiChevronLeft, HiChevronRight, HiMagnifyingGlass,
  HiCalendar, HiClock
} from 'react-icons/hi2'
import { recurringApi } from '@/app/api/recurringApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCurrency, formatDate, TRANSACTION_TYPE_LABELS, FREQUENCY_LABELS } from '@/utils/format'
import toast from 'react-hot-toast'
import type { RecurringTransactionResponse } from '@/types/recurring'
import { RecurringFormModal } from './RecurringFormModal'
import { debug } from '@/utils/debug'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/utils/cn'

const ITEMS_PER_PAGE = 20

const TYPE_BADGE: Record<number, 'success' | 'error' | 'info' | 'warning'> = {
  0: 'success',
  1: 'error',
  2: 'info',
  3: 'warning',
}

const FREQUENCY_BADGE: Record<number, 'primary' | 'warning' | 'info' | 'success' | 'default'> = {
  0: 'primary',
  1: 'warning',
  2: 'info',
  3: 'success',
  4: 'default',
}

interface RecurringRowProps {
  index: number
  item: RecurringTransactionResponse
  onEdit: (item: RecurringTransactionResponse) => void
  onDelete: (item: RecurringTransactionResponse) => void
  onToggle: (id: string, isActive: boolean) => void
  toggling: string | null
}

function RecurringRow({ index, item, onEdit, onDelete, onToggle, toggling }: RecurringRowProps) {
  const isIncome = item.transactionType === 0
  const isTransfer = item.transactionType === 2 || item.transactionType === 3
  const isPaused = !item.isActive

  return (
    <tr className={cn(
      'border-b border-[var(--border)] hover:bg-[var(--background-light)]/40 transition-colors',
      isPaused && 'opacity-50'
    )}>
      <td className="px-4 py-2.5 text-sm text-[var(--text-muted)] text-center">{index}</td>
      <td className="px-4 py-2.5">
        <div>
          <p className="text-sm font-medium text-[var(--text)]">{item.description}</p>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={FREQUENCY_BADGE[item.frequencyType]}>
              {FREQUENCY_LABELS[item.frequencyType]}
              {item.interval > 1 && ` ×${item.interval}`}
            </Badge>
            <span className="text-xs text-[var(--text-muted)] flex items-center gap-1">
              <HiClock size={12} />
              Every {item.interval} {FREQUENCY_LABELS[item.frequencyType].toLowerCase()}
              {item.interval > 1 && 's'}
            </span>
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <Badge variant={TYPE_BADGE[item.transactionType]}>
          {TRANSACTION_TYPE_LABELS[item.transactionType]}
        </Badge>
      </td>
      <td className="px-4 py-2.5">
        <div className="space-y-0.5">
          {item.sourceAccountName && (
            <p className="text-sm text-[var(--text)]">From: {item.sourceAccountName}</p>
          )}
          {item.destinationAccountName && (
            <p className="text-sm text-[var(--text)]">To: {item.destinationAccountName}</p>
          )}
          {!item.sourceAccountName && !item.destinationAccountName && (
            <span className="text-sm text-[var(--text-muted)]">-</span>
          )}
        </div>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-[var(--text)] flex items-center gap-1">
            <HiCalendar size={12} className="text-[var(--text-muted)]" />
            {formatDate(item.nextExecutionDate)}
          </span>
          <span className={cn(
            'text-xs',
            item.isActive ? 'text-green-600' : 'text-[var(--text-muted)]'
          )}>
            {item.isActive ? 'Active' : 'Paused'}
          </span>
        </div>
      </td>
      <td className="px-4 py-2.5 text-right">
        <span className={cn(
          'text-sm font-bold',
          isIncome ? 'text-green-600' : isTransfer ? 'text-blue-600' : 'text-red-500'
        )}>
          {isIncome ? '+' : isTransfer ? '' : '-'}
          {formatCurrency(item.amount)}
        </span>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-1 justify-end">
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-blue-50 hover:text-blue-600 transition-colors"
            title="View Details"
          >
            <HiEye size={16} />
          </button>
          <button
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
              isPaused
                ? 'text-[var(--text-muted)] hover:bg-green-50 hover:text-green-600'
                : 'text-[var(--text-muted)] hover:bg-amber-50 hover:text-amber-600'
            )}
            onClick={() => onToggle(item.id, !item.isActive)}
            disabled={toggling === item.id}
            title={isPaused ? 'Resume' : 'Pause'}
          >
            {isPaused ? <HiPlay size={16} /> : <HiPause size={16} />}
          </button>
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-amber-50 hover:text-amber-600 transition-colors"
            onClick={() => onEdit(item)}
            title="Edit Recurring"
          >
            <HiPencil size={16} />
          </button>
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500 transition-colors"
            onClick={() => onDelete(item)}
            title="Delete Recurring"
          >
            <HiTrash size={16} />
          </button>
        </div>
      </td>
    </tr>
  )
}

export function RecurringPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringTransactionResponse | null>(null)
  const [deleting, setDeleting] = useState<RecurringTransactionResponse | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all')
  const [typeFilter, setTypeFilter] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const { data: items = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.recurring,
    queryFn: () => recurringApi.list(),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      debug.action('Recurring', `Delete recurring transaction: "${deleting?.description}"`, { id })
      return recurringApi.delete(id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.recurring })
      toast.success('Recurring transaction deleted')
      debug.success('Recurring', 'Recurring transaction deleted', { id: deleting?.id })
      setDeleting(null)
    },
    onError: (err) => {
      toast.error('Failed to delete recurring transaction')
      debug.error('Recurring', 'Failed to delete recurring transaction', err)
    },
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => {
      const item = items.find((i) => i.id === id)
      debug.action('Recurring', `${isActive ? 'Resume' : 'Pause'} recurring: "${item?.description}"`, { id, isActive })
      setTogglingId(id)
      return recurringApi.update(id, { isActive })
    },
    onSuccess: (_result, { id, isActive }) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.recurring })
      toast.success(`Recurring ${isActive ? 'resumed' : 'paused'}`)
      debug.success('Recurring', `Recurring transaction ${isActive ? 'resumed' : 'paused'}`, { id })
      setTogglingId(null)
    },
    onError: (err) => {
      toast.error('Failed to update recurring')
      debug.error('Recurring', 'Failed to toggle recurring transaction', err)
      setTogglingId(null)
    },
  })

  const filtered = useMemo(() => {
    let result = items

    // Apply status filter
    if (statusFilter === 'active') {
      result = result.filter(item => item.isActive)
    } else if (statusFilter === 'paused') {
      result = result.filter(item => !item.isActive)
    }

    // Apply type filter
    if (typeFilter !== null) {
      result = result.filter(item => item.transactionType === typeFilter)
    }

    // Apply search
    const q = search.toLowerCase().trim()
    if (q) {
      result = result.filter(item => 
        item.description.toLowerCase().includes(q) ||
        (item.sourceAccountName && item.sourceAccountName.toLowerCase().includes(q)) ||
        (item.destinationAccountName && item.destinationAccountName.toLowerCase().includes(q))
      )
    }

    return result
  }, [items, statusFilter, typeFilter, search])

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    const end = start + ITEMS_PER_PAGE
    return filtered.slice(start, end)
  }, [filtered, currentPage])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)

  const totalActive = useMemo(
    () => items.filter(item => item.isActive).length,
    [items]
  )

  const totalPaused = useMemo(
    () => items.filter(item => !item.isActive).length,
    [items]
  )

  const totalMonthlyAmount = useMemo(
    () => items.filter(item => item.isActive).reduce((sum, item) => {
      // Approximate monthly amount based on frequency
      const frequencyType = item.frequencyType as number
      let multiplier = 1
      if (frequencyType === 1) { // Weekly
        multiplier = 4.33
      } else if (frequencyType === 2) { // Bi-weekly
        multiplier = 2.17
      } else if (frequencyType === 3) { // Monthly
        multiplier = 1
      } else if (frequencyType === 4) { // Yearly
        multiplier = 1 / 12
      }
      return sum + (item.amount * multiplier)
    }, 0),
    [items]
  )

  const typeCounts = useMemo(() => {
    const counts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 }
    items.forEach(item => {
      counts[item.transactionType] = (counts[item.transactionType] || 0) + 1
    })
    return counts
  }, [items])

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
        <span className="text-[var(--text)] font-medium">Recurring</span>
      </nav>

      <div className="glass-morphism p-6 rounded-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Recurring Transactions</h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              {items.length} total · {totalActive} active · {totalPaused} paused
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">Active Recurring</p>
            <p className="text-2xl font-bold text-green-600">{totalActive}</p>
          </div>
          <div className="bg-amber-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">Paused</p>
            <p className="text-2xl font-bold text-amber-600">{totalPaused}</p>
          </div>
          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">Monthly Cashflow</p>
            <p className={cn(
              'text-2xl font-bold',
              totalMonthlyAmount >= 0 ? 'text-blue-600' : 'text-red-500'
            )}>
              {formatCurrency(totalMonthlyAmount)}
            </p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {/* Status Filters - Left */}
          <div className="flex gap-1.5 flex-wrap">
            <button
              onClick={() => {
                setStatusFilter('all')
                setCurrentPage(1)
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                statusFilter === 'all'
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
              )}
            >
              All ({items.length})
            </button>
            <button
              onClick={() => {
                setStatusFilter('active')
                setCurrentPage(1)
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                statusFilter === 'active'
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
              )}
            >
              Active ({totalActive})
            </button>
            <button
              onClick={() => {
                setStatusFilter('paused')
                setCurrentPage(1)
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                statusFilter === 'paused'
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
              )}
            >
              Paused ({totalPaused})
            </button>
          </div>

          {/* Type Filters */}
          <div className="flex gap-1.5 flex-wrap">
            {[0, 1, 2, 3].map((type) => (
              <button
                key={type}
                onClick={() => {
                  setTypeFilter(type === typeFilter ? null : type)
                  setCurrentPage(1)
                }}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                  typeFilter === type
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
                )}
              >
                {TRANSACTION_TYPE_LABELS[type]} ({typeCounts[type] || 0})
              </button>
            ))}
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
                placeholder="Search recurring..."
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
              <HiPlus size={14} /> New Recurring
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-gray-50/80">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-10">#</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Description</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Type</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Accounts</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Next Execution</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Amount</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-44">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-4 py-3">
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <EmptyState
                      title={search || statusFilter !== 'all' || typeFilter !== null ? 'No matching recurring transactions' : 'No recurring transactions'}
                      description={
                        search || statusFilter !== 'all' || typeFilter !== null
                          ? 'Try adjusting your search or filters'
                          : 'Set up automatic recurring income or expenses'
                      }
                      action={
                        !search && statusFilter === 'all' && typeFilter === null
                          ? { label: 'Create Recurring', onClick: () => setFormOpen(true) }
                          : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginatedData.map((item, idx) => {
                  const globalIndex = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1
                  return (
                    <RecurringRow
                      key={item.id}
                      index={globalIndex}
                      item={item}
                      onEdit={(item) => { setEditing(item); setFormOpen(true) }}
                      onDelete={setDeleting}
                      onToggle={(id, isActive) => toggleMutation.mutate({ id, isActive })}
                      toggling={togglingId}
                    />
                  )
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border)] bg-gray-50/80">
                <td colSpan={4} className="px-4 py-2.5 text-xs font-semibold text-[var(--text-muted)]">
                  {filtered.length} recurring transaction{filtered.length !== 1 ? 's' : ''}
                  {(search || statusFilter !== 'all' || typeFilter !== null) && ' (filtered)'}
                </td>
                <td className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)]">
                  Total Monthly
                </td>
                <td className="px-4 py-2.5 text-right">
                  <span className={cn(
                    'text-sm font-bold',
                    totalMonthlyAmount >= 0 ? 'text-green-600' : 'text-red-500'
                  )}>
                    {formatCurrency(totalMonthlyAmount)}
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

      <RecurringFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null) }}
        item={editing}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Delete Recurring Transaction"
        description={`Delete "${deleting?.description}"?`}
        confirmLabel="Delete"
      />
    </div>
  )
}