export type BillingCycle = 'WEEKLY' | 'MONTHLY' | 'YEARLY'
export type SubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED'

export interface Subscription {
  id: number
  name: string
  amount: number
  billingCycle: BillingCycle
  monthlyCost: number
  nextDueDate: string
  daysUntilDue: number
  overdue: boolean
  status: SubscriptionStatus
  startedOn: string
  payments: SubscriptionPayment[]
}

export interface SubscriptionPayment {
  id: number
  dueDate: string
  amount: number
  paidOn: string
}

export interface SubscriptionsData {
  monthlyTotal: number
  yearlyTotal: number
  activeCount: number
  items: Subscription[]
}

export interface SubscriptionInput {
  name: string
  amount: number
  billingCycle: BillingCycle
  nextDueDate: string
}
