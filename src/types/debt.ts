export type DebtStatus = 'UNPAID' | 'PARTIAL' | 'PAID' | 'CANCELLED'

export interface DebtPayment {
  id: number
  amount: number
  paidOn: string
  note: string | null
}

export interface DebtEntry {
  id: number
  title: string
  amount: number
  /** The whole bill a split debt came from. Null when it was not split. amount is the part that is owed. */
  totalAmount: number | null
  amountPaid: number
  remaining: number
  entryDate: string
  dueDate: string | null
  status: DebtStatus
  overdue: boolean
  paidOn: string | null
  note: string | null
  payments: DebtPayment[]
  /** Who lent it and who owes it. Null on debts made before shared debts. */
  lenderId: number | null
  lenderName: string | null
  borrowerId: number | null
  borrowerName: string | null
}

export interface DebtData {
  summary: { total: number; paid: number; remaining: number; openCount: number; overdueCount: number; owedToMe: number; iOwe: number }
  entries: DebtEntry[]
}

export interface DebtEntryInput {
  title: string
  amount: number
  entryDate: string
  dueDate?: string
  note?: string
  lenderId?: number
  borrowerId?: number
  /** The whole bill, when amount is only one person's share of it. */
  totalAmount?: number
}

/** One payment spread over the chosen debts, oldest first. */
export interface DebtSettleInput {
  entryIds: number[]
  amount: number
  paidOn: string
  note?: string
}

export interface DebtPaymentInput {
  amount: number
  paidOn: string
  note?: string
}
