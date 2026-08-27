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
import { useAuth } from '@/app/auth/AuthContext'
import { debug } from '@/utils/debug'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  amount: z.coerce.number().positive('Amount must be positive'),
  accountId: z.string().min(1, 'Account is required'),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
}

export function BudgetFormModal({ open, onClose }: Props) {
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
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const accountOptions = accounts.filter((a) => !a.isSystem).map((a) => ({ value: a.id, label: a.name }))

  // Sync react-hook-form's value with the browser's default selection once options load async.
  const accountId = watch('accountId')
  useEffect(() => {
    if (!accountId && accountOptions.length > 0) {
      setValue('accountId', accountOptions[0].value, { shouldValidate: false })
    }
  }, [accountOptions, accountId, setValue])

  const mutation = useMutation({
    mutationFn: (data: FormValues) =>
      budgetApi.create(financialProfileId!, {
        name: data.name,
        amount: data.amount,
        accountId: data.accountId,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.budgets(financialProfileId!) })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.budgetStatuses(financialProfileId!) })
      toast.success('Budget created')
      debug.success('Budgets', 'Budget created')
      reset()
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to create budget')
      debug.error('Budgets', 'Budget creation failed', err)
    },
  })

  return (
    <Modal open={open} onClose={onClose} title="New Budget" size="sm">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <Input label="Name" placeholder="e.g. Groceries" error={errors.name?.message} {...register('name')} />
        <Input label="Monthly Limit" type="number" step="0.01" error={errors.amount?.message} {...register('amount')} />
        <Select
          label="Account"
          options={accountOptions}
          placeholder="Select account"
          hint="Spending against this account is tracked toward the limit"
          error={errors.accountId?.message}
          {...register('accountId')}
        />

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>Create Budget</Button>
        </div>
      </form>
    </Modal>
  )
}
