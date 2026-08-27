import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { HiPlus, HiTrash, HiChartPie, HiBanknotes } from 'react-icons/hi2'
import toast from 'react-hot-toast'
import { budgetApi } from '@/app/api/budgetApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useAuth } from '@/app/auth/AuthContext'
import { formatCurrency } from '@/utils/format'
import { cn } from '@/utils/cn'
import { debug } from '@/utils/debug'
import { BudgetFormModal } from './BudgetFormModal'
import { BudgetFundModal } from './BudgetFundModal'
import type { BudgetStatus } from '@/types/budget'

export function BudgetsPage() {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [funding, setFunding] = useState<BudgetStatus | null>(null)
  const [deleting, setDeleting] = useState<BudgetStatus | null>(null)

  const { data: statuses = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.budgetStatuses(financialProfileId!),
    queryFn: () => budgetApi.statuses(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts(financialProfileId!),
    queryFn: () => accountApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })
  const accountName = Object.fromEntries(accounts.map((a) => [a.id, a.name]))

  const deleteMutation = useMutation({
    mutationFn: (id: string) => budgetApi.delete(financialProfileId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.budgets(financialProfileId!) })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.budgetStatuses(financialProfileId!) })
      toast.success('Budget deleted')
      debug.success('Budgets', 'Budget deleted')
      setDeleting(null)
    },
    onError: (err) => {
      toast.error('Failed to delete budget')
      debug.error('Budgets', 'Budget deletion failed', err)
    },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">Budgets</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">Monthly spending limits, tracked automatically from your expenses</p>
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5"
        >
          <HiPlus size={14} /> New Budget
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-36" />)}
        </div>
      ) : statuses.length === 0 ? (
        <Card>
          <EmptyState
            icon={<HiChartPie size={28} />}
            title="No budgets yet"
            description="Create a monthly budget to get notified when spending crosses the limit"
            action={{ label: 'Create Budget', onClick: () => setFormOpen(true) }}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {statuses.map((s) => (
            <Card key={s.budgetId}>
              <div className="flex items-start justify-between mb-3">
                <p className="font-semibold text-[var(--text)]">{s.name}</p>
                <div className="flex items-center gap-2">
                  <Badge variant={s.isBreached ? 'error' : s.percentUsed >= 80 ? 'warning' : 'success'}>
                    {Math.round(s.percentUsed)}%
                  </Badge>
                  <button
                    onClick={() => setDeleting(s)}
                    className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500 transition-colors"
                    aria-label="Delete budget"
                  >
                    <HiTrash size={13} />
                  </button>
                </div>
              </div>

              <div className="mb-1 flex justify-between text-sm">
                <span className={cn('font-semibold', s.isBreached ? 'text-[var(--error)]' : 'text-[var(--text)]')}>
                  {formatCurrency(s.spent)}
                </span>
                <span className="text-[var(--text-muted)]">of {formatCurrency(s.amount)}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2 mb-3">
                <div
                  className={cn('h-2 rounded-full transition-all', s.isBreached ? 'bg-[var(--error)]' : 'bg-[var(--primary)]')}
                  style={{ width: `${Math.min(100, s.percentUsed)}%` }}
                />
              </div>
              <p className="text-xs text-[var(--text-muted)] mb-3">
                {accountName[s.accountId] ?? 'Unknown account'} · this month
              </p>

              <Button size="sm" variant="outline" onClick={() => setFunding(s)}>
                <HiBanknotes size={14} /> Fund
              </Button>
            </Card>
          ))}
        </div>
      )}

      <BudgetFormModal open={formOpen} onClose={() => setFormOpen(false)} />
      <BudgetFundModal open={!!funding} budget={funding} onClose={() => setFunding(null)} />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.budgetId)}
        loading={deleteMutation.isPending}
        title="Delete Budget"
        description={`Delete "${deleting?.name}"? It will stop tracking spending and sending breach notifications.`}
        confirmLabel="Delete"
      />
    </div>
  )
}
