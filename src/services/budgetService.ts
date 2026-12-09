import { http } from '@/services/api'
import type { ApplyResult, BudgetPeriod, SaveItem, SetupSection } from '@/types/budget'
import type { CategoryGroup } from '@/types/transaction'

const base = (trackerId: number) => `/trackers/${trackerId}/budget`
const period = (trackerId: number, month: string, slot: number) => `${base(trackerId)}/periods/${month}/${slot}`

export const budgetService = {
  setup: (id: number) => http.get<SetupSection[]>(`${base(id)}/setup`),
  addDefaults: (id: number) => http.post<SetupSection[]>(`${base(id)}/setup/defaults`),
  addSection: (id: number, name: string, kind: CategoryGroup) =>
    http.post<SetupSection[]>(`${base(id)}/sections`, { name, kind }),
  removeSection: (id: number, sectionId: number) => http.del<SetupSection[]>(`${base(id)}/sections/${sectionId}`),
  period: (id: number, month: string, slot: number) => http.get<BudgetPeriod>(period(id, month, slot)),
  /** Saves the whole cutoff as sent: items with an id are kept, without one are new, left out are removed. */
  saveBudget: (id: number, month: string, slot: number, items: SaveItem[]) =>
    http.put<BudgetPeriod>(period(id, month, slot), { items }),
  /** A budget has exactly one expense tracker. Asking again only brings it up to date. */
  createExpense: (id: number, month: string, slot: number) => http.post<BudgetPeriod>(`${period(id, month, slot)}/expense`),
  apply: (id: number, month: string, slot: number, months: string[], slots: number[], repeat: boolean, overwrite: boolean, publish: boolean) =>
    http.post<ApplyResult>(`${period(id, month, slot)}/apply`, { months, slots, repeat, overwrite, publish, preview: false }),
  /** Nothing is changed: says which of the chosen cutoffs already have a budget. */
  previewApply: (id: number, month: string, slot: number, months: string[], slots: number[], repeat: boolean) =>
    http.post<ApplyResult>(`${period(id, month, slot)}/apply`, { months, slots, repeat, overwrite: false, publish: false, preview: true }),
  stopRepeat: (id: number, seriesId: number) => http.post<void>(`${base(id)}/series/${seriesId}/stop`),
}
