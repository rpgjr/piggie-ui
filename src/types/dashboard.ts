import type { DebtDirection } from '@/types/tracker'

export interface ItemUse {
  name: string
  spent: number
  limit: number
}

export interface BudgetCard {
  budgetTrackerId: number
  expenseTrackerId: number
  name: string
  label: string
  from: string
  to: string
  daysLeft: number
  plannedIncome: number
  receivedIncome: number
  planned: number
  spent: number
  left: number
  overItems: ItemUse[]
}

export interface Spending {
  monthLabel: string
  spent: number
  lastMonthSpent: number
  income: number
  need: number
  want: number
  badChoice: number
  perDay: number
  top: { name: string; total: number }[]
}

export interface DebtCard {
  trackerId: number
  name: string
  counterparty: string | null
  direction: DebtDirection
  total: number
  paid: number
  remaining: number
  overdueCount: number
}

export interface PlanCard {
  trackerId: number
  name: string
  paidCount: number
  termMonths: number
  paid: number
  remaining: number
  nextDueDate: string | null
  nextDueAmount: number | null
  overdueCount: number
  completed: boolean
}

export interface DueSoon {
  trackerId: number
  name: string
  dueDate: string
  amount: number
  overdue: boolean
}

export interface Dashboard {
  budgets: BudgetCard[]
  pendingBudgets: { trackerId: number; name: string }[]
  spending: Spending
  debts: {
    iOweRemaining: number
    iOwePaid: number
    owedToMeRemaining: number
    owedToMePaid: number
    overdueCount: number
    cards: DebtCard[]
  }
  installments: {
    remaining: number
    paid: number
    activePlans: number
    overdueCount: number
    plans: PlanCard[]
    upcoming: DueSoon[]
  }
  subscriptions: { monthlyTotal: number; activeCount: number; upcoming: DueSoon[] }
  /** The last two weeks of spending, oldest day first. */
  dailySpend: { date: string; amount: number }[]
  /** What the saved budgets set aside, by month, oldest first. */
  savings: { months: { month: string; amount: number }[] }
}
