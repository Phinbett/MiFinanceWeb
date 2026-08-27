import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { goalApi } from '@/app/api/goalApi'
import { financialPlanApi } from '@/app/api/financialPlanApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/auth/AuthContext'
import { debug } from '@/utils/debug'

const schema = z.object({
  savingsAccountId: z.string().min(1, 'Savings account is required'),
  name: z.string().min(1, 'Name is required'),
  targetAmount: z.coerce.number().positive('Target amount must be greater than zero'),
  targetDate: z.string().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
}

export function GoalFormModal({ open, onClose }: Props) {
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
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) as never })

  const mutation = useMutation({
    mutationFn: async (data: FormValues) => {
      debug.action('Goals', `Create goal: "${data.name}"`, data)
      const goal = await goalApi.create(financialProfileId!, {
        savingsAccountId: data.savingsAccountId,
        name: data.name,
        targetAmount: data.targetAmount,
        targetDate: data.targetDate ? new Date(data.targetDate).toISOString() : undefined,
        notes: data.notes || undefined,
      })
      // Goals are created Draft — activate immediately so they can receive allocations right away.
      return financialPlanApi.activate(financialProfileId!, goal.id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['financial-plans', financialProfileId] })
      toast.success('Goal created')
      debug.success('Goals', 'Goal created and activated')
      reset()
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to create goal')
      debug.error('Goals', 'Failed to create goal', err)
    },
  })

  // GOAL-VAL-003: goals must be associated with a Savings account.
  const savingsOptions = accounts
    .filter((a) => (a.category ?? '').toLowerCase() === 'savings')
    .map((a) => ({ value: a.id, label: a.name }))

  // The <select> auto-selects its first option once savingsOptions loads (async, after this field
  // has already registered), but react-hook-form's own value stays empty since no change event
  // fired — sync it explicitly so the visible selection and the submitted value agree.
  const savingsAccountId = watch('savingsAccountId')
  useEffect(() => {
    if (!savingsAccountId && savingsOptions.length > 0) {
      setValue('savingsAccountId', savingsOptions[0].value, { shouldValidate: false })
    }
  }, [savingsOptions, savingsAccountId, setValue])

  return (
    <Modal open={open} onClose={onClose} title="New Goal" size="md">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <Input label="Goal Name" placeholder="e.g. Emergency Fund" error={errors.name?.message} {...register('name')} />
        <Select
          label="Savings Account"
          options={savingsOptions}
          placeholder={savingsOptions.length === 0 ? 'No Savings accounts — create one first' : 'Select savings account'}
          error={errors.savingsAccountId?.message}
          {...register('savingsAccountId')}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Target Amount" type="number" step="0.01" error={errors.targetAmount?.message} {...register('targetAmount')} />
          <Input label="Target Date (optional)" type="date" {...register('targetDate')} />
        </div>
        <Input label="Notes (optional)" {...register('notes')} />

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>Create Goal</Button>
        </div>
      </form>
    </Modal>
  )
}
