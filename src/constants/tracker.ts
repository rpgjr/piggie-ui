import type { TrackerRole, TrackerType } from '@/types/tracker'

export const TRACKER_TYPE_LABEL: Record<TrackerType, string> = {
  BUDGET: 'Budget',
  EXPENSE: 'Expense',
  DEBT: 'Debt (IOU)',
  INSTALLMENT: 'Installment',
  SUBSCRIPTION: 'Subscription',
}

export const TRACKER_TYPE_HINT: Record<TrackerType, string> = {
  BUDGET: 'Plan each cutoff. Saving a budget creates the expense tracker you log spending in.',
  EXPENSE: 'Made for you when you save a budget.',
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
