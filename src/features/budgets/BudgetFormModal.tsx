import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { budgetApi } from '@/app/api/budgetApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import type { BudgetResponse } from '@/types/budget'
import { debug } from '@/utils/debug'

const schema = z.object({
  accountId: z.string().min(1, 'Account is required'),
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12).optional(),
  budgetAmount: z.coerce.number().positive('Amount must be positive'),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
  budget?: BudgetResponse | null
  defaultYear?: number
  defaultMonth?: number
}

export function BudgetFormModal({ open, onClose, budget, defaultYear, defaultMonth }: Props) {
  const qc = useQueryClient()
  const isEdit = !!budget

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts,
    queryFn: accountApi.list,
    enabled: open,
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: { year: defaultYear ?? new Date().getFullYear(), month: defaultMonth },
  })

  useEffect(() => {
    if (budget) {
      reset({
        accountId: budget.accountId,
        year: budget.year,
        month: budget.month ?? undefined,
        budgetAmount: budget.budgetAmount,
        notes: budget.notes ?? '',
      })
    } else {
      reset({ year: defaultYear, month: defaultMonth, budgetAmount: 0 })
    }
  }, [budget, defaultYear, defaultMonth, reset])

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      if (isEdit) {
        debug.action('Budgets', `Update budget: "${budget!.accountName}"`, {
          id: budget!.id,
          budgetAmount: data.budgetAmount,
          notes: data.notes,
        })
        return budgetApi.update(budget!.id, { budgetAmount: data.budgetAmount, notes: data.notes })
      }
      debug.action('Budgets', `Create budget for account: "${data.accountId}"`, data)
      return budgetApi.create(data)
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['budgets'] })
      toast.success(isEdit ? 'Budget updated' : 'Budget created')
      debug.success('Budgets', isEdit ? 'Budget updated' : 'Budget created', result)
      onClose()
    },
    onError: (err: unknown) => {
      const code = (err as { response?: { data?: { code?: string } } }).response?.data?.code
      if (code === 'DUPLICATE_BUDGET') {
        toast.error('A budget already exists for this account and period.')
        debug.error('Budgets', 'DUPLICATE_BUDGET — budget already exists for this account+period', err)
      } else {
        toast.error('Failed to save budget')
        debug.error('Budgets', 'Failed to save budget', err)
      }
    },
  })

  const expenseAccounts = accounts.filter((a) => a.accountCategory === 4)
  const accountOptions = (expenseAccounts.length > 0 ? expenseAccounts : accounts).map((a) => ({
    value: a.id,
    label: a.name,
  }))

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Budget' : 'New Budget'}>
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <Select
          label="Account"
          options={accountOptions}
          placeholder="Select expense account"
          error={errors.accountId?.message}
          disabled={isEdit}
          {...register('accountId')}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Year" type="number" error={errors.year?.message} disabled={isEdit} {...register('year')} />
          <Input label="Month (1-12, optional)" type="number" min={1} max={12} disabled={isEdit} {...register('month')} />
        </div>
        <Input label="Budget Amount" type="number" step="0.01" error={errors.budgetAmount?.message} {...register('budgetAmount')} />
        <Input label="Notes (optional)" {...register('notes')} />

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>
            {isEdit ? 'Save Changes' : 'Create Budget'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
