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

export interface DebtReceiptLine {
  entryId: number
  title: string
  lenderName: string | null
  borrowerName: string | null
  /** What this settling up took from the debt. */
  amount: number
  voided: boolean
  /** The day the debt was added. */
  entryDate: string
  /** The debt's owed amount and what has been paid on it so far. */
  entryAmount: number
  entryPaid: number
}

/** The record of one settling up: a payment, or debts cancelled against each other. */
export interface DebtReceipt {
  id: number
  receiptNo: string
  kind: 'PAYMENT' | 'OFFSET'
  amount: number
  paidOn: string
  note: string | null
  trackerName: string
  recordedBy: string
  createdAt: string
  /** Every payment on it was voided afterwards. */
  reversed: boolean
  lines: DebtReceiptLine[]
}

export interface DebtData {
  /** Set on the answer to a payment, settle or offset: the receipt that was just made. */
  receiptId?: number | null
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
