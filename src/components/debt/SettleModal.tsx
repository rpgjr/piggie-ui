import { useState } from 'react'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormActions, FormField, FormSection } from '@/components/common/form'
import { DatePicker, Input, MoneyInput } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { Select } from '@/components/common/select'
import { useAuth } from '@/hooks/useAuth'
import { lentText, pairText, stillOwesText } from '@/utils/debtWords'
import { ReceiptActions } from '@/components/debt/ReceiptsList'
import { useDebtReceipts, useOffsetDebts, useSettleDebts } from '@/hooks/useDebts'
import { ApiError } from '@/services/api'
import type { DebtEntry } from '@/types/debt'
import { parseAmount } from '@/utils/budgetTotals'
import { dayLabel, today } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

const wayOf = (e: DebtEntry) => `${e.lenderId ?? 0}-${e.borrowerId ?? 0}`
const wayLabel = (e: DebtEntry, me?: number) => (e.lenderName && e.borrowerName ? lentText(e, me) : 'No people set')
const money = (n: number) => String(Math.round(n * 100) / 100)

/**
 * Pay one debt or several with one payment. Tick the debts, change the amount if only part is being paid: it is spread
 * oldest first and whatever is not covered stays owed. The debts have to go the same way, so one direction is shown at a time.
 */
