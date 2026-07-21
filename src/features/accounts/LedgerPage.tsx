import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { HiArrowLeft } from 'react-icons/hi2'
import { accountApi } from '@/app/api/accountApi'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Input } from '@/components/ui/Input'
import { formatCurrency, formatDate } from '@/utils/format'

export function LedgerPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const { data: ledger, isLoading } = useQuery({
    queryKey: [...QUERY_KEYS.accountLedger(id!), from, to],
    queryFn: () => accountApi.ledger(id!, from || undefined, to || undefined),
    enabled: !!id,
  })

  const { data: balance } = useQuery({
    queryKey: QUERY_KEYS.accountBalance(id!),
    queryFn: () => accountApi.balance(id!),
    enabled: !!id,
  })

  const sym = ledger?.currencySymbol ?? '$'

  return (
    <div>
      <PageHeader
        title={ledger?.accountName ?? 'Account Ledger'}
        description="Transaction history with running balance"
        actions={
          <Button variant="ghost" size="sm" onClick={() => navigate('/accounts')}>
            <HiArrowLeft size={14} /> Back
          </Button>
        }
      />

      {/* Balance Summary */}
      {balance && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Opening Balance', value: balance.openingBalance },
            { label: 'Total Inflows', value: balance.totalInflows },
            { label: 'Total Outflows', value: balance.totalOutflows },
            { label: 'Current Balance', value: balance.currentBalance },
          ].map(({ label, value }) => (
            <Card key={label}>
              <p className="text-xs text-[var(--text-muted)] mb-1">{label}</p>
              <p className="text-lg font-bold text-[var(--text)]">{formatCurrency(value, sym)}</p>
            </Card>
          ))}
        </div>
      )}

      {/* Filters */}
      <Card className="mb-4">
        <div className="flex gap-3 items-end flex-wrap">
          <Input
            label="From Date"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-36"
          />
          <Input
            label="To Date"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-36"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setFrom(''); setTo('') }}
          >
            Clear
          </Button>
        </div>
      </Card>

      <Card padding="none">
        <CardHeader className="px-5 py-4 border-b border-[var(--border)]">
          <CardTitle>Ledger Entries</CardTitle>
          <span className="text-xs text-[var(--text-muted)]">
            {ledger?.entries.length ?? 0} entries
          </span>
        </CardHeader>

        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : (ledger?.entries ?? []).length === 0 ? (
          <EmptyState title="No entries" description="No transactions found for this account" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Date</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Description</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Counterpart</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Debit</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Credit</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {ledger!.entries.map((entry) => (
                  <tr key={entry.entryId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-[var(--text-secondary)] whitespace-nowrap">
                      {formatDate(entry.transactionDate)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[var(--text)] font-medium">{entry.description}</p>
                      {entry.notes && (
                        <p className="text-xs text-[var(--text-muted)]">{entry.notes}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)] text-xs">
                      {entry.counterpartAccountName ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-red-500 font-medium">
                      {!entry.isCredit ? formatCurrency(entry.amount, sym) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-green-600 font-medium">
                      {entry.isCredit ? formatCurrency(entry.amount, sym) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[var(--text)]">
                      {formatCurrency(entry.runningBalance, sym)}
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
