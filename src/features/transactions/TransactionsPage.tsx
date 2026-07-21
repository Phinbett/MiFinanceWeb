import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  HiPlus, HiTrash, HiPencil, HiEye,
  HiChevronLeft, HiChevronRight, HiMagnifyingGlass,
  HiArrowUp, HiArrowDown, HiArrowsRightLeft
} from 'react-icons/hi2'
import { transactionApi } from '@/app/api/transactionApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCurrency, formatDate, TRANSACTION_TYPE_LABELS } from '@/utils/format'
import type { TransactionResponse } from '@/types/transaction'
import { TransactionFormModal } from './TransactionFormModal'
import { TransactionEditModal } from './TransactionEditModal'
import toast from 'react-hot-toast'
import { cn } from '@/utils/cn'
import { debug } from '@/utils/debug'
import { useNavigate } from 'react-router-dom'

const TYPE_BADGE: Record<number, 'success' | 'error' | 'info' | 'warning'> = {
  0: 'success',
  1: 'error',
  2: 'info',
  3: 'warning',
}

const TYPE_ICON: Record<number, React.ReactNode> = {
  0: <HiArrowUp className="text-green-600" size={16} />,
  1: <HiArrowDown className="text-red-500" size={16} />,
  2: <HiArrowsRightLeft className="text-blue-600" size={16} />,
  3: <HiArrowsRightLeft className="text-amber-600" size={16} />,
}

const ITEMS_PER_PAGE = 20

interface TransactionRowProps {
  index: number
  transaction: TransactionResponse
  onEdit: (t: TransactionResponse) => void
  onDelete: (t: TransactionResponse) => void
}

function TransactionRow({ index, transaction, onEdit, onDelete }: TransactionRowProps) {
  const totalAmount = transaction.entries.reduce((s, e) => s + e.amount, 0)
  const isIncome = transaction.transactionType === 0
  const isExpense = transaction.transactionType === 1
  
  // Get the first account name for display
  //const primaryAccount = transaction.entries[0]?.account?.name ?? '—'
  const hasMultipleEntries = transaction.entries.length > 1

  return (
    <tr className="border-b border-[var(--border)] hover:bg-[var(--background-light)]/40 transition-colors group">
      <td className="px-4 py-2.5 text-sm text-[var(--text-muted)] text-center">{index}</td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className={cn(
            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
            isIncome ? 'bg-green-50' : isExpense ? 'bg-red-50' : 'bg-blue-50'
          )}>
            {TYPE_ICON[transaction.transactionType]}
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--text)]">{transaction.description}</p>
            {transaction.referenceNumber && (
              <span className="text-xs text-[var(--text-muted)]">Ref: {transaction.referenceNumber}</span>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5 text-sm text-[var(--text-secondary)]">
        {/* {primaryAccount} */}
        {hasMultipleEntries && (
          <span className="text-xs text-[var(--text-muted)] block">+ {transaction.entries.length - 1} more</span>
        )}
      </td>
      <td className="px-4 py-2.5">
        <Badge variant={TYPE_BADGE[transaction.transactionType]}>
          {TRANSACTION_TYPE_LABELS[transaction.transactionType]}
        </Badge>
      </td>
      <td className="px-4 py-2.5 text-sm text-[var(--text-secondary)]">
        {formatDate(transaction.transactionDate)}
      </td>
      <td className="px-4 py-2.5 text-right">
        <span className={cn(
          'text-sm font-bold',
          isIncome ? 'text-green-600' : isExpense ? 'text-red-500' : 'text-[var(--text)]'
        )}>
          {isIncome ? '+' : isExpense ? '-' : ''}
          {formatCurrency(totalAmount)}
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
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-amber-50 hover:text-amber-600 transition-colors"
            onClick={() => onEdit(transaction)}
            title="Edit Transaction"
          >
            <HiPencil size={16} />
          </button>
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500 transition-colors"
            onClick={() => onDelete(transaction)}
            title="Delete Transaction"
          >
            <HiTrash size={16} />
          </button>
        </div>
      </td>
    </tr>
  )
}

