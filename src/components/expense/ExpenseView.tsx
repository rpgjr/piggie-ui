import { useState } from 'react'
import { FiArrowDown, FiArrowUp, FiChevronDown, FiChevronUp, FiPlus, FiRepeat } from 'react-icons/fi'
import { Link, useSearchParams } from 'react-router-dom'
import { CutoffBar, type Cutoff } from '@/components/budget/CutoffBar'
import { Button } from '@/components/common/button'
import { Alert, Spinner } from '@/components/common/feedback'
import { PeriodBar, type Period } from '@/components/expense/PeriodBar'
import { SpendingInsights } from '@/components/expense/SpendingInsights'
import { SummaryTiles } from '@/components/expense/SummaryTiles'
import { TransactionList, type DateOrder } from '@/components/expense/TransactionList'
import { ReimburseModal } from '@/components/expense/ReimburseModal'
import { TransactionModal } from '@/components/expense/TransactionModal'
import { ROUTES } from '@/constants/routes'
import { useBudgetPeriod } from '@/hooks/useBudget'
import { useTracker } from '@/hooks/useTrackers'
import { useSummary, useTransactions } from '@/hooks/useTransactions'
import { ApiError } from '@/services/api'
import type { Tracker } from '@/types/tracker'
import type { Transaction } from '@/types/transaction'
import { cutoffQuery, readCutoff } from '@/utils/cutoffParams'
import { cn } from '@/utils/cn'
import { formatPeso } from '@/utils/money'
import { cutoffRange, monthKey, monthLabel, rangeFor, shortDay } from '@/utils/dates'

interface LedgerProps {
  tracker: Tracker
  from: string
  to: string
  /** Set for a tracker that covers one cutoff: entries have to fall inside these days. */
  fixedRange: boolean
  /** The budget items of the cutoff being shown. Entries can only use these. */
  itemIds?: number[]
  header: React.ReactNode
}

/** What the person last chose for the summary, so switching cutoffs does not fold or unfold it again. */
let summaryOpenChoice: boolean | null = null

/** Open on a wide screen, folded on a phone, until the person chooses. */
const summaryOpenAtStart = () => summaryOpenChoice ?? !window.matchMedia('(max-width: 639px)').matches