function PayForm({
  trackerId,
  open: debts,
  onClose,
  onSettled,
  start,
}: {
  trackerId: number
  open: DebtEntry[]
  onClose: () => void
  onSettled: (receiptId: number | null) => void
  start?: DebtEntry
}) {
  const settle = useSettleDebts(trackerId)
  const { user } = useAuth()
  const ways = [...new Map(debts.map((e) => [wayOf(e), wayLabel(e, user?.id)])).entries()]
  const [way, setWay] = useState(start ? wayOf(start) : (ways[0]?.[0] ?? ''))
  const inWay = debts.filter((e) => wayOf(e) === way)
  const [picked, setPicked] = useState<Set<number>>(new Set(start ? [start.id] : inWay.map((e) => e.id)))
  const chosen = inWay.filter((e) => picked.has(e.id))
  const total = chosen.reduce((t, e) => t + e.remaining, 0)
  const [amount, setAmount] = useState(money(start ? start.remaining : inWay.reduce((t, e) => t + e.remaining, 0)))
  const [paidOn, setPaidOn] = useState(today())
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const typed = parseAmount(amount)

  function pick(next: Set<number>, list = inWay) {
    setPicked(next)
    setAmount(money(list.filter((e) => next.has(e.id)).reduce((t, e) => t + e.remaining, 0)))
  }

  function changeWay(value: string) {
    setWay(value)
    const list = debts.filter((e) => wayOf(e) === value)
    pick(new Set(list.map((e) => e.id)), list)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (chosen.length === 0) return setError('Choose at least one debt.')
    if (typed === null || typed <= 0) return setError('Enter an amount above zero.')
    if (typed > total + 0.005) return setError(`That is more than the ${formatPeso(total)} left on these debts.`)
    setError(null)
    try {
      const done = await settle.mutateAsync({ entryIds: chosen.map((c) => c.id), amount: typed, paidOn, note: note.trim() || undefined })
      onSettled(done.receiptId ?? null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    }
  }

  return (
    <>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {error && <Alert tone="error">{error}</Alert>}
        {ways.length > 1 && (
          <FormField label="Direction">
            <Select value={way} onValueChange={changeWay} options={ways.map(([value, label]) => ({ value, label }))} />
          </FormField>
        )}
        <fieldset className="flex flex-col">
          <legend className="mb-1 flex w-full items-center justify-between text-sm font-medium">
            <span>Debts to settle</span>
            <button
              type="button"
              className="min-h-11 px-2 text-primary hover:underline"
              onClick={() => pick(chosen.length === inWay.length ? new Set() : new Set(inWay.map((e) => e.id)))}
            >
              {chosen.length === inWay.length ? 'Clear all' : 'Select all'}
            </button>
          </legend>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {inWay.map((e) => (
              <li key={e.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2">
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-[var(--primary)]"
                    checked={picked.has(e.id)}
                    onChange={(ev) => {
                      const next = new Set(picked)
                      if (ev.target.checked) next.add(e.id)
                      else next.delete(e.id)
                      pick(next)
                    }}
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{e.title}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      {e.lenderName && e.borrowerName && <>{lentText(e, user?.id)} · </>}
                      {dayLabel(e.entryDate)}
                    </span>
                  </span>
                  <span className="tabular-nums">{formatPeso(e.remaining)}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <FormSection title="The payment">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Amount to pay" hint={`Up to ${formatPeso(total)}. Less than that leaves the rest owed.`}>
              <MoneyInput value={amount} onChange={setAmount} />
            </FormField>
            <FormField label="Date">
              <DatePicker value={paidOn} onChange={setPaidOn} max={today()} />
            </FormField>
          </div>
          <FormField label="Note" optional>
            <Input autoComplete="off" value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
          <div className="flex items-baseline justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
            <span className="text-muted-foreground">Still owed after this</span>
            <span className="font-semibold tabular-nums">{formatPeso(Math.max(0, total - (typed ?? 0)))}</span>
          </div>
        </FormSection>
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={settle.isPending}>
            {settle.isPending ? 'Saving…' : 'Settle'}
          </Button>
        </FormActions>
      </form>
    </>
  )
}

/** A pair of people who owe each other: debts one way and the other way. */
interface Pair {
  key: string
  label: string
  forward: DebtEntry[]
  back: DebtEntry[]
}

function pairsOf(debts: DebtEntry[], me?: number): Pair[] {
  const map = new Map<string, Pair>()
  for (const e of debts) {
    if (e.lenderId === null || e.borrowerId === null) continue
    const key = [e.lenderId, e.borrowerId].sort((x, y) => x - y).join('-')
    const pair = map.get(key) ?? { key, label: pairText(e, me), forward: [], back: [] }
    // The way of the first debt seen is "forward"; debts going the other way are "back".
    const lead = pair.forward[0]
    if (!lead || (lead.lenderId === e.lenderId && lead.borrowerId === e.borrowerId)) pair.forward.push(e)
    else pair.back.push(e)
    map.set(key, pair)
  }
  return [...map.values()].filter((p) => p.forward.length > 0 && p.back.length > 0)
}

/** Cancel what two people owe each other: the same amount comes off the debts both ways. */
function OffsetForm({
  trackerId,
  pairs,
  onClose,
  onSettled,
}: {
  trackerId: number
  pairs: Pair[]
  onClose: () => void
  onSettled: (receiptId: number | null) => void
}) {
  const offset = useOffsetDebts(trackerId)
  const { user } = useAuth()
  const [pairKey, setPairKey] = useState(pairs[0]?.key ?? '')
  const pair = pairs.find((p) => p.key === pairKey) ?? pairs[0]
  const [picked, setPicked] = useState<Set<number>>(new Set([...pair.forward, ...pair.back].map((e) => e.id)))
  const sum = (list: DebtEntry[]) => list.filter((e) => picked.has(e.id)).reduce((t, e) => t + e.remaining, 0)
  const cancelable = Math.min(sum(pair.forward), sum(pair.back))
  const [amount, setAmount] = useState(money(cancelable))
  const [paidOn, setPaidOn] = useState(today())
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const typed = parseAmount(amount)

  function repick(next: Set<number>, p = pair) {
    setPicked(next)
    const s = (list: DebtEntry[]) => list.filter((e) => next.has(e.id)).reduce((t, e) => t + e.remaining, 0)
    setAmount(money(Math.min(s(p.forward), s(p.back))))
  }

  function changePair(key: string) {
    setPairKey(key)
    const p = pairs.find((x) => x.key === key)!
    repick(new Set([...p.forward, ...p.back].map((e) => e.id)), p)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (cancelable <= 0) return setError('Choose debts on both sides.')
    if (typed === null || typed <= 0) return setError('Enter an amount above zero.')
    if (typed > cancelable + 0.005) return setError(`The most that can be cancelled is ${formatPeso(cancelable)}.`)
    setError(null)
    try {
      const done = await offset.mutateAsync({
        entryIds: [...pair.forward, ...pair.back].filter((d) => picked.has(d.id)).map((d) => d.id),
        amount: typed,
        paidOn,
        note: note.trim() || undefined,
      })
      onSettled(done.receiptId ?? null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    }
  }

  const side = (list: DebtEntry[]) => (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {list.map((e) => (
        <li key={e.id}>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-[var(--primary)]"
              checked={picked.has(e.id)}
              onChange={(ev) => {
                const next = new Set(picked)
                if (ev.target.checked) next.add(e.id)
                else next.delete(e.id)
                repick(next)
              }}
            />
            <span className="min-w-0 flex-1 truncate font-medium">{e.title}</span>
            <span className="tabular-nums">{formatPeso(e.remaining)}</span>
          </label>
        </li>
      ))}
    </ul>
  )
  const f = pair.forward[0]
  const bk = pair.back[0]
  const leftForward = sum(pair.forward) - (typed ?? 0)
  const leftBack = sum(pair.back) - (typed ?? 0)

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {error && <Alert tone="error">{error}</Alert>}
      <FormSection title="The two sides">
        {pairs.length > 1 && (
          <FormField label="Between">
            <Select value={pairKey} onValueChange={changePair} options={pairs.map((p) => ({ value: p.key, label: p.label }))} />
          </FormField>
        )}
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">{lentText(f, user?.id)}</span>
          {side(pair.forward)}
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">{lentText(bk, user?.id)}</span>
          {side(pair.back)}
        </div>
      </FormSection>
      <FormSection title="The offset">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Amount to cancel" hint={`Up to ${formatPeso(cancelable)}, the smaller side.`}>
            <MoneyInput value={amount} onChange={setAmount} />
          </FormField>
          <FormField label="Date">
            <DatePicker value={paidOn} onChange={setPaidOn} max={today()} />
          </FormField>
        </div>
        <FormField label="Note" optional>
          <Input autoComplete="off" value={note} onChange={(e) => setNote(e.target.value)} />
        </FormField>
        <dl className="flex flex-col gap-1 rounded-lg bg-muted/50 px-3 py-2 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">{stillOwesText(f, user?.id)}</dt>
            <dd className="font-semibold tabular-nums">{formatPeso(Math.max(0, leftForward))}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">{stillOwesText(bk, user?.id)}</dt>
            <dd className="font-semibold tabular-nums">{formatPeso(Math.max(0, leftBack))}</dd>
          </div>
        </dl>
      </FormSection>
      <FormActions>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={offset.isPending}>
          {offset.isPending ? 'Saving…' : 'Offset'}
        </Button>
      </FormActions>
    </form>
  )
}

/** Settle up: pay the debts, or cancel what two people owe each other against one another. */
export function SettleModal({
  trackerId,
  open: debts,
  onClose,
  start,
}: {
  trackerId: number
  open: DebtEntry[]
  onClose: () => void
  start?: DebtEntry
}) {
  const { user } = useAuth()
  const pairs = pairsOf(debts, user?.id)
  const [mode, setMode] = useState<'PAY' | 'OFFSET'>('PAY')
  // After settling, the modal shows the receipt instead of closing, so it can be saved right away.
  const [settled, setSettled] = useState<{ receiptId: number | null } | null>(null)
  const finish = (receiptId: number | null) => (receiptId === null ? onClose() : setSettled({ receiptId }))
  if (settled?.receiptId != null) return <SettledReceipt trackerId={trackerId} receiptId={settled.receiptId} onClose={onClose} />
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title="Settle up"
      description={mode === 'PAY' ? 'Pay one debt or several at once.' : 'Cancel what you owe each other.'}
      size="lg"
    >
      <div className="flex flex-col gap-4">
        <FormField label="How to settle">
          <Select
            value={mode}
            onValueChange={setMode}
            options={[
              { value: 'PAY', label: 'Pay', hint: 'Money changes hands' },
              {
                value: 'OFFSET',
                label: 'Offset',
                hint: pairs.length > 0 ? 'Cancel debts that go both ways' : 'Needs debts both ways between two people',
              },
            ]}
          />
        </FormField>
        {mode === 'OFFSET' && pairs.length === 0 ? (
          <Alert>Offset needs debts going both ways between the same two people. There are none right now.</Alert>
        ) : mode === 'PAY' ? (
          <PayForm trackerId={trackerId} open={debts} onClose={onClose} onSettled={finish} start={start} />
        ) : (
          <OffsetForm trackerId={trackerId} pairs={pairs} onClose={onClose} onSettled={finish} />
        )}
      </div>
    </Modal>
  )
}

/** Shown after settling up: what was settled, with the receipt to download. */
function SettledReceipt({ trackerId, receiptId, onClose }: { trackerId: number; receiptId: number; onClose: () => void }) {
  const receipts = useDebtReceipts(trackerId)
  const receipt = receipts.data?.find((r) => r.id === receiptId)
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Settled" description="The receipt is saved in the Receipts tab too.">
      <div className="flex flex-col gap-5">
        {receipt ? (
          <dl className="flex flex-col">
            <div className="flex items-baseline justify-between gap-3 border-b border-border py-3">
              <dt className="text-muted-foreground">Receipt</dt>
              <dd className="font-medium">{receipt.receiptNo}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-border py-3">
              <dt className="text-muted-foreground">{receipt.kind === 'PAYMENT' ? 'Paid' : 'Cancelled on each side'}</dt>
              <dd className="text-lg font-bold tabular-nums">{formatPeso(receipt.amount)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 py-3">
              <dt className="text-muted-foreground">Debts</dt>
              <dd className="text-right">{receipt.lines.length}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-muted-foreground">Making the receipt…</p>
        )}
        <div className="flex justify-end gap-2">
          {receipt && <ReceiptActions receipt={receipt} downloadLabel="Download" />}
          <Button type="button" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  )
}
