import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import type { AxiosError } from 'axios'
import { authApi } from '@/app/api/authApi'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { ApiErrorResponse } from '@/types/api'
import { debug } from '@/utils/debug'

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FormValues = z.infer<typeof schema>

export function SecuritySection() {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const mutation = useMutation({
    mutationFn: (data: FormValues) => authApi.changePassword(data),
    onSuccess: () => {
      toast.success('Password updated. All other sessions have been signed out for security.')
      debug.success('Security', 'Password changed')
      reset()
    },
    onError: (err) => {
      const axiosErr = err as AxiosError<ApiErrorResponse>
      const code = axiosErr.response?.data?.code
      debug.error('Security', 'Password change failed', { code })
      if (code === 'INCORRECT_PASSWORD') {
        setError('currentPassword', { message: 'Current password is incorrect' })
      } else {
        toast.error(axiosErr.response?.data?.message ?? 'Failed to update password.')
      }
    },
  })

  return (
    <div className="max-w-md">
      <Card>
        <p className="text-sm font-semibold text-[var(--text)] mb-4">Change Password</p>
        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
          <Input
            label="New Password"
            type="password"
            placeholder="Min 8 characters"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <Input
            label="Confirm New Password"
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <div className="flex gap-2 items-start bg-[var(--primary)]/5 border border-[var(--primary)]/20 rounded-lg p-3">
            <p className="text-xs text-[var(--text-muted)]">
              Changing your password will sign you out of all other devices for security.
            </p>
          </div>

          <Button type="submit" className="w-full" loading={isSubmitting || mutation.isPending}>
            Update Password
          </Button>
        </form>
      </Card>
    </div>
  )
}
