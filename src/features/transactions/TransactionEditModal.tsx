import { useEffect, useState } from 'react'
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
import type { TransactionResponse } from '@/types/transaction'
import { debug } from '@/utils/debug'

const entrySchema = z.object({
  sourceAccountId: z.string().optional(),
  destinationAccountId: z.string().optional(),
  amount: z.coerce.number().positive('Amount must be positive'),
  notes: z.string().optional(),
})

const schema = z.object({
  description: z.string().min(1, 'Description is required'),
  transactionDate: z.string().min(1, 'Date is required'),
  referenceNumber: z.string().optional(),
  replaceEntries: z.boolean(),
  entries: z.array(entrySchema).optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  transaction: TransactionResponse | null
  onClose: () => void
}

export function TransactionEditModal({ open, transaction, onClose }: Props) {
  const qc = useQueryClient()
  const [replaceEntries, setReplaceEntries] = useState(false)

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
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: { replaceEntries: false },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'entries' })

  useEffect(() => {
    if (transaction) {
      setReplaceEntries(false)
      reset({
        description: transaction.description,
        transactionDate: transaction.transactionDate.split('T')[0],
        referenceNumber: transaction.referenceNumber ?? '',
        replaceEntries: false,
        entries: transaction.entries.map((e) => ({
          sourceAccountId: e.sourceAccountId ?? '',
          destinationAccountId: e.destinationAccountId ?? '',
          amount: e.amount,
          notes: e.notes ?? '',
        })),
      })
    }
  }, [transaction, reset])

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      const payload: Parameters<typeof transactionApi.update>[1] = {
        description: data.description,
        referenceNumber: data.referenceNumber || undefined,
        transactionDate: new Date(data.transactionDate).toISOString(),
      }
      // Include entries only when the user opted into full replacement
      if (replaceEntries && data.entries?.length) {
        payload.entries = data.entries.map((e) => ({
          sourceAccountId: e.sourceAccountId || null,
          destinationAccountId: e.destinationAccountId || null,
          amount: e.amount,
          notes: e.notes,
        }))
      }
      debug.action('Transactions', `Update transaction: "${transaction!.description}"`, {
        id: transaction!.id,
        replaceEntries,
        payload,
      })
      return transactionApi.update(transaction!.id, payload)
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      const msg = replaceEntries
        ? 'Transaction updated — old entries reversed, new entries applied'
        : 'Transaction header updated'
      toast.success(msg)
      debug.success('Transactions', msg, { id: result.id })
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to update transaction')
      debug.error('Transactions', 'Failed to update transaction', err)
    },
  })

  const accountOptions = accounts.map((a) => ({
    value: a.id,
    label: `${a.name} (${a.accountTypeName})`,
  }))
  const withEmpty = [{ value: '', label: '— None —' }, ...accountOptions]

  return (
    <Modal open={open} onClose={onClose} title="Edit Transaction" size="lg">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        {/* Header fields */}
        <Input
          label="Description"
          error={errors.description?.message}
          {...register('description')}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Date"
            type="date"
            error={errors.transactionDate?.message}
            {...register('transactionDate')}
          />
          <Input
            label="Reference Number (optional)"
            {...register('referenceNumber')}
          />
        </div>

        {/* Entry replacement toggle */}
        <div className="border border-[var(--border)] rounded-xl p-4 bg-gray-50">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={replaceEntries}
              onChange={(e) => {
                setReplaceEntries(e.target.checked)
                if (e.target.checked && fields.length === 0) {
                  append({ sourceAccountId: '', destinationAccountId: '', amount: 0, notes: '' })
                }
              }}
              className="mt-0.5 accent-[var(--primary)]"
            />
            <div>
              <p className="text-sm font-medium text-[var(--text)]">Replace entries</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Old entry balance effects are reversed and the new entries below are applied atomically.
                Leave unchecked to update header fields only.
              </p>
            </div>
          </label>
        </div>

        {/* Entry editor — shown only when replacement is opted in */}
        {replaceEntries && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-[var(--text-secondary)]">New Entries</p>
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
                    <Select label="From Account" options={withEmpty} {...register(`entries.${i}.sourceAccountId`)} />
                    <Select label="To Account" options={withEmpty} {...register(`entries.${i}.destinationAccountId`)} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Amount"
                      type="number"
                      step="0.01"
                      error={errors.entries?.[i]?.amount?.message}
                      {...register(`entries.${i}.amount`)}
                    />
                    <Input label="Notes (optional)" {...register(`entries.${i}.notes`)} />
                  </div>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      className="text-xs text-red-500 hover:underline flex items-center gap-1"
                    >
                      <HiTrash size={12} /> Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  )
}
