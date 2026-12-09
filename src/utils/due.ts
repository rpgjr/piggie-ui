import { dayLabel } from '@/utils/dates'

/** "Overdue by 3 days", "Due today", "Due in 5 days", or the date when it is further off. */
export function dueText(iso: string, daysUntil: number) {
  if (daysUntil < 0) return `Overdue by ${-daysUntil} day${daysUntil === -1 ? '' : 's'}`
  if (daysUntil === 0) return 'Due today'
  if (daysUntil === 1) return 'Due tomorrow'
  if (daysUntil <= 14) return `Due in ${daysUntil} days`
  return `Due ${dayLabel(iso)}`
}

/** Whole days from today to a date, both read as plain calendar days. */
export function daysUntil(iso: string) {
  const now = new Date()
  const from = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const [y, m, d] = iso.split('-').map(Number)
  return Math.round((Date.UTC(y, m - 1, d) - from) / 86_400_000)
}
