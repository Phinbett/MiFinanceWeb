import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { 
  HiPlus, HiTrash, HiPencil, HiChevronLeft, 
  HiChevronRight, HiMagnifyingGlass 
} from 'react-icons/hi2'
import { currencyApi } from '@/app/api/currencyApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import toast from 'react-hot-toast'
import { debug } from '@/utils/debug'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/utils/cn'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required').max(10, 'Max 10 chars'),
  symbol: z.string().min(1, 'Symbol is required').max(5),
})

type FormValues = z.infer<typeof schema>

const ITEMS_PER_PAGE = 20

interface CurrencyRowProps {
  index: number
  currency: any
  isSystem: boolean
  onEdit?: (currency: any) => void
  onDelete?: (currency: any) => void
}

function CurrencyRow({ index, currency, isSystem, onEdit, onDelete }: CurrencyRowProps) {
  return (
    <tr className="border-b border-[var(--border)] hover:bg-[var(--background-light)]/40 transition-colors">
      <td className="px-4 py-2.5 text-sm text-[var(--text-muted)] text-center">{index}</td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg',
            isSystem 
              ? 'bg-[var(--background-light)] text-[var(--primary)]' 
              : 'bg-[var(--primary)]/10 text-[var(--primary)]'
          )}>
            {currency.symbol}
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text)]">{currency.name}</p>
            <p className="text-xs text-[var(--text-muted)]">{currency.code}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-mono font-medium text-[var(--text)]">{currency.code}</span>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <span className="text-2xl font-bold text-[var(--text)]">{currency.symbol}</span>
      </td>
      <td className="px-4 py-2.5">
        {isSystem ? (
          <Badge variant="info">System</Badge>
        ) : (
          <Badge variant="primary">Custom</Badge>
        )}
      </td>
      <td className="px-4 py-2.5 text-sm text-[var(--text-secondary)]">
        {isSystem ? (
          <span className="text-[var(--text-muted)]">System default</span>
        ) : (
          <span>User created</span>
        )}
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-1 justify-end">
          {!isSystem && (
            <>
              <button
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-amber-50 hover:text-amber-600 transition-colors"
                onClick={() => onEdit?.(currency)}
                title="Edit Currency"
              >
                <HiPencil size={16} />
              </button>
              <button
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500 transition-colors"
                onClick={() => onDelete?.(currency)}
                title="Delete Currency"
              >
                <HiTrash size={16} />
              </button>
            </>
          )}
          {isSystem && (
            <span className="text-xs text-[var(--text-muted)] px-2">Protected</span>
          )}
        </div>
      </td>
    </tr>
  )
}