function Ledger({ tracker, from, to, fixedRange, itemIds, header }: LedgerProps) {
  const [modal, setModal] = useState<{ open: boolean; editing: Transaction | null }>({ open: false, editing: null })
  const [order, setOrder] = useState<DateOrder>('DESC')
  const [reimbursing, setReimbursing] = useState(false)
  const [summaryOpen, setSummaryOpen] = useState(summaryOpenAtStart)
  const shared = tracker.scope === 'SHARED'
  const list = useTransactions(tracker.id, from, to)
  const summary = useSummary(tracker.id, from, to)
  const failure = list.error ?? summary.error
  const canAdd = tracker.canEdit && !tracker.archived

  return (
    <div className="flex flex-col gap-6 pb-24">
      {header}
      {failure && <Alert tone="error">{failure instanceof ApiError ? failure.message : 'Could not reach the server.'}</Alert>}
      {(list.isPending || summary.isPending) && <Spinner label="Loading" />}
      {summary.data && (
        <button
          type="button"
          aria-expanded={summaryOpen}
          onClick={() => {
            summaryOpenChoice = !summaryOpen
            setSummaryOpen(!summaryOpen)
          }}
          className="-mb-2 flex min-h-11 items-center justify-between sm:hidden gap-3 rounded-xl border border-border bg-card px-4 text-left hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="font-semibold">Summary</span>
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            {!summaryOpen && (
              <span>
                Balance{' '}
                <span className={cn('font-bold tabular-nums', summary.data.balance < 0 ? 'text-destructive' : 'text-foreground')}>
                  {formatPeso(summary.data.balance)}
                </span>
              </span>
            )}
            {summaryOpen ? <FiChevronUp aria-hidden size={20} /> : <FiChevronDown aria-hidden size={20} />}
          </span>
        </button>
      )}
      {summary.data && (
        // The fold is a phone feature: from sm up the summary is always shown.
        <div className={cn('flex flex-col gap-6', !summaryOpen && 'hidden sm:flex')}>
          <SummaryTiles summary={summary.data} />
          <SpendingInsights summary={summary.data} />
        </div>
      )}
      {list.data && (
        <div className="-mb-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOrder((o) => (o === 'DESC' ? 'ASC' : 'DESC'))}
            aria-label={order === 'DESC' ? 'Newest first. Show oldest first' : 'Oldest first. Show newest first'}
            className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            {order === 'DESC' ? <FiArrowDown aria-hidden size={16} /> : <FiArrowUp aria-hidden size={16} />}
            {order === 'DESC' ? 'Newest first' : 'Oldest first'}
          </button>
          {shared && canAdd && (summary.data?.owedToMembers ?? 0) > 0 && (
            <Button variant="outline" onClick={() => setReimbursing(true)}>
              <FiRepeat aria-hidden size={16} /> Reimburse…
            </Button>
          )}
        </div>
      )}
      {list.data && (
        <TransactionList
          items={list.data}
          order={order}
          carryover={summary.data ? { amount: summary.data.carryover, day: from } : undefined}
          showWho={shared}
          onOpen={(t) => setModal({ open: true, editing: t })}
        />
      )}
      {canAdd && (
        <button
          type="button"
          aria-label="Add an entry"
          onClick={() => setModal({ open: true, editing: null })}
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-30 flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-primary px-4 text-base font-semibold text-primary-foreground shadow-lg shadow-black/30 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none sm:bottom-8 sm:right-8 sm:px-6"
        >
          <FiPlus aria-hidden size={24} />
          <span className="hidden sm:inline">Add an entry</span>
        </button>
      )}
      <TransactionModal
        trackerId={tracker.id}
        open={modal.open}
        editing={modal.editing}
        range={fixedRange ? { from, to } : undefined}
        itemIds={itemIds}
        shared={shared}
        canEdit={canAdd}
        onOpenChange={(open) => setModal((m) => ({ ...m, open }))}
      />
      <ReimburseModal trackerId={tracker.id} open={reimbursing} onOpenChange={setReimbursing} />
    </div>
  )
}

type View = 'CUTOFF' | 'MONTH'

const VIEWS: { value: View; label: string }[] = [
  { value: 'CUTOFF', label: 'Per cutoff' },
  { value: 'MONTH', label: 'Monthly' },
]

/**
 * The one expense tracker of a budget. It can be read per cutoff or for the whole month, whatever way the budget is made,
 * and it switches between months, so what was missed can be logged earlier. It never makes another tracker: the items and
 * limits come from the budget.
 */
