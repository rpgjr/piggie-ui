import type { Transaction } from '@/types/transaction'
import { formatPeso } from '@/utils/money'

/** How a log entry reads: its type pill, who paid, and where it stands with the shared pool. */
export function typeOf(t: Transaction) {
  if (t.type === 'INCOME') return { label: 'Income', tone: 'neutral' as const }
  if (t.type === 'REIMBURSEMENT') return { label: 'Payout', tone: 'neutral' as const }
  if (t.spendType === 'NEED') return { label: 'Need', tone: 'info' as const }
  if (t.spendType === 'WANT') return { label: 'Want', tone: 'warning' as const }
  return { label: 'Expense', tone: 'neutral' as const }
}

export function payerOf(t: Transaction) {
  if (t.type === 'INCOME') return t.createdByName
  if (t.type === 'REIMBURSEMENT') return 'Shared pool'
  return t.paidByName ?? 'Shared pool'
}

/** Where an entry stands: money added, deducted from the pool, waiting to be paid back, or paid back. */
export function statusOf(t: Transaction): {
  label: string
  tone: 'primary' | 'info' | 'warning' | 'neutral'
  sub?: string
} {
  if (t.type === 'INCOME') return { label: 'Added', tone: 'primary' }
  if (t.type === 'REIMBURSEMENT') return { label: 'Payout', tone: 'neutral', sub: 'Deducted' }
  if (t.paidBy === null) return { label: 'Deducted', tone: 'info' }
  if (t.reimbursementStatus === 'REIMBURSED') {
    return {
      label: 'Reimbursed',
      tone: 'primary',
      sub: `Paid to: ${t.paidByName ?? 'them'}`,
    }
  }
  if (t.reimbursementStatus === 'PARTIAL') {
    return {
      label: 'Partly reimbursed',
      tone: 'warning',
      sub: `Paid to: ${t.paidByName ?? 'them'} · ${formatPeso(t.reimbursedAmount)} of ${formatPeso(t.amount)}`,
    }
  }
  return {
    label: 'Need reimbursement',
    tone: 'warning',
    sub: `Shared owes: ${t.paidByName ?? 'them'}`,
  }
}
