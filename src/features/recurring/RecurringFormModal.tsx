import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { recurringApi } from '@/app/api/recurringApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import type { RecurringTransactionResponse, FrequencyType } from '@/types/recurring'
import type { TransactionType } from '@/types/transaction'
import { debug } from '@/utils/debug'

const schema = z.object({
  description: z.string().min(1, 'Description required'),
  transactionType: z.coerce.number().int().min(0).max(3),
  sourceAccountId: z.string().optional(),
  destinationAccountId: z.string().optional(),
  amount: z.coerce.number().positive('Amount must be positive'),
  frequencyType: z.coerce.number().int().min(0).max(2),
  interval: z.coerce.number().int().min(1).default(1),
  nextExecutionDate: z.string().min(1, 'Next date required'),
  endDate: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
  item?: RecurringTransactionResponse | null
}

export function RecurringFormModal({ open, onClose, item }: Props) {
  const qc = useQueryClient()
  const isEdit = !!item

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts,
    queryFn: accountApi.list,
    enabled: open,
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: { interval: 1, frequencyType: 2, transactionType: 1 },
  })

  useEffect(() => {
    if (item) {
      reset({
        description: item.description,
        transactionType: item.transactionType,
        sourceAccountId: item.sourceAccountId ?? '',
        destinationAccountId: item.destinationAccountId ?? '',
        amount: item.amount,
        frequencyType: item.frequencyType,
        interval: item.interval,
        nextExecutionDate: item.nextExecutionDate.split('T')[0],
        endDate: item.endDate?.split('T')[0] ?? '',
      })
    } else {
      reset({ interval: 1, frequencyType: 2, transactionType: 1 })
    }
  }, [item, reset])

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      const nextExecutionDate = new Date(data.nextExecutionDate).toISOString()
      if (isEdit) {
        debug.action('Recurring', `Update recurring: "${item!.description}"`, {
          id: item!.id, amount: data.amount, nextExecutionDate,
        })
        return recurringApi.update(item!.id, { amount: data.amount, nextExecutionDate })
      }
      const payload = {
        description: data.description,
        transactionType: data.transactionType as TransactionType,
        sourceAccountId: data.sourceAccountId || null,
        destinationAccountId: data.destinationAccountId || null,
        amount: data.amount,
        frequencyType: data.frequencyType as FrequencyType,
        interval: data.interval,
        nextExecutionDate,
        endDate: data.endDate ? new Date(data.endDate).toISOString() : null,
      }
      debug.action('Recurring', `Create recurring: "${data.description}"`, payload)
      return recurringApi.create(payload)
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.recurring })
      toast.success(isEdit ? 'Updated' : 'Created')
      debug.success('Recurring', isEdit ? 'Recurring transaction updated' : 'Recurring transaction created', result)
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to save')
      debug.error('Recurring', 'Failed to save recurring transaction', err)
    },
  })

  const accountOptions = [
    { value: '', label: '— None —' },
    ...accounts.map((a) => ({ value: a.id, label: a.name })),
  ]

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Recurring' : 'New Recurring Transaction'} size="md">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <Input label="Description" error={errors.description?.message} {...register('description')} />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Type"
            options={[
              { value: '0', label: 'Income' },
              { value: '1', label: 'Expense' },
              { value: '2', label: 'Transfer' },
              { value: '3', label: 'Adjustment' },
            ]}
            disabled={isEdit}
            {...register('transactionType')}
          />
          <Input
            label="Amount"
            type="number"
            step="0.01"
            error={errors.amount?.message}
            {...register('amount')}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select label="From Account" options={accountOptions} disabled={isEdit} {...register('sourceAccountId')} />
          <Select label="To Account" options={accountOptions} disabled={isEdit} {...register('destinationAccountId')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Frequency"
            options={[
              { value: '0', label: 'Daily' },
              { value: '1', label: 'Weekly' },
              { value: '2', label: 'Monthly' },
            ]}
            {...register('frequencyType')}
          />
          <Input label="Interval" type="number" min={1} {...register('interval')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Next Execution" type="date" error={errors.nextExecutionDate?.message} {...register('nextExecutionDate')} />
          <Input label="End Date (optional)" type="date" {...register('endDate')} />
        </div>

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>
            {isEdit ? 'Save' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
