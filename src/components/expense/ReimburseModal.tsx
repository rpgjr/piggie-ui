import { useState } from 'react'
import { Button } from '@/components/common/button'
import { FormActions } from '@/components/common/form'
import { Alert, Spinner } from '@/components/common/feedback'
import { MoneyInput } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { useOwed, useReimburse } from '@/hooks/useTransactions'
import { ApiError } from '@/services/api'
import type { Owed } from '@/types/transaction'
import { parseAmount } from '@/utils/budgetTotals'
import { shortDay } from '@/utils/dates'
import { formatPeso } from '@/utils/money'
import { cn } from '@/utils/cn'

type Mode = 'PERSON' | 'BULK'

/** What is ticked and how much of each expense is paid back. Everything starts ticked at the full amount still owed. */
type Picks = Record<number, { on: boolean; amount: string }>

const checkbox = 'size-5 shrink-0 accent-primary'

const initial = (owed: Owed[]): Picks =>
  Object.fromEntries(owed.flatMap((p) => p.items.map((i) => [i.expenseId, { on: true, amount: String(i.owed) }])))

function Form({ trackerId, owed, onClose }: { trackerId: number; owed: Owed[]; onClose: () => void }) {
  const reimburse = useReimburse(trackerId)
  const [mode, setMode] = useState<Mode>('PERSON')
  const [picks, setPicks] = useState<Picks>(() => initial(owed))
  const [error, setError] = useState<string | null>(null)

  const set = (id: number, patch: Partial<Picks[number]>) => setPicks((p) => ({ ...p, [id]: { ...p[id], ...patch } }))
  const chosen = (person: Owed) =>
    person.items.flatMap((i) => {
      const pick = picks[i.expenseId]
      const amount = pick.on ? parseAmount(pick.amount) : null
      return amount !== null && amount > 0 && amount <= i.owed ? [{ expenseId: i.expenseId, amount }] : []
    })
  const sum = (items: { amount: number }[]) => items.reduce((t, i) => t + i.amount, 0)
  const invalid = owed.some((p) => p.items.some((i) => picks[i.expenseId].on && chosen(p).every((c) => c.expenseId !== i.expenseId)))

  async function pay(people: Owed[]) {
    setError(null)
    const payouts = people.map((p) => ({ userId: p.userId, items: chosen(p) })).filter((p) => p.items.length > 0)
    if (payouts.length === 0) return
    try {
      await reimburse.mutateAsync({ payouts })
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server.')
    }
  }

  const everyone = owed.flatMap((p) => chosen(p))
  const items = (person: Owed) =>
    person.items.map((i) => {
      const pick = picks[i.expenseId]
      return (
        <li key={i.expenseId} className="flex flex-col gap-2 py-2 pl-2 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex min-h-11 min-w-0 items-center gap-3 text-sm">
            <input type="checkbox" className={checkbox} checked={pick.on} onChange={(e) => set(i.expenseId, { on: e.target.checked })} />
            <span className="min-w-0">
              <span className="block truncate font-medium">{i.description ?? 'Expense'}</span>
              <span className="text-xs text-muted-foreground">
                {shortDay(i.txnDate)} · {i.spendType === 'NEED' ? 'Need' : i.spendType === 'WANT' ? 'Want' : 'Expense'} · owed {formatPeso(i.owed)}
              </span>
            </span>
          </label>
          <MoneyInput
            aria-label={`Amount to pay back for ${i.description ?? 'expense'}`}
            className="w-full shrink-0 sm:w-36"
            disabled={!pick.on}
            invalid={
              pick.on && (parseAmount(pick.amount) === null || (parseAmount(pick.amount) ?? 0) > i.owed || (parseAmount(pick.amount) ?? 0) <= 0)
            }
            value={pick.amount}
            onChange={(v) => set(i.expenseId, { amount: v })}
          />
        </li>
      )
    })

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="How to reimburse" className="flex gap-6 border-b border-border">
        {(
          [
            ['PERSON', 'By person'],
            ['BULK', 'Everyone'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
            className={cn(
              '-mb-px min-h-11 border-b-2 px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring',
              mode === value ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      <ul className="flex flex-col gap-4">
        {owed.map((person) => (
          <li key={person.userId} className="flex flex-col gap-1 rounded-xl border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-semibold">
                <span aria-hidden className="grid size-7 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                  {person.name.charAt(0).toUpperCase()}
                </span>
                {person.name}
              </span>
              <span className="font-bold tabular-nums">{formatPeso(sum(chosen(person)))}</span>
            </div>
            <ul className="divide-y divide-border">{items(person)}</ul>
            {mode === 'PERSON' && (
              <Button
                className="mt-2 self-end"
                disabled={reimburse.isPending || invalid || chosen(person).length === 0}
                onClick={() => pay([person])}
              >
                Reimburse {person.name} {formatPeso(sum(chosen(person)))}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {mode === 'PERSON' ? (
        <p className="text-xs text-muted-foreground">
          Untick an expense to leave it for later, or lower an amount to pay part of it. Each button posts one payout for that person.
        </p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Posts one payout for each person with something ticked, and takes {formatPeso(sum(everyone))} out of the pool.
          </p>
          <FormActions>
            <Button disabled={reimburse.isPending || invalid || everyone.length === 0} onClick={() => pay(owed)}>
              Reimburse everyone {formatPeso(sum(everyone))}
            </Button>
          </FormActions>
        </>
      )}
    </div>
  )
}

/** Pay members back for what they paid from their own pocket: person by person, or everyone at once. */
export function ReimburseModal({ trackerId, open, onOpenChange }: { trackerId: number; open: boolean; onOpenChange: (open: boolean) => void }) {
  const owed = useOwed(trackerId, open)
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Reimburse members"
      description="The shared pool pays back what members paid from their own pocket."
    >
      {owed.isPending ? (
        <Spinner label="Loading" />
      ) : owed.isError ? (
        <Alert tone="error">Could not load what is owed.</Alert>
      ) : owed.data.length === 0 ? (
        <p className="text-muted-foreground">Nobody is owed anything.</p>
      ) : (
        <Form key={owed.dataUpdatedAt} trackerId={trackerId} owed={owed.data} onClose={() => onOpenChange(false)} />
      )}
    </Modal>
  )
}
