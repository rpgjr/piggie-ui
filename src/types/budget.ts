import type { CategoryGroup } from '@/types/transaction'

/** A section is shared by every cutoff. The items inside it belong to one cutoff each. */
export interface SetupSection {
  id: number
  name: string
  kind: CategoryGroup
}

export interface ApplyResult {
  applied: string[]
  skipped: string[]
  /** True when the budget now repeats with no end date. */
  repeating: boolean
}

/** Set on a cutoff that belongs to a repeating budget. */
export interface PeriodRepeat {
  seriesId: number
  startMonth: string
  slots: 'BOTH' | 'FIRST' | 'SECOND'
}

export interface PeriodLine {
  /** Null for money in: it is not an item, only what was received from a source. */
  itemId: number | null
  name: string
  planned: number
}

export interface PeriodSection {
  id: number
  name: string
  kind: CategoryGroup
  total: number
  lines: PeriodLine[]
}

export interface BudgetTotals {
  income: number
  savings: number
  expenses: number
  allowance: number
  custom: number
  excess: number
}

/** One item as sent when the budget is saved. No id means a new item. */
export interface SaveItem {
  id: number | null
  sectionId: number
  name: string
  planned: number
}

/** The budget an Expense tracker belongs to, and the days it covers. */
export interface BudgetPeriod {
  month: string
  slot: 1 | 2
  startsOn: string
  endsOn: string
  status: 'DRAFT' | 'SAVED'
  stored: boolean
  expenseTrackerId: number | null
  sections: PeriodSection[]
  totals: BudgetTotals
  repeats: PeriodRepeat | null
}
