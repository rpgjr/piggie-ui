export type PaymentStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'SKIPPED'

export interface InstallmentPayment {
  id: number
  seqNo: number
  dueDate: string
  amountDue: number
  amountPaid: number
  paidOn: string | null
  status: PaymentStatus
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
}

export interface PlanInput {
  name: string
  merchant?: string
  totalAmount: number
  downPayment?: number
  termMonths: number
  startDate: string
  dueDay?: number
}
