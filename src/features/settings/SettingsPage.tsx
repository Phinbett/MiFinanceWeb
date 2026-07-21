import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export function SettingsPage() {
  return (
    <div>
      <PageHeader title="Settings" description="Application preferences" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <Badge variant="info">Profile Settings</Badge>
          </CardHeader>
          <p className="text-sm text-[var(--text-muted)]">
            Manage your personal information, currency preferences, and email verification in the{' '}
            <a href="/profile" className="text-[var(--primary)] hover:underline">Profile</a> section.
          </p>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <p className="text-sm text-[var(--text-muted)]">
            Configure notification preferences in the{' '}
            <a href="/notifications" className="text-[var(--primary)] hover:underline">Notifications</a> section.
          </p>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>About Mi Finance</CardTitle>
          </CardHeader>
          <div className="space-y-2 text-sm text-[var(--text-secondary)]">
            <p>Version 1.0.0</p>
            <p>A comprehensive personal finance management application.</p>
            <p className="text-xs text-[var(--text-muted)]">
              Track income, expenses, budgets, recurring transactions, and more.
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}
