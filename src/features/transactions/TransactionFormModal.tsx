import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { transactionApi } from '@/app/api/transactionApi'
import { accountApi } from '@/app/api/accountApi'
import { reportApi } from '@/app/api/reportApi'
import { allocationApi } from '@/app/api/allocationApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { AllocationShortfallPrompt } from '@/components/shared/AllocationShortfallPrompt'
import { useAuth } from '@/app/auth/AuthContext'
import { debug } from '@/utils/debug'

const schema = z.object({
  kind: z.enum(['income', 'expense', 'transfer']),
  accountId: z.string().min(1, 'Account is required'),
  toAccountId: z.string().optional(),
  amount: z.coerce.number().positive('Amount must be positive'),
  date: z.string().min(1, 'Date is required'),
  description: z.string().optional(),
  reference: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
}

const KIND_OPTIONS = [
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
  { value: 'transfer', label: 'Transfer' },
]

export function TransactionFormModal({ open, onClose }: Props) {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()
  const [pendingExpense, setPendingExpense] = useState<FormValues | null>(null)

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
    resolver: zodResolver(schema) as never,
    defaultValues: { kind: 'expense', date: new Date().toISOString().split('T')[0] },
  })

  useEffect(() => {
    if (open) {
      reset({ kind: 'expense', date: new Date().toISOString().split('T')[0] })
      setPendingExpense(null)
    }
  }, [open, reset])

  const kind = watch('kind')

  const balanceByAccountId = Object.fromEntries((netWorth?.accounts ?? []).map((a) => [a.accountId, a.balance]))

  const invalidateAfterMoneyMovement = () => {
    qc.invalidateQueries({ queryKey: ['transactions', financialProfileId] })
    // Income/expense may lazily create the "Income"/"Expenses" system accounts on first use.
    qc.invalidateQueries({ queryKey: ['accounts', financialProfileId] })
    qc.invalidateQueries({ queryKey: ['reports', financialProfileId] })
  }

  const runExpense = (data: FormValues) => {
    debug.action('Transactions', 'Transaction recorded (expense)', data)
    return transactionApi.recordExpense(financialProfileId!, {
      fromAccountId: data.accountId,
      amount: data.amount,
      currency: netWorth?.baseCurrency ?? 'USD',
      date: new Date(data.date).toISOString(),
      description: data.description || undefined,
      reference: data.reference || undefined,
    })
  }

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      const currency = netWorth?.baseCurrency ?? 'USD'
      const date = new Date(data.date).toISOString()
      if (data.kind === 'income') {
        return transactionApi.recordIncome(financialProfileId!, {
          toAccountId: data.accountId,
          amount: data.amount,
          currency,
          date,
          description: data.description || undefined,
          reference: data.reference || undefined,
        })
      }
      if (data.kind === 'expense') {
        // Allocation Logic UI: spending more than an account currently holds prompts the user to
        // allocate the shortfall from another account rather than rejecting the transaction outright.
        const available = balanceByAccountId[data.accountId] ?? 0
        if (data.amount > available) {
          setPendingExpense(data)
          return Promise.reject(new Error('INSUFFICIENT_FUNDS_PROMPT'))
        }
        return runExpense(data)
      }
      return transactionApi.transfer(financialProfileId!, {
        fromAccountId: data.accountId,
        toAccountId: data.toAccountId!,
        amount: data.amount,
        currency,
        date,
        description: data.description || undefined,
        reference: data.reference || undefined,
      })
    },
    onSuccess: (result) => {
      invalidateAfterMoneyMovement()
      toast.success('Transaction recorded')
      debug.success('Transactions', 'Transaction recorded', { id: result.id })
      reset()
      onClose()
    },
    onError: (err) => {
      if (err instanceof Error && err.message === 'INSUFFICIENT_FUNDS_PROMPT') return
      toast.error('Failed to record transaction')
      debug.error('Transactions', 'Failed to record transaction', err)
    },
  })

  const allocateMutation = useMutation({
    mutationFn: ({ fromAccountId, amount }: { fromAccountId: string; amount: number }) => {
      debug.action('Transactions', 'Allocate shortfall for pending expense', { fromAccountId, amount })
      return allocationApi.allocate(financialProfileId!, {
        fromAccountId,
        toAccountId: pendingExpense!.accountId,
        amount,
        date: new Date().toISOString(),
        notes: 'Allocated to cover a pending expense',
      })
    },
    onSuccess: async () => {
      invalidateAfterMoneyMovement()
      toast.success('Funds allocated')
      if (pendingExpense) {
        try {
          const result = await runExpense(pendingExpense)
          invalidateAfterMoneyMovement()
          toast.success('Transaction recorded')
          debug.success('Transactions', 'Transaction recorded', { id: result.id })
          setPendingExpense(null)
          reset()
          onClose()
        } catch (err) {
          toast.error('Allocation succeeded, but the expense still failed — please retry')
          debug.error('Transactions', 'Post-allocation expense retry failed', err)
        }
      }
    },
    onError: (err) => {
      toast.error('Failed to allocate funds')
      debug.error('Transactions', 'Shortfall allocation failed', err)
    },
  })

  const accountOptions = accounts.filter((a) => !a.isSystem).map((a) => ({ value: a.id, label: a.name }))
  const fundingAccounts = accounts
    .filter((a) => !a.isSystem && a.id !== pendingExpense?.accountId)
    .map((a) => ({ id: a.id, name: a.name, balance: balanceByAccountId[a.id] ?? a.openingBalance }))
  const pendingAccountName = accounts.find((a) => a.id === pendingExpense?.accountId)?.name ?? 'the selected account'

  // Sync react-hook-form's value with the browser's default selection once options load async.
  const accountId = watch('accountId')
  useEffect(() => {
    if (!accountId && accountOptions.length > 0) {
      setValue('accountId', accountOptions[0].value, { shouldValidate: false })
    }
  }, [accountOptions, accountId, setValue])

  return (
    <Modal open={open} onClose={onClose} title={pendingExpense ? 'Allocate Funds' : 'New Transaction'} size="md">
      {pendingExpense ? (
        <AllocationShortfallPrompt
          targetLabel={pendingAccountName}
          currentBalance={balanceByAccountId[pendingExpense.accountId] ?? 0}
          transactionAmount={pendingExpense.amount}
          fundingAccounts={fundingAccounts}
          onAllocate={(fromAccountId, amount) => allocateMutation.mutate({ fromAccountId, amount })}
          onBack={() => setPendingExpense(null)}
          loading={allocateMutation.isPending}
        />
      ) : (
        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select label="Type" options={KIND_OPTIONS} {...register('kind')} />
            <Input label="Date" type="date" error={errors.date?.message} {...register('date')} />
          </div>

          <Select
            label={kind === 'income' ? 'To Account' : kind === 'expense' ? 'From Account' : 'From Account'}
            options={accountOptions}
            placeholder="Select account"
            error={errors.accountId?.message}
            {...register('accountId')}
          />

          {kind === 'transfer' && (
            <Select
              label="To Account"
              options={accountOptions}
              placeholder="Select account"
              error={errors.toAccountId?.message}
              {...register('toAccountId')}
            />
          )}

          <Input label="Amount" type="number" step="0.01" error={errors.amount?.message} {...register('amount')} />
          <Input label="Description (optional)" placeholder="e.g. Monthly salary" {...register('description')} />
          <Input label="Reference (optional)" placeholder="e.g. INV-001" {...register('reference')} />

          <div className="flex gap-3 justify-end pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || mutation.isPending}>Record Transaction</Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
