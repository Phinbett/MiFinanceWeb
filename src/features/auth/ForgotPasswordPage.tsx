import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { authApi } from '@/app/api/authApi'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { debug } from '@/utils/debug'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
})

type FormValues = z.infer<typeof schema>

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: FormValues) => {
    debug.action('Auth/ForgotPassword', 'Requesting password reset', { email: values.email })
    try {
      await authApi.requestPasswordReset(values)
      setSubmittedEmail(values.email)
      setSent(true)
      debug.success('Auth/ForgotPassword', 'Reset request accepted')
    } catch {
      // The backend always returns 200 for this endpoint; a network/5xx error is the only failure path.
      toast.error('Something went wrong. Please try again.')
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
          <p className="text-white/70 text-base leading-relaxed">
            We'll help you get back into your account.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          {sent ? (
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Check your email</h2>
              <p className="text-sm text-[var(--text-muted)] mb-7">
                If an account exists for <span className="font-medium text-[var(--text)]">{submittedEmail}</span>,
                you'll receive a password reset link within a few minutes.
              </p>
              <Link to="/login">
                <Button variant="outline" className="w-full">Back to Sign In</Button>
              </Link>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Reset password</h2>
              <p className="text-sm text-[var(--text-muted)] mb-7">
                Enter the email linked to your account and we'll send you a reset link.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Input
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  error={errors.email?.message}
                  {...register('email')}
                />

                <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
                  Send Reset Link
                </Button>
              </form>
            </>
          )}

          <p className="text-center text-sm text-[var(--text-muted)] mt-6">
            <Link to="/login" className="text-[var(--primary)] font-medium hover:underline">
              Back to Sign In
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
