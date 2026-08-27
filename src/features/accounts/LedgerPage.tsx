import { useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { HiArrowLeft } from 'react-icons/hi2'
import { accountApi } from '@/app/api/accountApi'
import { transactionApi } from '@/app/api/transactionApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatCurrency, formatDate, TRANSACTION_TYPE_LABELS } from '@/utils/format'
import { useAuth } from '@/app/auth/AuthContext'

/**
 * The backend has no dedicated ledger/statement endpoint yet (see API Reference §8). This page
 * derives a per-account ledger client-side: filter the profile's transactions to ones touching
 * this account, then walk them in date order accumulating a running balance using the same
 * convention the backend uses — balance = openingBalance + Σdebit − Σcredit.
 */
export function LedgerPage() {
  const { id } = useParams<{ id: string }>()
  const { financialProfileId } = useAuth()
  const navigate = useNavigate()

  const { data: account, isLoading: accountLoading } = useQuery({
    queryKey: QUERY_KEYS.account(financialProfileId!, id!),
    queryFn: () => accountApi.get(financialProfileId!, id!),
    enabled: !!financialProfileId && !!id,
  })

  const { data: transactions = [], isLoading: txLoading } = useQuery({
    queryKey: QUERY_KEYS.transactions(financialProfileId!),
    queryFn: () => transactionApi.list(financialProfileId!),
    enabled: !!financialProfileId,
  })

  const entries = useMemo(() => {
    if (!id || !account) return []
    const relevant = transactions
      .filter((t) => t.debitAccountId === id || t.creditAccountId === id)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    let running = account.openingBalance
    return relevant.map((t) => {
      const isDebit = t.debitAccountId === id
      running += isDebit ? t.amount : -t.amount
      return { ...t, isDebit, runningBalance: running }
    })
  }, [transactions, id, account])

  const isLoading = accountLoading || txLoading

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">{account?.name ?? 'Account Ledger'}</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">Transaction history with running balance</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => navigate('/accounts')}>
          <HiArrowLeft size={14} /> Back
        </Button>
      </div>

      {account && (
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card>
            <p className="text-xs text-[var(--text-muted)] mb-1">Opening Balance</p>
            <p className="text-lg font-bold text-[var(--text)]">{formatCurrency(account.openingBalance)}</p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--text-muted)] mb-1">Current Balance</p>
            <p className="text-lg font-bold text-[var(--primary)]">
              {formatCurrency(entries.length > 0 ? entries[entries.length - 1].runningBalance : account.openingBalance)}
            </p>
          </Card>
        </div>
      )}

      <Card padding="none">
        <CardHeader className="px-5 py-4 border-b border-[var(--border)]">
          <CardTitle>Ledger Entries</CardTitle>
          <span className="text-xs text-[var(--text-muted)]">{entries.length} entries</span>
        </CardHeader>

        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : entries.length === 0 ? (
          <EmptyState title="No entries" description="No transactions found for this account" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Date</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Description</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Type</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Debit</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Credit</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-[var(--text-secondary)] whitespace-nowrap">{formatDate(entry.date)}</td>
                    <td className="px-4 py-3">
                      <p className="text-[var(--text)] font-medium">{entry.description ?? TRANSACTION_TYPE_LABELS[entry.type]}</p>
                      {entry.reference && <p className="text-xs text-[var(--text-muted)]">Ref: {entry.reference}</p>}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)] text-xs">{TRANSACTION_TYPE_LABELS[entry.type]}</td>
                    <td className="px-4 py-3 text-right text-green-600 font-medium">
                      {entry.isDebit ? formatCurrency(entry.amount) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-red-500 font-medium">
                      {!entry.isDebit ? formatCurrency(entry.amount) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[var(--text)]">
                      {formatCurrency(entry.runningBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
