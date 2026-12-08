import type { TrackerRole, TrackerType } from '@/types/tracker'

export const TRACKER_TYPE_LABEL: Record<TrackerType, string> = {
  BUDGET: 'Budget',
  EXPENSE: 'Expense',
  DEBT: 'Debt (IOU)',
  INSTALLMENT: 'Installment',
  SUBSCRIPTION: 'Subscription',
}

export const TRACKER_TYPE_HINT: Record<TrackerType, string> = {
  BUDGET: 'Plan the month with a 15th and 30th cutoff.',
  EXPENSE: 'A running log, such as a shared pool.',
  DEBT: 'Money between you and one person.',
  INSTALLMENT: 'A purchase paid in parts.',
  SUBSCRIPTION: 'Netflix, Spotify and other recurring services.',
}

export const TRACKER_ROLE_LABEL: Record<TrackerRole, string> = {
  OWNER: 'Owner',
  CONTRIBUTOR: 'Contributor',
  VIEWER: 'Viewer',
}

/** The order types are listed in everywhere. */
export const TRACKER_TYPES: TrackerType[] = ['BUDGET', 'EXPENSE', 'DEBT', 'INSTALLMENT', 'SUBSCRIPTION']
