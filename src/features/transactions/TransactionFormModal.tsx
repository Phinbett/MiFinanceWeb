import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { HiPlus, HiTrash } from 'react-icons/hi2'
import { transactionApi } from '@/app/api/transactionApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import type { TransactionType } from '@/types/transaction'
import { debug } from '@/utils/debug'

const entrySchema = z.object({
  sourceAccountId: z.string().optional(),
  destinationAccountId: z.string().optional(),
  amount: z.coerce.number().positive('Amount must be positive'),
  notes: z.string().optional(),
})

const schema = z.object({
  transactionType: z.coerce.number().int().min(0).max(3),
  description: z.string().min(1, 'Description is required'),
  transactionDate: z.string().min(1, 'Date is required'),
  referenceNumber: z.string().optional(),
  entries: z.array(entrySchema).min(1, 'At least one entry required'),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
}

const TYPE_OPTIONS = [
  { value: '0', label: 'Income' },
  { value: '1', label: 'Expense' },
  { value: '2', label: 'Transfer' },
  { value: '3', label: 'Adjustment' },
]

export function TransactionFormModal({ open, onClose }: Props) {
  const qc = useQueryClient()

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts,
    queryFn: accountApi.list,
    enabled: open,
  })

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: {
      transactionType: 0,
      description: '',
      transactionDate: new Date().toISOString().split('T')[0],
      entries: [{ sourceAccountId: '', destinationAccountId: '', amount: 0, notes: '' }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'entries' })
  const txType = watch('transactionType')

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      const payload = {
        transactionType: data.transactionType as TransactionType,
        description: data.description,
        transactionDate: new Date(data.transactionDate).toISOString(),
        referenceNumber: data.referenceNumber,
        entries: data.entries.map((e) => ({
          sourceAccountId: e.sourceAccountId || null,
          destinationAccountId: e.destinationAccountId || null,
          amount: e.amount,
          notes: e.notes,
        })),
      }
      debug.action('Transactions', `Create transaction: "${data.description}"`, payload)
      return transactionApi.create(payload)
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Transaction created')
      debug.success('Transactions', 'Transaction created', { id: result.id, description: result.description })
      reset()
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to create transaction')
      debug.error('Transactions', 'Failed to create transaction', err)
    },
  })

  const accountOptions = accounts.map((a) => ({ value: a.id, label: `${a.name} (${a.accountTypeName})` }))
  const withEmpty = [{ value: '', label: '— None —' }, ...accountOptions]

  return (
    <Modal open={open} onClose={onClose} title="New Transaction" size="lg">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Type"
            options={TYPE_OPTIONS}
            error={errors.transactionType?.message}
            {...register('transactionType')}
          />
          <Input
            label="Date"
            type="date"
            error={errors.transactionDate?.message}
            {...register('transactionDate')}
          />
        </div>

        <Input
          label="Description"
          placeholder="e.g. Monthly salary"
          error={errors.description?.message}
          {...register('description')}
        />

        <Input
          label="Reference Number (optional)"
          placeholder="e.g. INV-001"
          {...register('referenceNumber')}
        />

        {/* Entries */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-[var(--text-secondary)]">Entries</p>
            <button
              type="button"
              onClick={() => append({ sourceAccountId: '', destinationAccountId: '', amount: 0, notes: '' })}
              className="text-xs text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              <HiPlus size={12} /> Add Entry
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((field, i) => (
              <div key={field.id} className="border border-[var(--border)] rounded-xl p-3 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label={txType == 0 ? 'From (optional)' : 'From Account'}
                    options={withEmpty}
                    {...register(`entries.${i}.sourceAccountId`)}
                  />
                  <Select
                    label={txType == 1 ? 'To (optional)' : 'To Account'}
                    options={withEmpty}
                    {...register(`entries.${i}.destinationAccountId`)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Amount"
                    type="number"
                    step="0.01"
                    error={errors.entries?.[i]?.amount?.message}
                    {...register(`entries.${i}.amount`)}
                  />
                  <Input
                    label="Notes (optional)"
                    {...register(`entries.${i}.notes`)}
                  />
                </div>
                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    className="text-xs text-red-500 hover:underline flex items-center gap-1"
                  >
                    <HiTrash size={12} /> Remove entry
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>
            Create Transaction
          </Button>
        </div>
      </form>
    </Modal>
  )
}
