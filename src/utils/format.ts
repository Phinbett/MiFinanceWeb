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
  3: 'Adjustment',
}

export const ACCOUNT_CATEGORY_LABELS: Record<number, string> = {
  0: 'Asset',
  1: 'Liability',
  2: 'Equity',
  3: 'Income',
  4: 'Expense',
}

export const FREQUENCY_LABELS: Record<number, string> = {
  0: 'Daily',
  1: 'Weekly',
  2: 'Monthly',
}

export const NOTIFICATION_TYPE_LABELS: Record<number, string> = {
  0: 'Password Reset',
  1: 'Email Verification',
  2: 'Reminder',
  3: 'System',
  4: 'Security',
}
