import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { profileApi } from '@/app/api/profileApi'
import { currencyApi } from '@/app/api/currencyApi'
import { authApi } from '@/app/api/authApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/app/auth/AuthContext'
import { Skeleton } from '@/components/ui/Skeleton'
import { debug } from '@/utils/debug'

const profileSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phoneNumber: z.string().optional(),
  timeZone: z.string().optional(),
  preferredCurrencyId: z.string().optional(),
})

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password required'),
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

type ProfileValues = z.infer<typeof profileSchema>
type PasswordValues = z.infer<typeof passwordSchema>

export function ProfilePage() {
  const qc = useQueryClient()
  const { refreshUser, logout } = useAuth()

  const { data: profile, isLoading: profLoading } = useQuery({
    queryKey: QUERY_KEYS.profile,
    queryFn: profileApi.get,
  })

  const { data: currencies = [] } = useQuery({
    queryKey: QUERY_KEYS.currencies,
    queryFn: currencyApi.list,
  })

  const {
    register: regProfile,
    handleSubmit: hProfile,
    reset: resetProfile,
    formState: { isSubmitting: pSubmitting },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema) })

  const {
    register: regPwd,
    handleSubmit: hPwd,
    reset: resetPwd,
    formState: { errors: pwdErrors, isSubmitting: pwdSubmitting },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) })

  useEffect(() => {
    if (profile) {
      resetProfile({
        firstName: profile.firstName ?? '',
        lastName: profile.lastName ?? '',
        phoneNumber: profile.phoneNumber ?? '',
        timeZone: profile.timeZone,
        preferredCurrencyId: profile.preferredCurrencyId,
      })
    }
  }, [profile, resetProfile])

  const updateMutation = useMutation({
    mutationFn: (data: Parameters<typeof profileApi.update>[0]) => {
      debug.action('Profile', 'Update profile', data)
      return profileApi.update(data)
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.profile })
      refreshUser()
      toast.success('Profile updated')
      debug.success('Profile', 'Profile updated', { name: result.name, email: result.email })
    },
    onError: (err) => {
      toast.error('Failed to update profile')
      debug.error('Profile', 'Failed to update profile', err)
    },
  })

  const pwdMutation = useMutation({
    mutationFn: (data: Parameters<typeof profileApi.changePassword>[0]) => {
      debug.action('Profile', 'Change password request')
      return profileApi.changePassword(data)
    },
    onSuccess: async () => {
      toast.success('Password changed. Please sign in again.')
      debug.success('Profile', 'Password changed — all tokens revoked, logging out')
      resetPwd()
      await logout()
    },
    onError: (err) => {
      toast.error('Failed to change password. Check your current password.')
      debug.error('Profile', 'Failed to change password', err)
    },
  })

  const sendVerify = async () => {
    debug.action('Profile', 'Send email verification')
    try {
      await authApi.sendVerification()
      toast.success('Verification email sent')
      debug.success('Profile', 'Verification email sent')
    } catch (err) {
      toast.error('Failed to send verification email')
      debug.error('Profile', 'Failed to send verification email', err)
    }
  }

  const currencyOptions = currencies.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))

  return (
    <div>
      <PageHeader title="Profile" description="Manage your personal information and security" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Info */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              {profile && (
                <Badge variant={profile.emailVerified ? 'success' : 'warning'}>
                  {profile.emailVerified ? 'Email Verified' : 'Unverified Email'}
                </Badge>
              )}
            </CardHeader>

            {profLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10" />)}
              </div>
            ) : (
              <form onSubmit={hProfile((d) => updateMutation.mutate(d))} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input label="First Name" {...regProfile('firstName')} />
                  <Input label="Last Name" {...regProfile('lastName')} />
                </div>
                <Input
                  label="Phone Number"
                  type="tel"
                  placeholder="+1234567890"
                  {...regProfile('phoneNumber')}
                />
                <Input label="Timezone" placeholder="America/New_York" {...regProfile('timeZone')} />
                <Select
                  label="Preferred Currency"
                  options={currencyOptions}
                  {...regProfile('preferredCurrencyId')}
                />

                {!profile?.emailVerified && (
                  <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                    <p className="text-xs text-amber-700 mb-2">Your email is not verified.</p>
                    <Button size="sm" variant="outline" type="button" onClick={sendVerify}>
                      Send Verification Email
                    </Button>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button type="submit" loading={pSubmitting || updateMutation.isPending}>
                    Save Changes
                  </Button>
                </div>
              </form>
            )}
          </Card>

          {/* Change Password */}
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
            </CardHeader>
            <form onSubmit={hPwd((d) => pwdMutation.mutate(d))} className="space-y-4">
              <Input
                label="Current Password"
                type="password"
                error={pwdErrors.currentPassword?.message}
                {...regPwd('currentPassword')}
              />
              <Input
                label="New Password"
                type="password"
                error={pwdErrors.newPassword?.message}
                {...regPwd('newPassword')}
              />
              <Input
                label="Confirm New Password"
                type="password"
                error={pwdErrors.confirmPassword?.message}
                {...regPwd('confirmPassword')}
              />
              <div className="flex justify-end">
                <Button type="submit" loading={pwdSubmitting || pwdMutation.isPending}>
                  Change Password
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Account Summary */}
        {profile && (
          <div className="space-y-4">
            <Card>
              <div className="text-center mb-4">
                <div className="w-16 h-16 rounded-full bg-[var(--primary)] flex items-center justify-center mx-auto mb-3">
                  <span className="text-white text-2xl font-bold">
                    {profile.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <p className="font-semibold text-[var(--text)]">{profile.name}</p>
                <p className="text-sm text-[var(--text-muted)]">{profile.email}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-[var(--border)]">
                {[
                  { label: 'Currency', value: `${profile.currencyCode} (${profile.currencySymbol})` },
                  { label: 'Timezone', value: profile.timeZone },
                  { label: 'Member since', value: new Date(profile.createdAt).getFullYear().toString() },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between text-sm">
                    <span className="text-[var(--text-muted)]">{label}</span>
                    <span className="font-medium text-[var(--text)]">{value}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
