export interface SavingsPoint {
  /** 2026-12 */
  month: string
  value: number
  /** True for months that have not happened yet, or have no saved budget: the amount is a projection. */
  projected: boolean
}

export interface SavingsPlan {
  points: SavingsPoint[]
  savedSoFar: number
  perMonth: number
  in6: number
  in12: number
}

const HISTORY_MONTHS = 5
const AHEAD_MONTHS = 12

const monthOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
const addMonths = (month: string, by: number) => {
  const d = new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + by, 1)
  return monthOf(d)
}

/**
 * What has been set aside so far (the savings of the saved budgets up to this month) and where it ends up if the person
 * keeps going: each coming month adds what its saved budget plans, or else the recent monthly average.
 */
export function savingsPlan(months: { month: string; amount: number }[], now = new Date()): SavingsPlan {
  const current = monthOf(now)
  const byMonth = new Map(months.map((m) => [m.month, m.amount]))
  const past = months.filter((m) => m.month <= current)
  const recent = past.filter((m) => m.amount > 0).slice(-3)
  const perMonth = recent.length > 0 ? recent.reduce((t, m) => t + m.amount, 0) / recent.length : 0
  const savedSoFar = past.reduce((t, m) => t + m.amount, 0)

  const points: SavingsPoint[] = []
  let running = 0
  const first = addMonths(current, -HISTORY_MONTHS)
  // Everything saved before the chart starts is the opening balance.
  running = past.filter((m) => m.month < first).reduce((t, m) => t + m.amount, 0)
  for (let i = -HISTORY_MONTHS; i <= AHEAD_MONTHS; i++) {
    const month = addMonths(current, i)
    const saved = byMonth.get(month)
    running += i <= 0 ? (saved ?? 0) : (saved ?? perMonth)
    points.push({ month, value: running, projected: i > 0 })
  }
  const at = (ahead: number) => points[HISTORY_MONTHS + ahead]?.value ?? savedSoFar
  return { points, savedSoFar, perMonth, in6: at(6), in12: at(12) }
}
