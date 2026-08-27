import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/auth/AuthContext'
import { ACCOUNT_TYPE_LABELS } from '@/utils/format'
import { debug } from '@/utils/debug'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.coerce.number().int().min(0).max(4),
  category: z.string().optional(),
  parentAccountId: z.string().optional(),
  openingBalance: z.coerce.number().default(0),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
}

const TYPE_OPTIONS = Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => ({ value, label }))

export function AccountFormModal({ open, onClose }: Props) {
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
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: { type: 0, openingBalance: 0 },
  })

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      const payload = {
        name: data.name,
        type: data.type as 0 | 1 | 2 | 3 | 4,
        category: data.category || null,
        parentAccountId: data.parentAccountId || null,
        openingBalance: data.openingBalance,
      }
      debug.action('Accounts', `Create account: "${data.name}"`, payload)
      return accountApi.create(financialProfileId!, payload)
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['accounts', financialProfileId] })
      qc.invalidateQueries({ queryKey: ['reports', financialProfileId] })
      toast.success('Account created')
      debug.success('Accounts', 'Account created', result)
      reset()
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to create account')
      debug.error('Accounts', 'Failed to save account', err)
    },
  })

  const parentOptions = accounts.map((a) => ({ value: a.id, label: a.name }))

  return (
    <Modal open={open} onClose={onClose} title="New Account" size="md">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <Input label="Account Name" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-2 gap-4">
          <Select label="Account Type" options={TYPE_OPTIONS} error={errors.type?.message} {...register('type')} />
          <Input label="Category (optional)" placeholder="e.g. Savings, Cash" {...register('category')} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Parent Account (optional)"
            options={[{ value: '', label: 'None (root account)' }, ...parentOptions]}
            {...register('parentAccountId')}
          />
          <Input
            label="Opening Balance"
            type="number"
            step="0.01"
            error={errors.openingBalance?.message}
            {...register('openingBalance')}
          />
        </div>

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>Create Account</Button>
        </div>
      </form>
    </Modal>
  )
}
