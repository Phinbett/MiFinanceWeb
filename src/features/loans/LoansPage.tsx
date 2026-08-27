import { useState } from 'react'
import { useMutation, useQuery, useQueryClient, useQueries } from '@tanstack/react-query'
import { HiPlus, HiBanknotes, HiAdjustmentsHorizontal, HiCheck, HiArchiveBox } from 'react-icons/hi2'
import toast from 'react-hot-toast'
import { loanApi } from '@/app/api/loanApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'
import { formatCurrency, formatDate, LOAN_STATUS_LABELS } from '@/utils/format'
import { useAuth } from '@/app/auth/AuthContext'
import type { Loan } from '@/types/loan'
import { LoanFormModal } from './LoanFormModal'
import { LoanActionModal } from './LoanActionModal'

const STATUS_BADGE: Record<number, 'default' | 'success' | 'error' | 'info' | 'warning'> = {
  0: 'default',
  1: 'info',
  2: 'success',
  3: 'default',
}

export function LoansPage() {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [actionTarget, setActionTarget] = useState<{ loan: Loan; mode: 'repay' | 'adjust' } | null>(null)

  const { data: loans = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.loans(financialProfileId!),
    queryFn: () => loanApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const summaryQueries = useQueries({
    queries: loans.map((l) => ({
      queryKey: QUERY_KEYS.loanSummary(financialProfileId!, l.id),
      queryFn: () => loanApi.summary(financialProfileId!, l.id),
      enabled: !!financialProfileId,
    })),
  })

  const completeMutation = useMutation({
    mutationFn: (loanId: string) => loanApi.complete(financialProfileId!, loanId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['loans', financialProfileId] })
      toast.success('Loan marked as completed')
    },
    onError: () => toast.error('Cannot complete — outstanding liability must be zero'),
  })

  const archiveMutation = useMutation({
    mutationFn: (loanId: string) => loanApi.archive(financialProfileId!, loanId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['loans', financialProfileId] })
      toast.success('Loan archived')
    },
    onError: () => toast.error('Failed to archive loan'),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">Loans</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">Manual loan management — funding, repayments and liability adjustments</p>
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors flex items-center gap-1.5"
        >
          <HiPlus size={14} /> New Loan
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-44" />)}
        </div>
      ) : loans.length === 0 ? (
        <Card>
          <EmptyState title="No loans yet" description="Record a loan to track funding, repayments and outstanding liability" action={{ label: 'Create Loan', onClick: () => setFormOpen(true) }} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loans.map((loan, i) => {
            const summary = summaryQueries[i]?.data
            const outstanding = summary?.outstandingLiability ?? loan.totalPayable
            const isActive = loan.status === 1
            const canComplete = isActive && outstanding <= 0

            return (
              <Card key={loan.id}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-[var(--text)]">{loan.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{loan.lenderName} · {formatDate(loan.startDate)}</p>
                  </div>
                  <Badge variant={STATUS_BADGE[loan.status]}>{LOAN_STATUS_LABELS[loan.status]}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                  <div><span className="text-[var(--text-muted)] block text-xs">Principal</span>{formatCurrency(loan.principalAmount)}</div>
                  <div><span className="text-[var(--text-muted)] block text-xs">Total Payable</span>{formatCurrency(loan.totalPayable)}</div>
                  <div><span className="text-[var(--text-muted)] block text-xs">Interest</span>{formatCurrency(loan.interestAmount)}</div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-xs">Outstanding</span>
                    <span className={outstanding > 0 ? 'text-[var(--error)] font-semibold' : 'text-green-600 font-semibold'}>
                      {formatCurrency(outstanding)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {isActive && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => setActionTarget({ loan, mode: 'repay' })}>
                        <HiBanknotes size={14} /> Repay
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setActionTarget({ loan, mode: 'adjust' })}>
                        <HiAdjustmentsHorizontal size={14} /> Adjust
                      </Button>
                      {canComplete && (
                        <Button size="sm" variant="ghost" onClick={() => completeMutation.mutate(loan.id)} loading={completeMutation.isPending}>
                          <HiCheck size={14} /> Complete
                        </Button>
                      )}
                    </>
                  )}
                  {loan.status === 2 && (
                    <Button size="sm" variant="ghost" onClick={() => archiveMutation.mutate(loan.id)} loading={archiveMutation.isPending}>
                      <HiArchiveBox size={14} /> Archive
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <LoanFormModal open={formOpen} onClose={() => setFormOpen(false)} />
      <LoanActionModal
        open={!!actionTarget}
        loan={actionTarget?.loan ?? null}
        mode={actionTarget?.mode ?? 'repay'}
        onClose={() => setActionTarget(null)}
      />
    </div>
  )
}
