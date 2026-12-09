export type TransactionType = 'INCOME' | 'EXPENSE'
export type SpendType = 'NEED' | 'WANT'
export type CategoryGroup = 'INCOME' | 'SAVINGS' | 'EXPENSE' | 'ALLOWANCE' | 'CUSTOM'

export interface Category {
  id: number
  name: string
  group: CategoryGroup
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
}

export interface Summary {
  income: number
  expense: number
  balance: number
  needTotal: number
  wantTotal: number
  badChoiceTotal: number
  byCategory: CategoryTotal[]
}
