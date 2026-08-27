import { useState, useMemo } from 'react'
import { HiArrowLeft, HiExclamationTriangle } from 'react-icons/hi2'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { formatCurrency } from '@/utils/format'

export interface FundingAccountOption {
  id: string
  name: string
  balance: number
}

interface Props {
  /** What the shortfall is against, e.g. "Rent" project or "Vacation" goal. */
  targetLabel: string
  currentBalance: number
  transactionAmount: number
  fundingAccounts: FundingAccountOption[]
  onAllocate: (fromAccountId: string, amount: number) => void
  onBack: () => void
  loading: boolean
}

/**
 * Allocation Logic UI: shown in place of the transaction form (not a separate modal) once a
 * planning-account transaction is found to exceed the available balance. Continues the same
 * workflow — allocate the shortfall, then the caller re-attempts the original transaction.
 */
export function AllocationShortfallPrompt({
  targetLabel,
  currentBalance,
  transactionAmount,
  fundingAccounts,
  onAllocate,
  onBack,
  loading,
}: Props) {
  const shortfall = Math.max(0, transactionAmount - currentBalance)
  const [fromAccountId, setFromAccountId] = useState(fundingAccounts[0]?.id ?? '')
  const [amountInput, setAmountInput] = useState(shortfall.toFixed(2))

  const selectedAccount = fundingAccounts.find((a) => a.id === fromAccountId)
  const amount = Number(amountInput)

  const error = useMemo(() => {
    if (!fromAccountId) return 'Select a funding account'
    if (!Number.isFinite(amount) || amount <= 0) return 'Enter an amount'
    if (amount < shortfall) return `Allocate at least ${formatCurrency(shortfall)} to cover this transaction`
    if (selectedAccount && amount > selectedAccount.balance) {
      return `${selectedAccount.name} only has ${formatCurrency(selectedAccount.balance)} available`
    }
    return null
  }, [fromAccountId, amount, shortfall, selectedAccount])

  const accountOptions = fundingAccounts.map((a) => ({ value: a.id, label: `${a.name} — ${formatCurrency(a.balance)} available` }))

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-start bg-amber-50 border border-amber-200 rounded-lg p-3">
        <HiExclamationTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-800">
          Insufficient funds in {targetLabel}. Allocate more to continue this transaction.
        </p>
      </div>

      <div className="space-y-2 text-sm bg-gray-50 rounded-lg p-3">
        <div className="flex justify-between">
          <span className="text-[var(--text-muted)]">Current Balance</span>
          <span className="font-medium text-[var(--text)]">{formatCurrency(currentBalance)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--text-muted)]">Transaction Amount</span>
          <span className="font-medium text-[var(--text)]">{formatCurrency(transactionAmount)}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-[var(--border)]">
          <span className="text-[var(--text-muted)]">Additional Required</span>
          <span className="font-bold text-[var(--error)]">{formatCurrency(shortfall)}</span>
        </div>
      </div>

      <Select
        label="Allocate From"
        options={accountOptions}
        placeholder="Select a funding account"
        value={fromAccountId}
        onChange={(e) => setFromAccountId(e.target.value)}
      />
      <Input
        label="Amount to Allocate"
        type="number"
        step="0.01"
        value={amountInput}
        onChange={(e) => setAmountInput(e.target.value)}
        error={error ?? undefined}
      />

      <div className="flex gap-3 justify-end pt-2">
        <Button type="button" variant="ghost" onClick={onBack} disabled={loading}>
          <HiArrowLeft size={14} /> Back
        </Button>
        <Button
          type="button"
          onClick={() => onAllocate(fromAccountId, amount)}
          disabled={!!error}
          loading={loading}
        >
          Allocate
        </Button>
      </div>
    </div>
  )
}
