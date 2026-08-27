import { format, formatDistanceToNow, parseISO } from 'date-fns'

export function formatCurrency(
  amount: number,
  symbol = '$',
): string {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount))
  const sign = amount < 0 ? '-' : ''
  return `${sign}${symbol}${formatted}`
}

export function formatDate(dateStr: string, fmt = 'MMM d, yyyy'): string {
  try {
    return format(parseISO(dateStr), fmt)
  } catch {
    return dateStr
  }
}

export function formatDateTime(dateStr: string): string {
  return formatDate(dateStr, 'MMM d, yyyy h:mm a')
}

export function formatRelative(dateStr: string): string {
  try {
    return formatDistanceToNow(parseISO(dateStr), { addSuffix: true })
  } catch {
    return dateStr
  }
}

export function formatPercent(value: number, total: number): number {
  if (total === 0) return 0
  return Math.min(100, Math.round((value / total) * 100))
}

export const TRANSACTION_TYPE_LABELS: Record<number, string> = {
  0: 'Income',
  1: 'Expense',
  2: 'Transfer',
  3: 'Opening Balance',
  4: 'Manual Adjustment',
  5: 'Daily Log',
  6: 'Recurring',
}

export const ACCOUNT_TYPE_LABELS: Record<number, string> = {
  0: 'Asset',
  1: 'Liability',
  2: 'Income',
  3: 'Expense',
  4: 'Equity',
}

export const FINANCIAL_PLAN_TYPE_LABELS: Record<number, string> = {
  0: 'Goal',
  1: 'Project',
  2: 'Obligation',
}

export const FINANCIAL_PLAN_STATUS_LABELS: Record<number, string> = {
  0: 'Draft',
  1: 'Active',
  2: 'Completed',
  3: 'Cancelled',
  4: 'Archived',
}

export const LOAN_STATUS_LABELS: Record<number, string> = {
  0: 'Draft',
  1: 'Active',
  2: 'Completed',
  3: 'Archived',
}

export const NOTIFICATION_TYPE_LABELS: Record<number, string> = {
  0: 'Security',
  1: 'Transaction Recorded',
  2: 'Transaction Failed',
  3: 'Obligation Due',
  4: 'Budget Breached',
}

export const LOAN_ADJUSTMENT_TYPE_LABELS: Record<number, string> = {
  0: 'Penalty',
  1: 'Administrative Fee',
  2: 'Waiver',
  3: 'Correction',
  4: 'Other',
}
