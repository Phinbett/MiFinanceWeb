import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { authApi } from '@/app/api/authApi'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useState } from 'react'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
})

type FormValues = z.infer<typeof schema>

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: FormValues) => {
    try {
      await authApi.requestPasswordReset(values)
      setSent(true)
    } catch {
      toast.error('Something went wrong. Please try again.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] p-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-8"
      >
        <div className="w-12 h-12 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center mb-6">
          <span className="text-[var(--primary)] text-xl">🔑</span>
        </div>

        {sent ? (
          <div>
            <h2 className="text-xl font-bold text-[var(--text)] mb-2">Check your email</h2>
            <p className="text-sm text-[var(--text-muted)] mb-6">
              If that email is registered, we've sent a reset link. Check your inbox.
            </p>
            <Link to="/login">
              <Button variant="outline" className="w-full">
                Back to Sign In
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-bold text-[var(--text)] mb-1">Forgot password?</h2>
            <p className="text-sm text-[var(--text-muted)] mb-6">
              Enter your email and we'll send you a reset link.
            </p>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input
                label="Email"
                type="email"
                placeholder="you@example.com"
                error={errors.email?.message}
                {...register('email')}
              />
              <Button type="submit" className="w-full" loading={isSubmitting}>
                Send Reset Link
              </Button>
            </form>
            <p className="text-center text-sm text-[var(--text-muted)] mt-5">
              <Link to="/login" className="text-[var(--primary)] hover:underline">
                Back to Sign In
              </Link>
            </p>
          </>
        )}
      </motion.div>
    </div>
  )
}
