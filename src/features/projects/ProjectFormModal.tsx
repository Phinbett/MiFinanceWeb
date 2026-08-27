import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { projectApi } from '@/app/api/projectApi'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/auth/AuthContext'
import { debug } from '@/utils/debug'

const schema = z.object({
  accountId: z.string().min(1, 'Account is required'),
  name: z.string().min(1, 'Name is required'),
  expectedCompletionDate: z.string().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
}

export function ProjectFormModal({ open, onClose }: Props) {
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
    mutationFn: (data: FormValues) => {
      debug.action('Projects', `Create project: "${data.name}"`, data)
      return projectApi.create(financialProfileId!, {
        accountId: data.accountId,
        name: data.name,
        expectedCompletionDate: data.expectedCompletionDate ? new Date(data.expectedCompletionDate).toISOString() : undefined,
        notes: data.notes || undefined,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['financial-plans', financialProfileId] })
      toast.success('Project created')
      reset()
      onClose()
    },
    onError: (err) => {
      toast.error('Failed to create project — name may already be in use')
      debug.error('Projects', 'Failed to create project', err)
    },
  })

  const accountOptions = accounts.filter((a) => !a.isSystem).map((a) => ({ value: a.id, label: a.name }))

  // Sync react-hook-form's value with the browser's default selection once options load async.
  const accountId = watch('accountId')
  useEffect(() => {
    if (!accountId && accountOptions.length > 0) {
      setValue('accountId', accountOptions[0].value, { shouldValidate: false })
    }
  }, [accountOptions, accountId, setValue])

  return (
    <Modal open={open} onClose={onClose} title="New Project" size="md">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <Input label="Project Name" placeholder="e.g. Vacation" error={errors.name?.message} {...register('name')} />
        <Select
          label="Associated Account"
          options={accountOptions}
          placeholder="Select account"
          error={errors.accountId?.message}
          {...register('accountId')}
        />
        <Input label="Expected Completion (optional)" type="date" {...register('expectedCompletionDate')} />
        <Input label="Notes (optional)" {...register('notes')} />

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting || mutation.isPending}>Create Project</Button>
        </div>
      </form>
    </Modal>
  )
}