export function TransactionsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<TransactionResponse | null>(null)
  const [deleting, setDeleting] = useState<TransactionResponse | null>(null)
  const [typeFilter, setTypeFilter] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.transactions,
    queryFn: transactionApi.list,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      debug.action('Transactions', `Delete transaction: "${deleting?.description}"`, { id })
      return transactionApi.delete(id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Transaction deleted and balances reversed')
      debug.success('Transactions', 'Transaction deleted — balance effects reversed', { id: deleting?.id })
      setDeleting(null)
    },
    onError: (err) => {
      toast.error('Failed to delete transaction')
      debug.error('Transactions', 'Failed to delete transaction', err)
    },
  })

  const filtered = useMemo(() => {
    let result = transactions
    
    // Apply type filter
    if (typeFilter !== null) {
      result = result.filter((t) => t.transactionType === typeFilter)
    }
    
    // Apply search
    const q = search.toLowerCase().trim()
    if (q) {
      result = result.filter((t) => 
        t.description.toLowerCase().includes(q) ||
        //t.entries.some(e => (e.account?.name ?? '').toLowerCase().includes(q)) ||
        (t.referenceNumber && t.referenceNumber.toLowerCase().includes(q))
      )
    }
    
    return result
  }, [transactions, typeFilter, search])

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    const end = start + ITEMS_PER_PAGE
    return filtered.slice(start, end)
  }, [filtered, currentPage])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)

  const totalIncome = useMemo(
    () => filtered.filter(t => t.transactionType === 0).reduce((sum, t) => {
      const amount = t.entries.reduce((s, e) => s + e.amount, 0)
      return sum + amount
    }, 0),
    [filtered]
  )

  const totalExpense = useMemo(
    () => filtered.filter(t => t.transactionType === 1).reduce((sum, t) => {
      const amount = t.entries.reduce((s, e) => s + e.amount, 0)
      return sum + amount
    }, 0),
    [filtered]
  )

  const typeCounts = useMemo(() => {
    const counts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 }
    transactions.forEach(t => {
      counts[t.transactionType] = (counts[t.transactionType] || 0) + 1
    })
    return counts
  }, [transactions])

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
        <span className="text-[var(--text)] font-medium">Transactions</span>
      </nav>

      <div className="glass-morphism p-6 rounded-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Transactions</h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              {transactions.length} total transactions
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">Total Income</p>
            <p className="text-xl font-bold text-green-600">{formatCurrency(totalIncome)}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">Total Expenses</p>
            <p className="text-xl font-bold text-red-500">{formatCurrency(totalExpense)}</p>
          </div>
          <div className={cn(
            'rounded-lg p-4',
            totalIncome - totalExpense >= 0 ? 'bg-blue-50' : 'bg-amber-50'
          )}>
            <p className="text-xs text-[var(--text-muted)] mb-1">Net</p>
            <p className={cn(
              'text-xl font-bold',
              totalIncome - totalExpense >= 0 ? 'text-blue-600' : 'text-amber-600'
            )}>
              {formatCurrency(totalIncome - totalExpense)}
            </p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {/* Type Filters - Left */}
          <div className="flex gap-1.5 flex-wrap flex-1">
            <button
              onClick={() => {
                setTypeFilter(null)
                setCurrentPage(1)
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                typeFilter === null
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
              )}
            >
              All ({transactions.length})
            </button>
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
                placeholder="Search transactions..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setCurrentPage(1)
                }}
                className="w-64 pl-8 pr-3 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-white text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
              />
            </div>
            <button
              onClick={() => setFormOpen(true)}
              className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5"
            >
              <HiPlus size={14} /> New Transaction
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-gray-50/80">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-10">#</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Description</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Account</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Type</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Date</th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Amount</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-32">Actions</th>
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
                      title={search || typeFilter !== null ? 'No matching transactions' : 'No transactions yet'}
                      description={
                        search || typeFilter !== null
                          ? 'Try adjusting your search or filter'
                          : 'Record your financial activity to see it here'
                      }
                      action={
                        !search && typeFilter === null
                          ? { label: 'Add Transaction', onClick: () => setFormOpen(true) }
                          : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginatedData.map((transaction, idx) => {
                  const globalIndex = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1
                  return (
                    <TransactionRow
                      key={transaction.id}
                      index={globalIndex}
                      transaction={transaction}
                      onEdit={(t) => setEditing(t)}
                      onDelete={setDeleting}
                    />
                  )
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border)] bg-gray-50/80">
                <td colSpan={4} className="px-4 py-2.5 text-xs font-semibold text-[var(--text-muted)]">
                  {filtered.length} transaction{filtered.length !== 1 ? 's' : ''}
                  {(search || typeFilter !== null) && ' (filtered)'}
                </td>
                <td className="px-4 py-2.5 text-right text-xs font-semibold text-[var(--text-muted)]">
                  Total
                </td>
                <td className="px-4 py-2.5 text-right">
                  <span className="text-sm font-bold text-[var(--text)]">
                    {formatCurrency(totalIncome - totalExpense)}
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

      <TransactionFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
      />

      <TransactionEditModal
        open={!!editing}
        transaction={editing}
        onClose={() => setEditing(null)}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Delete Transaction"
        description={`Delete "${deleting?.description}"? All balance effects will be reversed atomically.`}
        confirmLabel="Delete"
      />
    </div>
  )
}