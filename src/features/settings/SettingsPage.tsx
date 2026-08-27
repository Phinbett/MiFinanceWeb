import { useState } from 'react'
import { HiUser, HiShieldCheck, HiBell } from 'react-icons/hi2'
import { cn } from '@/utils/cn'
import { ProfileSection } from './ProfileSection'
import { SecuritySection } from './SecuritySection'
import { NotificationPreferencesSection } from './NotificationPreferencesSection'

const TABS = [
  { key: 'profile', label: 'Profile', icon: HiUser },
  { key: 'security', label: 'Security', icon: HiShieldCheck },
  { key: 'notifications', label: 'Notifications', icon: HiBell },
] as const

type TabKey = (typeof TABS)[number]['key']

export function SettingsPage() {
  const [tab, setTab] = useState<TabKey>('profile')

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-[var(--text)]">Settings</h1>
        <p className="text-sm text-[var(--text-muted)] mt-0.5">Manage your profile, security and notification preferences</p>
      </div>

      <div className="flex gap-1.5 flex-wrap mb-6">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap flex items-center gap-1.5',
              tab === key
                ? 'bg-[var(--primary)] text-white'
                : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--primary)]',
            )}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && <ProfileSection />}
      {tab === 'security' && <SecuritySection />}
      {tab === 'notifications' && <NotificationPreferencesSection />}
    </div>
  )
}
