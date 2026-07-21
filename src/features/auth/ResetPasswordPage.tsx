import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { authApi } from '@/app/api/authApi'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { AxiosError } from 'axios'
import type { ApiErrorResponse } from '@/types/api'

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8)
      .regex(/[A-Z]/)
      .regex(/[0-9]/)
      .regex(/[^a-zA-Z0-9]/),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FormValues = z.infer<typeof schema>

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: FormValues) => {
    try {
      await authApi.resetPassword({ token, ...values })
      toast.success('Password reset successfully. Please sign in.')
      navigate('/login')
    } catch (err) {
      const axiosErr = err as AxiosError<ApiErrorResponse>
      toast.error(axiosErr.response?.data?.message ?? 'Reset failed.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] p-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-8"
      >
        <h2 className="text-xl font-bold text-[var(--text)] mb-1">Reset password</h2>
        <p className="text-sm text-[var(--text-muted)] mb-6">Choose a new secure password.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="New Password"
            type="password"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <Input
            label="Confirm Password"
            type="password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          <Button type="submit" className="w-full" loading={isSubmitting}>
            Reset Password
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--text-muted)] mt-5">
          <Link to="/login" className="text-[var(--primary)] hover:underline">
            Back to Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
