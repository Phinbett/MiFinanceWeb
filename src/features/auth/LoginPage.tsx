import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '@/app/auth/AuthContext'
import type { AxiosError } from 'axios'
import type { LoginFailureResponse } from '@/types/auth'
import { useState } from 'react'
import { debug } from '@/utils/debug'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: FormValues) => {
    debug.action('Auth/Login', 'Login form submitted', { email: values.email })
    try {
      await login(values)
      debug.success('Auth/Login', 'Login succeeded — navigating to dashboard')
      navigate('/dashboard')
    } catch (err) {
      const axiosErr = err as AxiosError<LoginFailureResponse>
      const data = axiosErr.response?.data
      debug.error('Auth/Login', 'Login failed', { errorCode: data?.errorCode, remainingAttempts: data?.remainingAttempts, isLocked: data?.isLocked })
      if (data?.errorCode === 'ACCOUNT_LOCKED') {
        toast.error(`Account locked. Try again in ${Math.ceil((data.remainingSeconds ?? 0) / 60)} min.`)
      } else if (data?.message) {
        toast.error(data.message)
        if (data.remainingAttempts !== undefined && data.remainingAttempts > 0) {
          setError('password', { message: `${data.remainingAttempts} attempts remaining` })
        }
      } else {
        toast.error('Login failed. Please try again.')
      }
    }
  }

  return (
    <div className="min-h-screen flex bg-[url('./assets/Background.jpg')] bg-cover bg-center p-6 lg:p-24 gap-6 lg:gap-24 overflow-hidden">
      {/* Left panel - Branding with Glass Container */}
      <div className="hidden lg:flex flex-1 items-center justify-center relative hover:scale-[1.05] transition-transform duration-300">
  {/* Glass container for left side */}
  <div className="absolute inset-0 rounded-3xl bg-black/20 backdrop-blur-[5px] border border-white/20 shadow-2xl shadow-black/20" />
  <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/10 via-transparent to-transparent" />
  <div className="absolute inset-0 rounded-3xl shadow-[inset_0_0_80px_rgba(255,255,255,0.05)]" />
  
  {/* Decorative glass orbs inside */}
  <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-black/10 blur-3xl" />
  <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-black/5 blur-3xl" />
  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-white/5 blur-2xl" />
  
  <motion.div
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.5, ease: "easeOut" }}
    className="relative z-10 max-w-md p-10 w-full flex flex-col justify-between min-h-[500px]"
  >
    {/* Top Section - Brand */}
    <div>
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/20 shadow-2xl">
          <span className="text-white font-bold text-2xl">M</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Mi Finance</h1>
          <p className="text-white/40 text-xs tracking-wider uppercase">Personal Finance Platform</p>
        </div>
      </div>

      {/* Welcome Message */}
      <div className="space-y-3 mb-8">
        <h2 className="text-3xl font-bold text-white leading-tight">
          Welcome Back
        </h2>
        <p className="text-white/60 text-sm leading-relaxed">
          Sign in to access your financial dashboard, track your spending, 
          and manage your budgets in one place.
        </p>
      </div>

      {/* Quick Stats or Value Props - Minimal */}
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center p-3 rounded-xl bg-white/5 border border-white/10">
          <p className="text-white text-lg font-bold">100%</p>
          <p className="text-white/30 text-[10px] uppercase tracking-wider">Secure</p>
        </div>
        <div className="text-center p-3 rounded-xl bg-white/5 border border-white/10">
          <p className="text-white text-lg font-bold">24/7</p>
          <p className="text-white/30 text-[10px] uppercase tracking-wider">Access</p>
        </div>
        <div className="text-center p-3 rounded-xl bg-white/5 border border-white/10">
          <p className="text-white text-lg font-bold">Free</p>
          <p className="text-white/30 text-[10px] uppercase tracking-wider">To Use</p>
        </div>
      </div>
    </div>

    {/* Bottom Section - Footer Links */}
    <div className="mt-10 pt-6 border-t border-white/10">
      <div className="flex flex-col gap-4">
        {/* Social Media Links */}
        <div className="flex items-center justify-center gap-4">
          <a 
            href="#" 
            className="text-white/40 hover:text-white/80 transition-colors text-sm"
            aria-label="Twitter"
          >
            X
          </a>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <a 
            href="#" 
            className="text-white/40 hover:text-[#D8E9A8] transition-colors text-sm"
            aria-label="LinkedIn"
          >
            LinkedIn
          </a>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <a 
            href="#" 
            className="text-white/40 hover:text-[#D8E9A8] transition-colors text-sm"
            aria-label="GitHub"
          >
            GitHub
          </a>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <a 
            href="#" 
            className="text-white/40 hover:text-[#D8E9A8] transition-colors text-sm"
            aria-label="YouTube"
          >
            YouTube
          </a>
        </div>

        {/* Legal Links */}
        <div className="flex items-center justify-center gap-4 text-xs text-white/30">
          <span>© 2024 Mi Finance</span>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <Link to="/privacy" className="hover:text-[#D8E9A8] transition-colors">
            Privacy
          </Link>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <Link to="/terms" className="hover:text-[#D8E9A8] transition-colors">
            Terms
          </Link>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <Link to="/cookies" className="hover:text-[#D8E9A8] transition-colors">
            Cookies
          </Link>
        </div>
      </div>
    </div>
  </motion.div>
</div>

      {/* Right panel - Login Form with Glass Container */}
      <div className="flex-1 flex items-center justify-center relative hover:scale-[1.05] transition-transform duration-300">
        {/* Glass container for right side */}
        <div className="absolute inset-0 rounded-3xl bg-black/20 backdrop-blur-[5px] border border-white/20 shadow-2xl shadow-black/20" />
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/10 via-transparent to-transparent" />
        <div className="absolute inset-0 rounded-3xl shadow-[inset_0_0_80px_rgba(255,255,255,0.05)]" />
        
        {/* Decorative glass elements */}
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-black/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-black/5 blur-3xl" />
        
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-sm relative z-10 p-8"
        >
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-black/10 backdrop-blur-sm flex items-center justify-center border border-white/20">
              <span className="text-white font-bold">M</span>
            </div>
            <span className="text-lg font-bold text-white">Mi Finance</span>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-1">Welcome back</h2>
            <p className="text-white/60 text-sm">Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white/70 mb-1.5">
                Email
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full px-4 py-3 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-transparent transition-all duration-300"
                {...register('email')}
              />
              {errors.email?.message && (
                <p className="mt-1.5 text-sm text-red-300/80">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full px-4 py-3 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-transparent transition-all duration-300 pr-16"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-white/50 hover:text-[#D8E9A8] font-medium transition-colors"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {errors.password?.message && (
                <p className="mt-1.5 text-sm text-red-300/80">{errors.password.message}</p>
              )}
            </div>

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs text-white/60 hover:text-[#D8E9A8] transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-white text-[#1E5128] font-medium hover:bg-[#D8E9A8] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group"
            >
              <span className="relative z-10">
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/20 to-green-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
            </button>
          </form>

          <p className="text-center text-sm text-white/50 mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-white/80 font-medium hover:text-[#D8E9A8] transition-colors">
              Create one
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}