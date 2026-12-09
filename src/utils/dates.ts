export type RangeKind = 'MONTH' | 'FIRST' | 'SECOND'

const pad = (n: number) => String(n).padStart(2, '0')

/** 2026-12-08, from the person's own calendar day (not UTC). */
export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const today = () => toISODate(new Date())

/** A calendar day as a local Date, from 2026-12-08. */
export const fromISODate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (iso: string, days: number) => {
  const d = fromISODate(iso)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

/** "Dec 9, 2026", the way the person reads it. */
export const prettyDate = (iso: string) => fromISODate(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })

export const shortMonthLabel = (year: number, month0: number) =>
  new Date(year, month0, 1).toLocaleDateString('en-PH', { month: 'short', year: 'numeric' })

export const monthLabel = (year: number, month0: number) =>
  new Date(year, month0, 1).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })

/** The first and last day to load: the whole month, the 1st to the 15th, or the 16th to month end. */
export function rangeFor(year: number, month0: number, kind: RangeKind) {
  const last = new Date(year, month0 + 1, 0).getDate()
  const from = kind === 'SECOND' ? 16 : 1
  const to = kind === 'FIRST' ? 15 : last
  return { from: toISODate(new Date(year, month0, from)), to: toISODate(new Date(year, month0, to)) }
}

export const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })

/** 2026-12, the month key the budget API uses. */
export const monthKey = (year: number, month0: number) => `${year}-${pad(month0 + 1)}`

/** The first cutoff runs from the 1st to the cutoff day. The second runs on to the end of the month. */
export function cutoffRange(year: number, month0: number, cutoffDay1: number, slot: 1 | 2) {
  const last = new Date(year, month0 + 1, 0).getDate()
  const firstEnd = Math.min(cutoffDay1, last)
  return slot === 1
    ? { from: toISODate(new Date(year, month0, 1)), to: toISODate(new Date(year, month0, firstEnd)) }
    : { from: toISODate(new Date(year, month0, firstEnd + 1)), to: toISODate(new Date(year, month0, last)) }
}

export const shortDay = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