function LinkedLedger({ tracker, budget }: { tracker: Tracker; budget: Tracker }) {
  const monthlyBudget = budget.cadence === 'MONTHLY'
  const cutoffDay1 = budget.cutoffDay1 ?? 15
  const [params, setParams] = useSearchParams()
  const [cutoff, setCutoff] = useState<Cutoff>(() => readCutoff(params, cutoffDay1))
  const [view, setView] = useState<View>(() =>
    params.get('view') === 'cutoff' ? 'CUTOFF' : params.get('view') === 'month' || monthlyBudget ? 'MONTH' : 'CUTOFF',
  )
  const sync = (c: Cutoff, v: View) =>
    setParams({ month: monthKey(c.year, c.month0), slot: String(c.slot), view: v === 'MONTH' ? 'month' : 'cutoff' }, { replace: true })
  const go = (c: Cutoff) => {
    setCutoff(c)
    sync(c, view)
  }
  const pick = (v: View) => {
    setView(v)
    sync(cutoff, v)
  }
  const month = monthKey(cutoff.year, cutoff.month0)
  // A monthly budget is one period (slot 1). A per-cutoff budget read for the month is its two periods.
  const firstSlot = monthlyBudget || view === 'MONTH' ? 1 : cutoff.slot
  const needSecond = !monthlyBudget && view === 'MONTH'
  const first = useBudgetPeriod(budget.id, month, firstSlot)
  const second = useBudgetPeriod(budget.id, month, needSecond ? 2 : firstSlot)
  const fresh = (q: typeof first, slot: number) => (q.data && q.data.month === month && q.data.slot === slot ? q.data : null)
  const p1 = fresh(first, firstSlot)
  const p2 = needSecond ? fresh(second, 2) : null
  const periods = [p1, p2].filter((x): x is NonNullable<typeof x> => x !== null && x.stored && x.status === 'SAVED')
  const range = view === 'MONTH' ? rangeFor(cutoff.year, cutoff.month0, 'MONTH') : cutoffRange(cutoff.year, cutoff.month0, cutoffDay1, cutoff.slot)
  const hint = view === 'CUTOFF' ? `Covers ${shortDay(range.from)} to ${shortDay(range.to)}. Entries have to fall in these days.` : undefined
  const header = (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="Show spending" className="flex gap-6 border-b border-border">
        {VIEWS.map((v) => (
          <button
            key={v.value}
            type="button"
            aria-pressed={view === v.value}
            onClick={() => pick(v.value)}
            className={cn(
              '-mb-px min-h-11 border-b-2 px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring',
              view === v.value ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
      <CutoffBar value={cutoff} cutoffDay1={cutoffDay1} onChange={go} hint={hint} monthly={view === 'MONTH'} />
      <p className="text-center text-xs text-muted-foreground">
        Missed a day? Switch to an earlier {view === 'MONTH' ? 'month' : 'cutoff or month'} and log it there.
      </p>
    </div>
  )

  const error = first.error ?? second.error
  if (error) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <Alert tone="error">{error instanceof ApiError ? error.message : 'Could not load the budget.'}</Alert>
      </div>
    )
  }
  if (!p1 || (needSecond && !p2)) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <Spinner label="Loading" />
      </div>
    )
  }
  if (periods.length === 0) {
    const what =
      monthlyBudget || view === 'MONTH'
        ? monthLabel(cutoff.year, cutoff.month0)
        : `${monthLabel(cutoff.year, cutoff.month0)}, ${cutoff.slot === 1 ? '1st' : '2nd'} cutoff`
    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border p-5">
          <p className="font-semibold">{what} has no saved budget.</p>
          <p className="text-sm text-muted-foreground">
            Save that {monthlyBudget ? "month's" : view === 'MONTH' ? "month's" : "cutoff's"} budget first. Its items then show up here and you can
            log spending against them. This tracker stays the same one.{' '}
            <Link to={`${ROUTES.tracker(budget.id)}${cutoffQuery(cutoff)}`} className="font-semibold text-primary underline">
              Open the budget
            </Link>
          </p>
        </div>
      </div>
    )
  }
  const itemIds = periods.flatMap((x) => x.sections.flatMap((sec) => sec.lines.flatMap((l) => (l.itemId === null ? [] : [l.itemId]))))
  return (
    <Ledger key={`${month}-${view}-${cutoff.slot}`} tracker={tracker} from={range.from} to={range.to} fixedRange itemIds={itemIds} header={header} />
  )
}

/** An Expense tracker covers the days of its budget's cutoff. */
export function ExpenseView({ tracker }: { tracker: Tracker }) {
  const budget = useTracker(tracker.parentTrackerId ?? 0, tracker.parentTrackerId !== null)
  const [period, setPeriod] = useState<Period>(() => {
    const now = new Date()
    return { year: now.getFullYear(), month0: now.getMonth(), kind: 'MONTH' }
  })

  if (tracker.parentTrackerId !== null) {
    if (budget.isPending) return <Spinner label="Loading" />
    if (budget.isError || !budget.data) {
      return <Alert tone="error">{budget.error instanceof ApiError ? budget.error.message : 'Could not load the budget.'}</Alert>
    }
    return <LinkedLedger tracker={tracker} budget={budget.data} />
  }

  const { from, to } = rangeFor(period.year, period.month0, period.kind)
  return <Ledger tracker={tracker} from={from} to={to} fixedRange={false} header={<PeriodBar period={period} onChange={setPeriod} />} />
}
