export type RangeKind = 'MONTH' | 'FIRST' | 'SECOND'

const pad = (n: number) => String(n).padStart(2, '0')

/** 2026-12-08, from the person's own calendar day (not UTC). */
export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const today = () => toISODate(new Date())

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
