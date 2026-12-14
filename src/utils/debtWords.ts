import type { DebtEntry } from '@/types/debt'

type Party = Pick<DebtEntry, 'lenderId' | 'lenderName' | 'borrowerId' | 'borrowerName'>

/** "You lent Ana", "Ana lent to you", or "Ana lent to rod" between two other people. */
export function lentText(e: Party, me: number | undefined): string {
  if (e.lenderId === me) return `You lent ${e.borrowerName}`
  if (e.borrowerId === me) return `${e.lenderName} lent to you`
  return `${e.lenderName} lent to ${e.borrowerName}`
}

/** What is still owed, from the borrower to the lender: "You still owe Ana", "Ana still owes you". */
export function stillOwesText(e: Party, me: number | undefined): string {
  if (e.borrowerId === me) return `You still owe ${e.lenderName}`
  if (e.lenderId === me) return `${e.borrowerName} still owes you`
  return `${e.borrowerName} still owes ${e.lenderName}`
}

/** "You and Ana", or the two names when neither is me. */
export function pairText(e: Party, me: number | undefined): string {
  if (e.lenderId === me) return `You and ${e.borrowerName}`
  if (e.borrowerId === me) return `You and ${e.lenderName}`
  return `${e.lenderName} and ${e.borrowerName}`
}
