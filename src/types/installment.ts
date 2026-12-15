export type PaymentStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'SKIPPED'

export interface InstallmentPayment {
  id: number
  seqNo: number
  dueDate: string
  amountDue: number
  amountPaid: number
  paidOn: string | null
  status: PaymentStatus
  /** A split plan: each member's part of this month. */
  shares: PaymentShare[]
}

export interface PaymentShare {
  userId: number
  name: string
  amountDue: number
  paidOn: string | null
}

export interface InstallmentPlan {
  id: number
  name: string
  merchant: string | null
  totalAmount: number
  downPayment: number
  termMonths: number
  monthlyAmount: number
  startDate: string
  dueDay: number
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
  paidCount: number
  paidAmount: number
  remainingAmount: number
  nextDueDate: string | null
  nextDueAmount: number | null
  overdueCount: number
  payments: InstallmentPayment[]
  /** Every month is divided between the members, who each mark their own part paid. */
  split: boolean
  purchasedOn: string | null
}

export interface PlanEdit {
  name: string
  merchant?: string
}

export interface PlanInput {
  name: string
  merchant?: string
  totalAmount: number
  downPayment?: number
  /** Give the months, or the monthly payment and the months follow from it. */
  termMonths?: number
  monthlyAmount?: number
  startDate: string
  dueDay?: number
  /** When the item was bought. */
  purchasedOn?: string
  /** An older plan: how many of its first months are already paid. */
  paidMonths?: number
  /** Shared tracker: the members who share every month equally. */
  splitWith?: number[]
}
