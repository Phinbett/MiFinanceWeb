import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '@/app/auth/AuthContext'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { AxiosError } from 'axios'
import type { ApiErrorResponse } from '@/types/api'
import { debug } from '@/utils/debug'

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain uppercase')
    .regex(/[0-9]/, 'Must contain number')
    .regex(/[^a-zA-Z0-9]/, 'Must contain special character'),
})

type FormValues = z.infer<typeof schema>

export function RegisterPage() {
  const { register: authRegister } = useAuth()
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: FormValues) => {
    debug.action('Auth/Register', 'Register form submitted', { name: values.name, email: values.email })
    try {
      await authRegister(values)
      toast.success('Account created! Welcome to Mi Finance.')
      debug.success('Auth/Register', 'Registration succeeded — navigating to dashboard')
      navigate('/dashboard')
    } catch (err) {
      const axiosErr = err as AxiosError<ApiErrorResponse>
      const code = axiosErr.response?.data?.code
      debug.error('Auth/Register', 'Registration failed', { code, message: axiosErr.response?.data?.message })
      if (code === 'EMAIL_ALREADY_EXISTS') {
        toast.error('An account with this email already exists.')
      } else {
        toast.error(axiosErr.response?.data?.message ?? 'Registration failed.')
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
          <p className="text-white/70 text-base leading-relaxed">
            Join thousands of people who track their finances smarter.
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
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-[var(--primary)] flex items-center justify-center">
              <span className="text-white font-bold">M</span>
            </div>
            <span className="text-lg font-bold text-[var(--text)]">Mi Finance</span>
          </div>

          <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Create account</h2>
          <p className="text-sm text-[var(--text-muted)] mb-7">Start your financial journey</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Full Name"
              placeholder="Jane Doe"
              autoComplete="name"
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Min 8 chars, upper, number, symbol"
              autoComplete="new-password"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-[var(--text-muted)] mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-[var(--primary)] font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
