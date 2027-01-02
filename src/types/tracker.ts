export type TrackerType = 'BUDGET' | 'EXPENSE' | 'DEBT' | 'INSTALLMENT' | 'SUBSCRIPTION'
export type TrackerScope = 'PERSONAL' | 'SHARED'
export type TrackerRole = 'OWNER' | 'CONTRIBUTOR' | 'VIEWER'
export type BudgetCadence = 'CUTOFF' | 'MONTHLY'
export type DebtDirection = 'I_OWE' | 'OWED_TO_ME'

export interface Tracker {
  id: number
  name: string
  type: TrackerType
  scope: TrackerScope
  description: string | null
  cutoffDay1: number | null
  cutoffDay2: number | null
  debtDirection: DebtDirection | null
  counterpartyName: string | null
  ownerId: number
  parentTrackerId: number | null
  myRole: TrackerRole
  canEdit: boolean
  archived: boolean
  createdAt: string
  cadence: BudgetCadence
  /** When it was archived. It is deleted for good 30 days later. */
  archivedAt: string | null
}

export interface CreateTrackerInput {
  name: string
  type: TrackerType
  description?: string
  cutoffDay1?: number
  cutoffDay2?: number
  debtDirection?: DebtDirection
  counterpartyName?: string
  cadence?: BudgetCadence
}

export interface UpdateTrackerInput {
  name?: string
  description?: string
  cutoffDay1?: number
  cutoffDay2?: number
  counterpartyName?: string
}

export interface Member {
  userId: number
  username: string
  displayName: string
  role: TrackerRole
}

export interface Invitable {
  userId: number
  username: string
  displayName: string
}

export interface AddMemberInput {
  username: string
  role: Exclude<TrackerRole, 'OWNER'>
}
