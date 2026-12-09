import type { BudgetPeriod, BudgetTotals, SaveItem } from '@/types/budget'
import { parseAmount } from '@/utils/budgetTotals'

/** One item as it is on screen. id is null until the budget has been saved with it. amount is what was typed. */
export interface DraftItem {
  key: string
  id: number | null
  sectionId: number
  name: string
  amount: string
}

let counter = 0
export const newKey = () => `new-${++counter}`

/** The saved state of a cutoff, as something that can be edited. */
export function draftFrom(period: BudgetPeriod): DraftItem[] {
  // Money in is not budgeted, so its section holds no items to edit.
  return period.sections.filter((s) => s.kind !== 'INCOME').flatMap((s) =>
    s.lines.map((l) => ({ key: `id-${l.itemId}`, id: l.itemId, sectionId: s.id, name: l.name, amount: String(l.planned) })),
  )
}

/** True when what is on screen differs from what is saved: a new item, a removed one, a new name or a new amount. */
export function isDirty(draft: DraftItem[], period: BudgetPeriod): boolean {
  const saved = new Map(period.sections.filter((s) => s.kind !== 'INCOME').flatMap((s) => s.lines.map((l) => [l.itemId, l] as const)))
  const sections = new Set(period.sections.map((s) => s.id))
  const onScreen = draft.filter((d) => sections.has(d.sectionId))
  if (onScreen.some((d) => d.id === null)) return true
  if (saved.size !== onScreen.length) return true
  return onScreen.some((d) => {
    const line = saved.get(d.id as number)
    return !line || line.name !== d.name || parseAmount(d.amount) !== line.planned
  })
}

/** Section totals from the draft, so the numbers move as the person types. */
export function draftTotals(sections: { id: number; kind: string; total: number }[], draft: DraftItem[]): BudgetTotals {
  const kindOf = new Map(sections.map((s) => [s.id, s.kind]))
  const sum = (kind: string) => draft.reduce((t, d) => (kindOf.get(d.sectionId) === kind ? t + (parseAmount(d.amount) ?? 0) : t), 0)
  // What came in is read from the saved section: it is received, not typed.
  const income = sections.filter((s) => s.kind === 'INCOME').reduce((t, s) => t + s.total, 0)
  const savings = sum('SAVINGS')
  const expenses = sum('EXPENSE')
  const allowance = sum('ALLOWANCE')
  const custom = sum('CUSTOM')
  return { income, savings, expenses, allowance, custom, excess: income - (savings + expenses + allowance + custom) }
}

/** The request body for saving. Items in a section that no longer exists are left out. */
export function toSaveItems(draft: DraftItem[], sectionIds: number[]): SaveItem[] {
  return draft
    .filter((d) => sectionIds.includes(d.sectionId))
    .map((d) => ({ id: d.id, sectionId: d.sectionId, name: d.name.trim(), planned: parseAmount(d.amount) ?? 0 }))
}
