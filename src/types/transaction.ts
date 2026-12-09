export type TransactionType = 'INCOME' | 'EXPENSE'
export type SpendType = 'NEED' | 'WANT'
export type CategoryGroup = 'INCOME' | 'SAVINGS' | 'EXPENSE' | 'ALLOWANCE' | 'CUSTOM'

export interface Category {
  id: number
  name: string
  group: CategoryGroup
  limit: number | null
  /** The budget item this was copied from. */
  sourceId: number | null
}

export interface Transaction {
  id: number
  type: TransactionType
  amount: number
  txnDate: string
  description: string | null
  categoryId: number | null
  categoryName: string | null
  spendType: SpendType | null
  badChoice: boolean
  note: string | null
  createdBy: number
  createdByName: string
  createdAt: string
}

export interface TransactionInput {
  type: TransactionType
  amount: number
  txnDate: string
  description?: string
  categoryId?: number
  spendType?: SpendType
  badChoice: boolean
  note?: string
}

export interface CategoryTotal {
  categoryId: number | null
  name: string
  total: number
  /** The budgeted amount, or null when the category has no limit. */
  limit: number | null
}

export interface Summary {
  income: number
  expense: number
  /** What earlier cutoffs of the budget left unspent. balance already includes it. */
  carryover: number
  balance: number
  needTotal: number
  wantTotal: number
  badChoiceTotal: number
  byCategory: CategoryTotal[]
}
