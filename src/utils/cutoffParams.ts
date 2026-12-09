import type { Cutoff } from '@/components/budget/CutoffBar'
import { monthKey } from '@/utils/dates'

/** The cutoff named in the address (?month=2026-12&slot=2), or the one that holds today. */
export function readCutoff(params: URLSearchParams, cutoffDay1: number, monthly = false): Cutoff {
  const month = params.get('month')
  const slot = Number(params.get('slot'))
  if (month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && (slot === 1 || slot === 2)) {
    return { year: Number(month.slice(0, 4)), month0: Number(month.slice(5)) - 1, slot: monthly ? 1 : slot }
  }
  const now = new Date()
  return { year: now.getFullYear(), month0: now.getMonth(), slot: monthly || now.getDate() <= cutoffDay1 ? 1 : 2 }
}

/** The address part that points at a cutoff, so a link can open that cutoff directly. */
export const cutoffQuery = (c: Cutoff) => `?month=${monthKey(c.year, c.month0)}&slot=${c.slot}`
