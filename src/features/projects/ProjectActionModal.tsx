import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { financialPlanApi } from '@/app/api/financialPlanApi'
import { projectApi } from '@/app/api/projectApi'
import { accountApi } from '@/app/api/accountApi'
import { reportApi } from '@/app/api/reportApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { AllocationShortfallPrompt } from '@/components/shared/AllocationShortfallPrompt'
import { useAuth } from '@/app/auth/AuthContext'
import type { FinancialPlan } from '@/types/financialPlan'
import { debug } from '@/utils/debug'

const schema = z.object({
  fromAccountId: z.string().optional(),
  amount: z.coerce.number().positive('Amount must be positive'),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
  project: FinancialPlan | null
  mode: 'fund' | 'expenditure'
}

/** PROJECT-BR-003: funding happens through Allocation Management (the generic financial-plans allocate endpoint). */
export function ProjectActionModal({ open, onClose, project, mode }: Props) {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()
  const [pendingExpenditure, setPendingExpenditure] = useState<FormValues | null>(null)

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts(financialProfileId!),
    queryFn: () => accountApi.list(financialProfileId!),
    enabled: open && !!financialProfileId,
  })

  const { data: netWorth } = useQuery({
    queryKey: QUERY_KEYS.netWorth(financialProfileId!),
    queryFn: () => reportApi.netWorth(financialProfileId!),
    enabled: open && !!financialProfileId,
  })

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(mode === 'fund' ? schema.required({ fromAccountId: true }) : schema) as never,
    defaultValues: { date: new Date().toISOString().split('T')[0] },
  })

  useEffect(() => {
    if (open) setPendingExpenditure(null)
  }, [open])

  const projectBalance = netWorth?.accounts.find((a) => a.accountId === project?.accountId)?.balance ?? 0

  const runExpenditure = (data: FormValues) => {
    debug.action('Projects', `Record expenditure for "${project!.name}"`, data)
    return projectApi.recordExpenditure(financialProfileId!, project!.id, {
      amount: data.amount,
      currency: netWorth?.baseCurrency ?? 'USD',
      date: new Date(data.date).toISOString(),
      description: data.notes || undefined,
    })
  }

  const invalidateAfterMoneyMovement = () => {
    qc.invalidateQueries({ queryKey: ['financial-plans', financialProfileId] })
    qc.invalidateQueries({ queryKey: ['projects', financialProfileId] })
    qc.invalidateQueries({ queryKey: ['accounts', financialProfileId] })
    qc.invalidateQueries({ queryKey: ['reports', financialProfileId] })
  }

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      if (mode === 'fund') {
        debug.action('Projects', `Fund project "${project!.name}"`, data)
        return financialPlanApi.allocate(financialProfileId!, project!.id, {
          fromAccountId: data.fromAccountId!,
          toAccountId: project!.accountId,
          amount: data.amount,
          date: new Date(data.date).toISOString(),
          notes: data.notes || undefined,
        })
      }

      // Allocation Logic UI: a Project's own account is a planning account — spending beyond its
      // funded balance prompts the user to allocate the shortfall rather than failing outright.
      if (data.amount > projectBalance) {
        setPendingExpenditure(data)
        return Promise.reject(new Error('INSUFFICIENT_FUNDS_PROMPT'))
      }
      return runExpenditure(data)
    },
    onSuccess: () => {
      invalidateAfterMoneyMovement()
      toast.success(mode === 'fund' ? 'Project funded' : 'Expenditure recorded')
      reset()
      onClose()
    },
    onError: (err) => {
      if (err instanceof Error && err.message === 'INSUFFICIENT_FUNDS_PROMPT') return
      toast.error(mode === 'fund' ? 'Failed to fund project' : 'Failed to record expenditure')
      debug.error('Projects', 'Action failed', err)
    },
  })

  const allocateMutation = useMutation({
    mutationFn: ({ fromAccountId, amount }: { fromAccountId: string; amount: number }) => {
      debug.action('Projects', `Allocate shortfall to "${project!.name}"`, { fromAccountId, amount })
      return financialPlanApi.allocate(financialProfileId!, project!.id, {
        fromAccountId,
        toAccountId: project!.accountId,
        amount,
        date: new Date().toISOString(),
        notes: 'Allocated to cover a pending expenditure',
      })
    },
    onSuccess: async () => {
      invalidateAfterMoneyMovement()
      toast.success('Funds allocated')
      if (pendingExpenditure) {
        try {
          await runExpenditure(pendingExpenditure)
          invalidateAfterMoneyMovement()
          toast.success('Expenditure recorded')
          setPendingExpenditure(null)
          reset()
          onClose()
        } catch (err) {
          toast.error('Allocation succeeded, but the expenditure still failed — please retry')
          debug.error('Projects', 'Post-allocation expenditure retry failed', err)
        }
      }
    },
    onError: (err) => {
      toast.error('Failed to allocate funds')
      debug.error('Projects', 'Shortfall allocation failed', err)
    },
  })

  const accountOptions = accounts.filter((a) => !a.isSystem && a.id !== project?.accountId).map((a) => ({ value: a.id, label: a.name }))
  const balanceByAccountId = Object.fromEntries((netWorth?.accounts ?? []).map((a) => [a.accountId, a.balance]))
  const fundingAccounts = accounts
    .filter((a) => !a.isSystem && a.id !== project?.accountId)
    .map((a) => ({ id: a.id, name: a.name, balance: balanceByAccountId[a.id] ?? a.openingBalance }))

  // Sync react-hook-form's value with the browser's default selection once options load async.
  const fromAccountId = watch('fromAccountId')
  useEffect(() => {
    if (mode === 'fund' && !fromAccountId && accountOptions.length > 0) {
      setValue('fromAccountId', accountOptions[0].value, { shouldValidate: false })
    }
  }, [accountOptions, fromAccountId, mode, setValue])

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        pendingExpenditure
          ? `Allocate Funds — "${project?.name}"`
          : mode === 'fund'
            ? `Fund "${project?.name}"`
            : `Record Expenditure for "${project?.name}"`
      }
      size="sm"
    >
      {pendingExpenditure ? (
        <AllocationShortfallPrompt
          targetLabel={`the "${project?.name}" project`}
          currentBalance={projectBalance}
          transactionAmount={pendingExpenditure.amount}
          fundingAccounts={fundingAccounts}
          onAllocate={(fromAccountId, amount) => allocateMutation.mutate({ fromAccountId, amount })}
          onBack={() => setPendingExpenditure(null)}
          loading={allocateMutation.isPending}
        />
      ) : (
        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          {mode === 'fund' && (
            <Select
              label="From Account"
              options={accountOptions}
              placeholder="Select account"
              error={errors.fromAccountId?.message}
              {...register('fromAccountId')}
            />
          )}
          <Input label="Amount" type="number" step="0.01" error={errors.amount?.message} {...register('amount')} />
          <Input label="Date" type="date" error={errors.date?.message} {...register('date')} />
          <Input label={mode === 'fund' ? 'Notes (optional)' : 'Description (optional)'} {...register('notes')} />

          <div className="flex gap-3 justify-end pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || mutation.isPending}>
              {mode === 'fund' ? 'Fund Project' : 'Record Expenditure'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
