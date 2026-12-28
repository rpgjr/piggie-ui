import { useCallback, useState } from 'react'

export type ExpenseViews = 'BOTH' | 'CUTOFF' | 'MONTH'

const key = (trackerId: number) => `piggie-expense-views-${trackerId}`

function read(trackerId: number): ExpenseViews {
  try {
    const value = localStorage.getItem(key(trackerId))
    return value === 'CUTOFF' || value === 'MONTH' ? value : 'BOTH'
  } catch {
    return 'BOTH'
  }
}

/** Which ways an expense tracker can be read: per cutoff, monthly, or both (the default). Kept on this device. */
export function useExpenseViews(trackerId: number) {
  const [views, setViews] = useState<ExpenseViews>(() => read(trackerId))
  const choose = useCallback(
    (next: ExpenseViews) => {
      setViews(next)
      try {
        localStorage.setItem(key(trackerId), next)
      } catch {
        // storage can be blocked; the choice still holds for this visit
      }
    },
    [trackerId],
  )
  return { views, choose }
}
