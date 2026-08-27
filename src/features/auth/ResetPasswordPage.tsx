import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import type { AxiosError } from 'axios'
import { authApi } from '@/app/api/authApi'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { ApiErrorResponse } from '@/types/api'
import { debug } from '@/utils/debug'

const schema = z
  .object({
    token: z.string().min(1, 'Reset token is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FormValues = z.infer<typeof schema>

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [done, setDone] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { token: searchParams.get('token') ?? '' },
  })

  const onSubmit = async (values: FormValues) => {
    debug.action('Auth/ResetPassword', 'Submitting new password')
    try {
      await authApi.resetPassword(values)
      setDone(true)
      debug.success('Auth/ResetPassword', 'Password reset successfully')
    } catch (err) {
      const axiosErr = err as AxiosError<ApiErrorResponse>
      const code = axiosErr.response?.data?.code
      debug.error('Auth/ResetPassword', 'Reset failed', { code })
      if (code === 'TOKEN_EXPIRED') {
        toast.error('This reset link has expired. Please request a new one.')
      } else if (code === 'INVALID_RESET_TOKEN') {
        toast.error('Invalid or already-used reset token.')
      } else {
        toast.error(axiosErr.response?.data?.message ?? 'Failed to reset password.')
      }
    }
  }

  return (
    <div className="min-h-screen flex bg-[var(--background)]">
      <div className="hidden lg:flex flex-col justify-between w-[420px] bg-[var(--primary)] p-10">
        <div>
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-8">
            <span className="text-white font-bold text-xl">M</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Mi Finance</h1>
          <p className="text-white/70 text-base leading-relaxed">Set a new password for your account.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          {done ? (
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Password updated</h2>
              <p className="text-sm text-[var(--text-muted)] mb-7">
                Your password has been reset successfully. You can now sign in with your new password.
              </p>
              <Button className="w-full" size="lg" onClick={() => navigate('/login')}>
                Go to Sign In
              </Button>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">New password</h2>
              <p className="text-sm text-[var(--text-muted)] mb-7">
                Paste the reset token from your email and choose a new password.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Input
                  label="Reset Token"
                  placeholder="Paste token from email"
                  error={errors.token?.message}
                  {...register('token')}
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

                <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
                  Reset Password
                </Button>
              </form>
            </>
          )}

          <p className="text-center text-sm text-[var(--text-muted)] mt-6">
            <Link to="/forgot-password" className="text-[var(--primary)] font-medium hover:underline">
              Request a new link
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
