import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient, useQueries } from '@tanstack/react-query'
import { HiPlus, HiBanknotes, HiReceiptPercent, HiLockClosed } from 'react-icons/hi2'
import toast from 'react-hot-toast'
import { financialPlanApi } from '@/app/api/financialPlanApi'
import { projectApi } from '@/app/api/projectApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'
import { formatCurrency, formatDate, FINANCIAL_PLAN_STATUS_LABELS } from '@/utils/format'
import { useAuth } from '@/app/auth/AuthContext'
import type { FinancialPlan } from '@/types/financialPlan'
import { ProjectFormModal } from './ProjectFormModal'
import { ProjectActionModal } from './ProjectActionModal'

const STATUS_BADGE: Record<number, 'default' | 'success' | 'error' | 'info' | 'warning'> = {
  0: 'default',
  1: 'info',
  2: 'success',
  3: 'error',
  4: 'default',
}

export function ProjectsPage() {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [actionTarget, setActionTarget] = useState<{ project: FinancialPlan; mode: 'fund' | 'expenditure' } | null>(null)

  const { data: plans = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.financialPlans(financialProfileId!),
    queryFn: () => financialPlanApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const projects = useMemo(() => plans.filter((p) => p.type === 1), [plans])

  const progressQueries = useQueries({
    queries: projects.map((p) => ({
      queryKey: QUERY_KEYS.projectProgress(financialProfileId!, p.id),
      queryFn: () => projectApi.progress(financialProfileId!, p.id),
      enabled: !!financialProfileId,
    })),
  })

  const closeMutation = useMutation({
    mutationFn: (projectId: string) => projectApi.close(financialProfileId!, projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['financial-plans', financialProfileId] })
      toast.success('Project closed')
    },
    onError: () => toast.error('Failed to close project'),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">Projects</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">Temporary financial initiatives funded through allocation</p>
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5"
        >
          <HiPlus size={14} /> New Project
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      ) : projects.length === 0 ? (
        <Card>
          <EmptyState title="No projects yet" description="Create a project to plan and track spending toward a goal" action={{ label: 'Create Project', onClick: () => setFormOpen(true) }} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project, i) => {
            const progress = progressQueries[i]?.data
            const allocated = progress?.allocated ?? project.currentAmount
            const spent = progress?.spent ?? 0
            const remaining = progress?.remaining ?? allocated - spent
            const pct = progress?.progressPercentage ?? (allocated > 0 ? Math.round((spent / allocated) * 100) : 0)
            const isActive = project.status === 1

            return (
              <Card key={project.id}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-[var(--text)]">{project.name}</p>
                    {project.endDate && <p className="text-xs text-[var(--text-muted)]">Due {formatDate(project.endDate)}</p>}
                  </div>
                  <Badge variant={STATUS_BADGE[project.status]}>{FINANCIAL_PLAN_STATUS_LABELS[project.status]}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
                  <div><span className="text-[var(--text-muted)] block text-xs">Allocated</span>{formatCurrency(allocated)}</div>
                  <div><span className="text-[var(--text-muted)] block text-xs">Spent</span>{formatCurrency(spent)}</div>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 mb-1">
                  <div className="bg-[var(--primary)] h-2 rounded-full transition-all" style={{ width: `${Math.min(100, pct ?? 0)}%` }} />
                </div>
                <p className="text-xs text-[var(--text-muted)] mb-4">{formatCurrency(remaining)} remaining</p>

                <div className="flex flex-wrap gap-2">
                  {isActive && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => setActionTarget({ project, mode: 'fund' })}>
                        <HiBanknotes size={14} /> Fund
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setActionTarget({ project, mode: 'expenditure' })}>
                        <HiReceiptPercent size={14} /> Spend
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => closeMutation.mutate(project.id)} loading={closeMutation.isPending}>
                        <HiLockClosed size={14} /> Close
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <ProjectFormModal open={formOpen} onClose={() => setFormOpen(false)} />
      <ProjectActionModal
        open={!!actionTarget}
        project={actionTarget?.project ?? null}
        mode={actionTarget?.mode ?? 'fund'}
        onClose={() => setActionTarget(null)}
      />
    </div>
  )
}
