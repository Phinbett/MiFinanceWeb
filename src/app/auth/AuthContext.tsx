import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import { authApi } from '@/app/api/authApi'
import { setTokens, clearTokens } from '@/app/api/axiosInstance'
import type { AuthResponse, LoginRequest, RegisterRequest } from '@/types/auth'
import { debug } from '@/utils/debug'

export interface AuthUser {
  userId: string
  financialProfileId: string
  displayName: string
  email: string
}

const STORAGE_KEY = 'authUser'

function loadStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

function storeUser(user: AuthUser | null) {
  if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  else localStorage.removeItem(STORAGE_KEY)
}

function toAuthUser(response: AuthResponse): AuthUser {
  return {
    userId: response.userId,
    financialProfileId: response.financialProfileId,
    displayName: response.displayName,
    email: response.email,
  }
}

interface AuthContextValue {
  user: AuthUser | null
  financialProfileId: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (data: LoginRequest) => Promise<AuthResponse>
  register: (data: RegisterRequest) => Promise<AuthResponse>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  // The backend has no "who am I" endpoint — the full user record only comes back from
  // register/login/refresh, so we persist it alongside the tokens and rehydrate synchronously.
  const [user, setUser] = useState<AuthUser | null>(() => {
    const stored = loadStoredUser()
    const hasToken = !!localStorage.getItem('accessToken')
    return hasToken ? stored : null
  })

  const login = useCallback(async (data: LoginRequest) => {
    debug.action('Auth', 'Login attempt', { email: data.email })
    const response = await authApi.login(data)
    setTokens(response.accessToken, response.refreshToken)
    const authUser = toAuthUser(response)
    storeUser(authUser)
    setUser(authUser)
    debug.success('Auth', 'Login successful', { userId: response.userId })
    return response
  }, [])

  const register = useCallback(async (data: RegisterRequest) => {
    debug.action('Auth', 'Register attempt', { email: data.email })
    const response = await authApi.register(data)
    setTokens(response.accessToken, response.refreshToken)
    const authUser = toAuthUser(response)
    storeUser(authUser)
    setUser(authUser)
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
    storeUser(null)
    setUser(null)
    debug.info('Auth', 'Tokens cleared — user logged out')
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        financialProfileId: user?.financialProfileId ?? null,
        isAuthenticated: !!user,
        isLoading: false,
        login,
        register,
        logout,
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
