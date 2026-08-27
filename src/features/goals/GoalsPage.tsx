import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { HiPlus, HiArrowDownCircle, HiArrowUpCircle, HiCheck, HiArchiveBox } from 'react-icons/hi2'
import toast from 'react-hot-toast'
import { financialPlanApi } from '@/app/api/financialPlanApi'
import { goalApi } from '@/app/api/goalApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'
import { formatCurrency, formatDate, FINANCIAL_PLAN_STATUS_LABELS } from '@/utils/format'
import { useAuth } from '@/app/auth/AuthContext'
import type { FinancialPlan } from '@/types/financialPlan'
import { GoalFormModal } from './GoalFormModal'
import { GoalAllocateModal } from './GoalAllocateModal'

const STATUS_BADGE: Record<number, 'default' | 'success' | 'error' | 'info' | 'warning'> = {
  0: 'default',
  1: 'info',
  2: 'success',
  3: 'error',
  4: 'default',
}

export function GoalsPage() {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [allocateTarget, setAllocateTarget] = useState<{ goal: FinancialPlan; mode: 'allocate' | 'withdraw' } | null>(null)

  const { data: plans = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.financialPlans(financialProfileId!),
    queryFn: () => financialPlanApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const goals = useMemo(() => plans.filter((p) => p.type === 0), [plans])

  const completeMutation = useMutation({
    mutationFn: (goalId: string) => goalApi.complete(financialProfileId!, goalId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['financial-plans', financialProfileId] })
      toast.success('Goal completed')
    },
    onError: () => toast.error('Failed to complete goal — is it Active?'),
  })

  const archiveMutation = useMutation({
    mutationFn: (goalId: string) => goalApi.archive(financialProfileId!, goalId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['financial-plans', financialProfileId] })
      toast.success('Goal archived')
    },
    onError: () => toast.error('Failed to archive goal — must be Completed or Cancelled first'),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">Goals</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">Savings objectives distributed within your Savings accounts</p>
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5"
        >
          <HiPlus size={14} /> New Goal
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      ) : goals.length === 0 ? (
        <Card>
          <EmptyState title="No goals yet" description="Create a savings goal to start tracking progress" action={{ label: 'Create Goal', onClick: () => setFormOpen(true) }} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((goal) => {
            const target = goal.targetAmount ?? 0
            const pct = target > 0 ? Math.min(100, Math.round((goal.currentAmount / target) * 100)) : 0
            const isActive = goal.status === 1
            const isCompleted = goal.status === 2
            return (
              <Card key={goal.id}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-[var(--text)]">{goal.name}</p>
                    {goal.endDate && <p className="text-xs text-[var(--text-muted)]">Target {formatDate(goal.endDate)}</p>}
                  </div>
                  <Badge variant={STATUS_BADGE[goal.status]}>{FINANCIAL_PLAN_STATUS_LABELS[goal.status]}</Badge>
                </div>

                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-semibold text-[var(--text)]">{formatCurrency(goal.currentAmount)}</span>
                  <span className="text-[var(--text-muted)]">of {formatCurrency(target)}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 mb-3">
                  <div className="bg-[var(--primary)] h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between mb-4">
                  <span className="text-xs text-[var(--text-muted)]">{pct}% complete</span>
                  {goal.notes && <span className="text-xs text-[var(--text-muted)] truncate max-w-[120px]">{goal.notes}</span>}
                </div>

                <div className="flex flex-wrap gap-2">
                  {isActive && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => setAllocateTarget({ goal, mode: 'allocate' })}>
                        <HiArrowDownCircle size={14} /> Allocate
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setAllocateTarget({ goal, mode: 'withdraw' })}>
                        <HiArrowUpCircle size={14} /> Withdraw
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => completeMutation.mutate(goal.id)} loading={completeMutation.isPending}>
                        <HiCheck size={14} /> Complete
                      </Button>
                    </>
                  )}
                  {(isCompleted || goal.status === 3) && (
                    <Button size="sm" variant="ghost" onClick={() => archiveMutation.mutate(goal.id)} loading={archiveMutation.isPending}>
                      <HiArchiveBox size={14} /> Archive
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <GoalFormModal open={formOpen} onClose={() => setFormOpen(false)} />
      <GoalAllocateModal
        open={!!allocateTarget}
        goal={allocateTarget?.goal ?? null}
        mode={allocateTarget?.mode ?? 'allocate'}
        onClose={() => setAllocateTarget(null)}
      />
    </div>
  )
}
