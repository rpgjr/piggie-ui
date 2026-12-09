import type { Dashboard, DueSoon } from '@/types/dashboard'

/** The due dates coming up, installments and subscriptions together, soonest first. */
export function comingUp(data: Dashboard): DueSoon[] {
  return [...data.installments.upcoming, ...data.subscriptions.upcoming].sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}
