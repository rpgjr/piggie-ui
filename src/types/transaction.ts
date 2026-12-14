export type TransactionType = 'INCOME' | 'EXPENSE' | 'REIMBURSEMENT'
export type ReimbursementStatus = 'NOT_NEEDED' | 'PENDING' | 'PARTIAL' | 'REIMBURSED'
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
  /** The member who paid from their own pocket, or null for the shared pool. */
  paidBy: number | null
  paidByName: string | null
  reimbursementStatus: ReimbursementStatus
  reimbursedAmount: number
  /** The day of the last payout that paid this back. */
  reimbursedOn: string | null
}

export interface TransactionInput {
  type: TransactionType
  amount: number
  txnDate: string
  description?: string
  categoryId?: number
  /** Money in: where it came from, one of the fixed sources. */
  source?: string
  /** Expenses in a shared tracker: the member who paid. Leave out for the shared pool. */
  paidBy?: number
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
  /** Set when the progress bars count from an earlier day than the range (the second cutoff of a monthly budget). */
  progressFrom: string | null
  /** What the shared pool still owes members who paid from their own pocket. */
  owedToMembers: number
  /** Cards counted in the balance. */
  cards: { name: string; balance: number }[]
}

export interface OwedItem {
  expenseId: number
  txnDate: string
  description: string | null
  spendType: SpendType | null
  amount: number
  owed: number
}

export interface Owed {
  userId: number
  name: string
  total: number
  items: OwedItem[]
}

export interface ReimburseInput {
  payouts: { userId: number; items: { expenseId: number; amount: number }[] }[]
}
