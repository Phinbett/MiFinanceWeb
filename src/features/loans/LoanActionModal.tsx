import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { loanApi } from '@/app/api/loanApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/auth/AuthContext'
import { LOAN_ADJUSTMENT_TYPE_LABELS } from '@/utils/format'
import type { Loan } from '@/types/loan'
import { debug } from '@/utils/debug'

const repaySchema = z.object({
  fromAccountId: z.string().min(1, 'Account is required'),
  amount: z.coerce.number().positive('Amount must be positive'),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().optional(),
})

const adjustSchema = z.object({
  type: z.coerce.number().int().min(0).max(4),
  amount: z.coerce.number().refine((v) => v !== 0, 'Amount must not be zero'),
  reason: z.string().min(1, 'Reason is required'),
  notes: z.string().optional(),
})

type RepayValues = z.infer<typeof repaySchema>
type AdjustValues = z.infer<typeof adjustSchema>

interface Props {
  open: boolean
  onClose: () => void
  loan: Loan | null
  mode: 'repay' | 'adjust'
}

const ADJUSTMENT_OPTIONS = Object.entries(LOAN_ADJUSTMENT_TYPE_LABELS).map(([value, label]) => ({ value, label }))

export function LoanActionModal({ open, onClose, loan, mode }: Props) {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts(financialProfileId!),
    queryFn: () => accountApi.list(financialProfileId!),
    enabled: open && !!financialProfileId && mode === 'repay',
  })

  const repayForm = useForm<RepayValues>({
    resolver: zodResolver(repaySchema) as never,
    defaultValues: { date: new Date().toISOString().split('T')[0] },
  })
  const adjustForm = useForm<AdjustValues>({ resolver: zodResolver(adjustSchema) as never, defaultValues: { type: 0 } })

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['loans', financialProfileId] })
    qc.invalidateQueries({ queryKey: ['accounts', financialProfileId] })
    qc.invalidateQueries({ queryKey: ['reports', financialProfileId] })
  }

  const repayMutation = useMutation({
    mutationFn: (data: RepayValues) => {
      debug.action('Loans', `Repay loan "${loan!.name}"`, data)
      return loanApi.repay(financialProfileId!, loan!.id, { ...data, date: new Date(data.date).toISOString(), notes: data.notes || undefined })
    },
    onSuccess: () => {
      invalidate()
      toast.success('Repayment recorded')
      repayForm.reset()
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to record repayment')
      debug.error('Loans', 'Repayment failed', err)
    },
  })

  const adjustMutation = useMutation({
    mutationFn: (data: AdjustValues) => {
      debug.action('Loans', `Adjust liability for "${loan!.name}"`, data)
      return loanApi.adjustLiability(financialProfileId!, loan!.id, {
        ...data,
        type: data.type as 0 | 1 | 2 | 3 | 4,
      })
    },
    onSuccess: () => {
      invalidate()
      toast.success('Liability adjusted')
      adjustForm.reset()
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to adjust liability')
      debug.error('Loans', 'Adjustment failed', err)
    },
  })

  const accountOptions = accounts.filter((a) => !a.isSystem).map((a) => ({ value: a.id, label: a.name }))

  // Sync react-hook-form's value with the browser's default selection once options load async.
  const repayFromAccountId = repayForm.watch('fromAccountId')
  useEffect(() => {
    if (mode === 'repay' && !repayFromAccountId && accountOptions.length > 0) {
      repayForm.setValue('fromAccountId', accountOptions[0].value, { shouldValidate: false })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountOptions, repayFromAccountId, mode])

  if (mode === 'repay') {
    return (
      <Modal open={open} onClose={onClose} title={`Repay "${loan?.name}"`} size="sm">
        <form onSubmit={repayForm.handleSubmit((d) => repayMutation.mutate(d))} className="space-y-4">
          <Select
            label="From Account"
            options={accountOptions}
            placeholder="Select account"
            error={repayForm.formState.errors.fromAccountId?.message}
            {...repayForm.register('fromAccountId')}
          />
          <Input label="Amount" type="number" step="0.01" error={repayForm.formState.errors.amount?.message} {...repayForm.register('amount')} />
          <Input label="Date" type="date" error={repayForm.formState.errors.date?.message} {...repayForm.register('date')} />
          <Input label="Notes (optional)" {...repayForm.register('notes')} />
          <div className="flex gap-3 justify-end pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={repayMutation.isPending}>Record Repayment</Button>
          </div>
        </form>
      </Modal>
    )
  }

  return (
    <Modal open={open} onClose={onClose} title={`Adjust Liability — "${loan?.name}"`} size="sm">
      <form onSubmit={adjustForm.handleSubmit((d) => adjustMutation.mutate(d))} className="space-y-4">
        <Select label="Adjustment Type" options={ADJUSTMENT_OPTIONS} {...adjustForm.register('type')} />
        <Input
          label="Amount (positive increases liability, negative decreases)"
          type="number"
          step="0.01"
          error={adjustForm.formState.errors.amount?.message}
          {...adjustForm.register('amount')}
        />
        <Input label="Reason" placeholder="e.g. Late payment penalty" error={adjustForm.formState.errors.reason?.message} {...adjustForm.register('reason')} />
        <Input label="Notes (optional)" {...adjustForm.register('notes')} />
        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={adjustMutation.isPending}>Save Adjustment</Button>
        </div>
      </form>
    </Modal>
  )
}
