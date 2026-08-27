import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { loanApi } from '@/app/api/loanApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/auth/AuthContext'
import { debug } from '@/utils/debug'

const schema = z
  .object({
    name: z.string().min(1, 'Name is required'),
    lenderName: z.string().min(1, 'Lender is required'),
    principalAmount: z.coerce.number().positive('Loan amount must be greater than zero'),
    totalPayable: z.coerce.number().positive('Total payable must be greater than zero'),
    destinationAccountId: z.string().min(1, 'Destination account is required'),
    date: z.string().min(1, 'Date is required'),
    notes: z.string().optional(),
  })
  .refine((d) => d.totalPayable >= d.principalAmount, {
    message: 'Total payable must be at least the loan amount',
    path: ['totalPayable'],
  })

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
}

export function LoanFormModal({ open, onClose }: Props) {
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

  const principal = watch('principalAmount')
  const totalPayable = watch('totalPayable')
  const interest = (Number(totalPayable) || 0) - (Number(principal) || 0)

  const mutation = useMutation({
    mutationFn: (data: FormValues) => {
      debug.action('Loans', `Create loan: "${data.name}"`, data)
      return loanApi.create(financialProfileId!, { ...data, date: new Date(data.date).toISOString(), notes: data.notes || undefined })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['loans', financialProfileId] })
      qc.invalidateQueries({ queryKey: ['accounts', financialProfileId] })
      qc.invalidateQueries({ queryKey: ['reports', financialProfileId] })
      toast.success('Loan created and destination account funded')
      reset()
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to create loan')
      debug.error('Loans', 'Failed to create loan', err)
    },
  })

  const accountOptions = accounts.filter((a) => !a.isSystem).map((a) => ({ value: a.id, label: a.name }))

  // Sync react-hook-form's value with the browser's default selection once options load async.
  const destinationAccountId = watch('destinationAccountId')
  useEffect(() => {
    if (!destinationAccountId && accountOptions.length > 0) {
      setValue('destinationAccountId', accountOptions[0].value, { shouldValidate: false })
    }
  }, [accountOptions, destinationAccountId, setValue])

  return (
    <Modal open={open} onClose={onClose} title="New Loan" size="md">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input label="Loan Name" placeholder="e.g. Car Loan" error={errors.name?.message} {...register('name')} />
          <Input label="Lender" placeholder="e.g. ABC Bank" error={errors.lenderName?.message} {...register('lenderName')} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Loan Amount" type="number" step="0.01" error={errors.principalAmount?.message} {...register('principalAmount')} />
          <Input label="Total Payable" type="number" step="0.01" error={errors.totalPayable?.message} {...register('totalPayable')} />
        </div>
        {interest > 0 && (
          <p className="text-xs text-[var(--text-muted)] -mt-2">Interest: {interest.toFixed(2)}</p>
        )}
        <Select
          label="Destination Account"
          options={accountOptions}
          placeholder="Select account to fund"
          error={errors.destinationAccountId?.message}
          {...register('destinationAccountId')}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Date" type="date" error={errors.date?.message} {...register('date')} />
          <Input label="Notes (optional)" {...register('notes')} />
        </div>

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>Create Loan</Button>
        </div>
      </form>
    </Modal>
  )
}
