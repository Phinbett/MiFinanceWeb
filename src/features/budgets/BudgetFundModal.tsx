import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { allocationApi } from '@/app/api/allocationApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/auth/AuthContext'
import type { BudgetStatus } from '@/types/budget'
import { debug } from '@/utils/debug'

const schema = z.object({
  fromAccountId: z.string().min(1, 'Account is required'),
  amount: z.coerce.number().positive('Amount must be positive'),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
  budget: BudgetStatus | null
}

/** SFS-ALLOC: funds a budgeted account from another account via the plan-independent allocation endpoint. */
export function BudgetFundModal({ open, onClose, budget }: Props) {
  const { financialProfileId } = useAuth()
  const qc = useQueryClient()

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts(financialProfileId!),
    queryFn: () => accountApi.list(financialProfileId!),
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
    defaultValues: { date: new Date().toISOString().split('T')[0] },
  })

  const accountOptions = accounts.filter((a) => !a.isSystem && a.id !== budget?.accountId).map((a) => ({ value: a.id, label: a.name }))

  // Sync react-hook-form's value with the browser's default selection once options load async.
  const fromAccountId = watch('fromAccountId')
  useEffect(() => {
    if (!fromAccountId && accountOptions.length > 0) {
      setValue('fromAccountId', accountOptions[0].value, { shouldValidate: false })
    }
  }, [accountOptions, fromAccountId, setValue])

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      debug.action('Budgets', `Fund budget "${budget!.name}"`, data)
      return allocationApi.allocate(financialProfileId!, {
        fromAccountId: data.fromAccountId,
        toAccountId: budget!.accountId,
        amount: data.amount,
        date: new Date(data.date).toISOString(),
        notes: data.notes || undefined,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.budgetStatuses(financialProfileId!) })
      qc.invalidateQueries({ queryKey: ['accounts', financialProfileId] })
      qc.invalidateQueries({ queryKey: ['reports', financialProfileId] })
      toast.success('Budget funded')
      debug.success('Budgets', 'Budget funded')
      reset()
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to fund budget')
      debug.error('Budgets', 'Failed to fund budget', err)
    },
  })

  return (
    <Modal open={open} onClose={onClose} title={`Fund "${budget?.name}"`} size="sm">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <Select
          label="From Account"
          options={accountOptions}
          placeholder="Select account"
          error={errors.fromAccountId?.message}
          {...register('fromAccountId')}
        />
        <Input label="Amount" type="number" step="0.01" error={errors.amount?.message} {...register('amount')} />
        <Input label="Date" type="date" error={errors.date?.message} {...register('date')} />
        <Input label="Notes (optional)" {...register('notes')} />

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>Fund Budget</Button>
        </div>
      </form>
    </Modal>
  )
}
