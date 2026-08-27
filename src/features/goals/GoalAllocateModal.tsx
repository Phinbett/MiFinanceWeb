import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { goalApi } from '@/app/api/goalApi'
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
  accountId: z.string().min(1, 'Account is required'),
  amount: z.coerce.number().positive('Amount must be positive'),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
  goal: FinancialPlan | null
  mode: 'allocate' | 'withdraw'
}

export function GoalAllocateModal({ open, onClose, goal, mode }: Props) {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()
  const [pendingWithdrawal, setPendingWithdrawal] = useState<FormValues | null>(null)

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts(financialProfileId!),
    queryFn: () => accountApi.list(financialProfileId!),
    enabled: open && !!financialProfileId,
  })

  const { data: netWorth } = useQuery({
    queryKey: QUERY_KEYS.netWorth(financialProfileId!),
    queryFn: () => reportApi.netWorth(financialProfileId!),
    enabled: open && !!financialProfileId && mode === 'withdraw',
  })

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: { date: new Date().toISOString().split('T')[0] },
  })

  useEffect(() => {
    if (open) setPendingWithdrawal(null)
  }, [open])

  const runWithdraw = (data: FormValues) => {
    debug.action('Goals', `Withdraw from goal "${goal!.name}"`, data)
    return goalApi.withdraw(financialProfileId!, goal!.id, {
      destinationAccountId: data.accountId,
      amount: data.amount,
      date: new Date(data.date).toISOString(),
      notes: data.notes || undefined,
    })
  }

  const invalidateAfterMoneyMovement = () => {
    qc.invalidateQueries({ queryKey: ['financial-plans', financialProfileId] })
    qc.invalidateQueries({ queryKey: ['goals', financialProfileId] })
    qc.invalidateQueries({ queryKey: ['reports', financialProfileId] })
  }

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      if (mode === 'allocate') {
        debug.action('Goals', `Allocate to goal "${goal!.name}"`, data)
        return goalApi.allocate(financialProfileId!, goal!.id, {
          fromAccountId: data.accountId,
          amount: data.amount,
          date: new Date(data.date).toISOString(),
          notes: data.notes || undefined,
        })
      }

      // Allocation Logic UI: a Goal's distribution is a planning-account balance — withdrawing
      // more than it holds prompts the user to allocate the shortfall in first.
      if (data.amount > goal!.currentAmount) {
        setPendingWithdrawal(data)
        return Promise.reject(new Error('INSUFFICIENT_FUNDS_PROMPT'))
      }
      return runWithdraw(data)
    },
    onSuccess: () => {
      invalidateAfterMoneyMovement()
      toast.success(mode === 'allocate' ? 'Funds allocated' : 'Funds withdrawn')
      reset()
      onClose()
    },
    onError: (err) => {
      if (err instanceof Error && err.message === 'INSUFFICIENT_FUNDS_PROMPT') return
      toast.error(mode === 'allocate' ? 'Failed to allocate funds' : 'Failed to withdraw funds')
      debug.error('Goals', 'Allocation failed', err)
    },
  })

  const allocateMutation = useMutation({
    mutationFn: ({ fromAccountId, amount }: { fromAccountId: string; amount: number }) => {
      debug.action('Goals', `Allocate shortfall to "${goal!.name}"`, { fromAccountId, amount })
      return goalApi.allocate(financialProfileId!, goal!.id, {
        fromAccountId,
        amount,
        date: new Date().toISOString(),
        notes: 'Allocated to cover a pending withdrawal',
      })
    },
    onSuccess: async () => {
      invalidateAfterMoneyMovement()
      toast.success('Funds allocated')
      if (pendingWithdrawal) {
        try {
          await runWithdraw(pendingWithdrawal)
          invalidateAfterMoneyMovement()
          toast.success('Funds withdrawn')
          setPendingWithdrawal(null)
          reset()
          onClose()
        } catch (err) {
          toast.error('Allocation succeeded, but the withdrawal still failed — please retry')
          debug.error('Goals', 'Post-allocation withdrawal retry failed', err)
        }
      }
    },
    onError: (err) => {
      toast.error('Failed to allocate funds')
      debug.error('Goals', 'Shortfall allocation failed', err)
    },
  })

  const accountOptions = accounts.filter((a) => !a.isSystem && a.id !== goal?.accountId).map((a) => ({ value: a.id, label: a.name }))
  const balanceByAccountId = Object.fromEntries((netWorth?.accounts ?? []).map((a) => [a.accountId, a.balance]))
  const fundingAccounts = accounts
    .filter((a) => !a.isSystem && a.id !== goal?.accountId)
    .map((a) => ({ id: a.id, name: a.name, balance: balanceByAccountId[a.id] ?? a.openingBalance }))

  // Sync react-hook-form's value with the browser's default selection once options load async.
  const accountId = watch('accountId')
  useEffect(() => {
    if (!accountId && accountOptions.length > 0) {
      setValue('accountId', accountOptions[0].value, { shouldValidate: false })
    }
  }, [accountOptions, accountId, setValue])

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        pendingWithdrawal
          ? `Allocate Funds — "${goal?.name}"`
          : mode === 'allocate'
            ? `Allocate to "${goal?.name}"`
            : `Withdraw from "${goal?.name}"`
      }
      size="sm"
    >
      {pendingWithdrawal ? (
        <AllocationShortfallPrompt
          targetLabel={`the "${goal?.name}" goal`}
          currentBalance={goal?.currentAmount ?? 0}
          transactionAmount={pendingWithdrawal.amount}
          fundingAccounts={fundingAccounts}
          onAllocate={(fromAccountId, amount) => allocateMutation.mutate({ fromAccountId, amount })}
          onBack={() => setPendingWithdrawal(null)}
          loading={allocateMutation.isPending}
        />
      ) : (
        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          <Select
            label={mode === 'allocate' ? 'From Account' : 'Destination Account'}
            options={accountOptions}
            placeholder="Select account"
            error={errors.accountId?.message}
            {...register('accountId')}
          />
          <Input label="Amount" type="number" step="0.01" error={errors.amount?.message} {...register('amount')} />
          <Input label="Date" type="date" error={errors.date?.message} {...register('date')} />
          <Input label="Notes (optional)" {...register('notes')} />

          <div className="flex gap-3 justify-end pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || mutation.isPending}>
              {mode === 'allocate' ? 'Allocate' : 'Withdraw'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
