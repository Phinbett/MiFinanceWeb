import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { authApi } from '@/app/api/authApi'
import { profileApi } from '@/app/api/profileApi'
import { setTokens, clearTokens } from '@/app/api/axiosInstance'
import type { AuthResponse, LoginRequest, RegisterRequest } from '@/types/auth'
import type { ProfileResponse } from '@/types/profile'
import { debug } from '@/utils/debug'

interface AuthState {
  user: ProfileResponse | null
  isAuthenticated: boolean
  isLoading: boolean
}

interface AuthContextValue extends AuthState {
  login: (data: LoginRequest) => Promise<AuthResponse>
  register: (data: RegisterRequest) => Promise<AuthResponse>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ProfileResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    debug.info('Auth', 'Refreshing user profile from API')
    try {
      const profile = await profileApi.get()
      setUser(profile)
      debug.success('Auth', 'User profile loaded', { name: profile.name, email: profile.email })
    } catch (err) {
      setUser(null)
      debug.error('Auth', 'Failed to load user profile', err)
    }
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (!token) {
      debug.info('Auth', 'No stored token — skipping session restore')
      setIsLoading(false)
      return
    }
    debug.info('Auth', 'Stored token found — restoring session')
    refreshUser().finally(() => setIsLoading(false))
  }, [refreshUser])

  const login = useCallback(async (data: LoginRequest) => {
    debug.action('Auth', 'Login attempt', { email: data.email })
    const response = await authApi.login(data)
    setTokens(response.accessToken, response.refreshToken)
    const profile = await profileApi.get()
    setUser(profile)
    debug.success('Auth', 'Login successful', { userId: response.userId, name: response.name })
    return response
  }, [])

  const register = useCallback(async (data: RegisterRequest) => {
    debug.action('Auth', 'Register attempt', { name: data.name, email: data.email })
    const response = await authApi.register(data)
    setTokens(response.accessToken, response.refreshToken)
    const profile = await profileApi.get()
    setUser(profile)
    debug.success('Auth', 'Registration successful', { userId: response.userId })
    return response
  }, [])

  const logout = useCallback(async () => {
    debug.action('Auth', 'Logout initiated')
    const refreshToken = localStorage.getItem('refreshToken')
    if (refreshToken) {
      try {
        await authApi.logout(refreshToken)
        debug.success('Auth', 'Refresh token revoked on server')
      } catch (err) {
        debug.error('Auth', 'Failed to revoke refresh token (continuing logout)', err)
      }
    }
    clearTokens()
    setUser(null)
    debug.info('Auth', 'Tokens cleared — user logged out')
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