export function CurrenciesPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<any | null>(null)
  const [deleting, setDeleting] = useState<any | null>(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'system' | 'custom'>('all')
  const [currentPage, setCurrentPage] = useState(1)

  const { data: currencies = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.currencies,
    queryFn: currencyApi.list,
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const createMutation = useMutation({
    mutationFn: (data: FormValues) => {
      debug.action('Currencies', `Create currency: "${data.code}" (${data.name})`, data)
      return currencyApi.create(data)
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.currencies })
      toast.success('Currency created')
      debug.success('Currencies', 'Currency created', result)
      reset()
      setOpen(false)
      setEditing(null)
    },
    onError: (err: unknown) => {
      const code = (err as { response?: { data?: { code?: string } } }).response?.data?.code
      if (code === 'DUPLICATE_CURRENCY') {
        toast.error('A currency with this code already exists.')
        debug.error('Currencies', 'DUPLICATE_CURRENCY — code already exists for this user', err)
      } else {
        toast.error('Failed to create currency')
        debug.error('Currencies', 'Failed to create currency', err)
      }
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: FormValues }) => {
      debug.action('Currencies', `Update currency: "${data.code}"`, { id, data })
      return (currencyApi as any).update(id, data)
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.currencies })
      toast.success('Currency updated')
      debug.success('Currencies', 'Currency updated', result)
      reset()
      setOpen(false)
      setEditing(null)
    },
    onError: (err: unknown) => {
      toast.error('Failed to update currency')
      debug.error('Currencies', 'Failed to update currency', err)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      debug.action('Currencies', `Delete currency: "${deleting?.name}"`, { id })
      return (currencyApi as any).delete(id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.currencies })
      toast.success('Currency deleted')
      debug.success('Currencies', 'Currency deleted', { id: deleting?.id })
      setDeleting(null)
    },
    onError: (err) => {
      toast.error('Failed to delete currency')
      debug.error('Currencies', 'Failed to delete currency', err)
    },
  })

  const system = currencies.filter((c) => c.isSystemCurrency)
  const custom = currencies.filter((c) => !c.isSystemCurrency)

  const filtered = useMemo(() => {
    let result = currencies

    // Apply type filter
    if (typeFilter === 'system') {
      result = result.filter(c => c.isSystemCurrency)
    } else if (typeFilter === 'custom') {
      result = result.filter(c => !c.isSystemCurrency)
    }

    // Apply search
    const q = search.toLowerCase().trim()
    if (q) {
      result = result.filter(c => 
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q)
      )
    }

    return result
  }, [currencies, typeFilter, search])

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    const end = start + ITEMS_PER_PAGE
    return filtered.slice(start, end)
  }, [filtered, currentPage])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)

  const handleFormSubmit = (data: FormValues) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const openEditModal = (currency: any) => {
    setEditing(currency)
    reset({
      name: currency.name,
      code: currency.code,
      symbol: currency.symbol,
    })
    setOpen(true)
  }

  const closeModal = () => {
    setOpen(false)
    setEditing(null)
    reset()
  }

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
        <span className="text-[var(--text)] font-medium">Currencies</span>
      </nav>

      <div className="glass-morphism p-6 rounded-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Currencies</h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              {currencies.length} total · {system.length} system · {custom.length} custom
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">Total Currencies</p>
            <p className="text-2xl font-bold text-blue-600">{currencies.length}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">System Currencies</p>
            <p className="text-2xl font-bold text-green-600">{system.length}</p>
          </div>
          <div className="bg-amber-50 rounded-lg p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">Custom Currencies</p>
            <p className="text-2xl font-bold text-amber-600">{custom.length}</p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {/* Type Filters - Left */}
          <div className="flex gap-1.5 flex-wrap">
            <button
              onClick={() => {
                setTypeFilter('all')
                setCurrentPage(1)
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                typeFilter === 'all'
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
              )}
            >
              All ({currencies.length})
            </button>
            <button
              onClick={() => {
                setTypeFilter('system')
                setCurrentPage(1)
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                typeFilter === 'system'
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
              )}
            >
              System ({system.length})
            </button>
            <button
              onClick={() => {
                setTypeFilter('custom')
                setCurrentPage(1)
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                typeFilter === 'custom'
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
              )}
            >
              Custom ({custom.length})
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
                placeholder="Search currencies..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setCurrentPage(1)
                }}
                className="w-64 pl-8 pr-3 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-white text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
              />
            </div>
            <button
              onClick={() => { setEditing(null); reset(); setOpen(true) }}
              className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5"
            >
              <HiPlus size={14} /> New Currency
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-gray-50/80">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide w-10">#</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Currency</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Code</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Symbol</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Type</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">Source</th>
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
                      title={search || typeFilter !== 'all' ? 'No matching currencies' : 'No currencies'}
                      description={
                        search || typeFilter !== 'all'
                          ? 'Try adjusting your search or filters'
                          : 'Create your first custom currency'
                      }
                      action={
                        !search && typeFilter === 'all'
                          ? { label: 'Create Currency', onClick: () => setOpen(true) }
                          : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginatedData.map((currency, idx) => {
                  const globalIndex = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1
                  const isSystem = currency.isSystemCurrency
                  return (
                    <CurrencyRow
                      key={currency.id}
                      index={globalIndex}
                      currency={currency}
                      isSystem={isSystem}
                      onEdit={!isSystem ? openEditModal : undefined}
                      onDelete={!isSystem ? setDeleting : undefined}
                    />
                  )
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border)] bg-gray-50/80">
                <td colSpan={6} className="px-4 py-2.5 text-xs font-semibold text-[var(--text-muted)]">
                  {filtered.length} currency{filtered.length !== 1 ? 'ies' : ''}
                  {(search || typeFilter !== 'all') && ' (filtered)'}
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

      {/* Create/Edit Modal */}
      <Modal open={open} onClose={closeModal} title={editing ? 'Edit Currency' : 'New Currency'}>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <Input 
            label="Name" 
            placeholder="e.g. Farm Tokens" 
            error={errors.name?.message} 
            {...register('name')} 
          />
          <Input 
            label="Code" 
            placeholder="e.g. FARM" 
            error={errors.code?.message} 
            {...register('code')} 
          />
          <Input 
            label="Symbol" 
            placeholder="e.g. F" 
            error={errors.symbol?.message} 
            {...register('symbol')} 
          />
          <p className="text-xs text-[var(--text-muted)]">
            Useful for tracking non-standard units like credits, points, or tokens.
          </p>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="ghost" onClick={closeModal}>Cancel</Button>
            <Button 
              type="submit" 
              loading={isSubmitting || createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Delete Currency"
        description={`Delete "${deleting?.name}" (${deleting?.code})? This cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  )
}