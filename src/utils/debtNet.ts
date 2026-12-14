import type { DebtEntry } from '@/types/debt'

export interface Net {
  userId: number
  name: string
  /** Positive: they owe me. Negative: I owe them. */
  amount: number
}

/** What is still owed between me and each other person, with the debts both ways taken off each other. */
export function netsOf(entries: DebtEntry[], me: number): Net[] {
  const byPerson = new Map<number, Net>()
  for (const e of entries) {
    if (e.remaining <= 0 || e.lenderId === null || e.borrowerId === null) continue
    const iLent = e.lenderId === me
    if (!iLent && e.borrowerId !== me) continue
    const otherId = iLent ? e.borrowerId : e.lenderId
    const name = (iLent ? e.borrowerName : e.lenderName) ?? 'them'
    const net = byPerson.get(otherId) ?? { userId: otherId, name, amount: 0 }
    net.amount += iLent ? e.remaining : -e.remaining
    byPerson.set(otherId, net)
  }
  return [...byPerson.values()].map((n) => ({ ...n, amount: Math.round(n.amount * 100) / 100 }))
}
