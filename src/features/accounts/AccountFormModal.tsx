import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { accountApi } from '@/app/api/accountApi'
import { currencyApi } from '@/app/api/currencyApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import type { FinancialAccountResponse } from '@/types/account'
import { debug } from '@/utils/debug'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  accountTypeId: z.string().min(1, 'Account type is required'),
  parentAccountId: z.string().optional(),
  openingBalance: z.coerce.number().default(0),
  currencyId: z.string().optional(),
  displayOrder: z.coerce.number().default(0),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
  account?: FinancialAccountResponse | null
}

export function AccountFormModal({ open, onClose, account }: Props) {
  const qc = useQueryClient()
  const isEdit = !!account

  const { data: types = [] } = useQuery({
    queryKey: QUERY_KEYS.accountTypes,
    queryFn: accountApi.listTypes,
    enabled: open,
  })

  const { data: currencies = [] } = useQuery({
    queryKey: QUERY_KEYS.currencies,
    queryFn: currencyApi.list,
    enabled: open,
  })

  const { data: accounts = [] } = useQuery({
    queryKey: QUERY_KEYS.accounts,
    queryFn: accountApi.list,
    enabled: open,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: { openingBalance: 0, displayOrder: 0 },
  })

  useEffect(() => {
    if (account) {
      reset({
        name: account.name,
        description: account.description ?? '',
        accountTypeId: account.accountTypeId,
        parentAccountId: account.parentAccountId ?? '',
        openingBalance: account.openingBalance,
        currencyId: account.currencyId ?? '',
        displayOrder: account.displayOrder,
      })
    } else {
      reset({ name: '', description: '', accountTypeId: '', parentAccountId: '', openingBalance: 0, currencyId: '', displayOrder: 0 })
    }
  }, [account, reset])

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      const payload = {
        ...data,
        parentAccountId: data.parentAccountId || null,
        currencyId: data.currencyId || null,
      }
      if (isEdit) {
        debug.action('Accounts', `Update account: "${account!.name}"`, { id: account!.id, payload })
        return accountApi.update(account!.id, payload)
      }
      debug.action('Accounts', `Create account: "${data.name}"`, payload)
      return accountApi.create(payload)
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['accounts'] })
      toast.success(isEdit ? 'Account updated' : 'Account created')
      debug.success('Accounts', isEdit ? 'Account updated' : 'Account created', result)
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to save account')
      debug.error('Accounts', 'Failed to save account', err)
    },
  })

  const typeOptions = types.map((t) => ({ value: t.id, label: t.name }))
  const currencyOptions = currencies.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))
  const parentOptions = accounts
    .filter((a) => a.id !== account?.id)
    .map((a) => ({ value: a.id, label: a.name }))

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Account' : 'New Account'} size="md">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <Input label="Account Name" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-2 gap-4">
  <div className="space-y-4">
        <Input label="Description" error={errors.description?.message} {...register('description')} />
        <Select
          label="Account Type"
          options={typeOptions}
          placeholder="Select type"
          error={errors.accountTypeId?.message}
          {...register('accountTypeId')}
        /> 
        <Select
          label="Currency (optional)"
          options={[{ value: '', label: 'Default (user currency)' }, ...currencyOptions]}
          {...register('currencyId')}
        />
        </div>
  <div className="space-y-4">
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
        <Input
          label="Display Order"
          type="number"
          error={errors.displayOrder?.message}
          {...register('displayOrder')}
        />
  </div>
</div>

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>
            {isEdit ? 'Save Changes' : 'Create Account'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
