import { useState } from 'react'
import { FiPlus } from 'react-icons/fi'
import { Link, useSearchParams } from 'react-router-dom'
import { CutoffBar, type Cutoff } from '@/components/budget/CutoffBar'
import { Alert, Spinner } from '@/components/common/feedback'
import { PeriodBar, type Period } from '@/components/expense/PeriodBar'
import { SpendingInsights } from '@/components/expense/SpendingInsights'
import { SummaryTiles } from '@/components/expense/SummaryTiles'
import { TransactionList } from '@/components/expense/TransactionList'
import { TransactionModal } from '@/components/expense/TransactionModal'
import { ROUTES } from '@/constants/routes'
import { useBudgetPeriod } from '@/hooks/useBudget'
import { useTracker } from '@/hooks/useTrackers'
import { useSummary, useTransactions } from '@/hooks/useTransactions'
import { ApiError } from '@/services/api'
import type { Tracker } from '@/types/tracker'
import type { Transaction } from '@/types/transaction'
import { cutoffQuery, readCutoff } from '@/utils/cutoffParams'
import { monthKey, monthLabel, rangeFor, shortDay } from '@/utils/dates'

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

function Ledger({ tracker, from, to, fixedRange, itemIds, header }: LedgerProps) {
  const [modal, setModal] = useState<{ open: boolean; editing: Transaction | null }>({ open: false, editing: null })
  const list = useTransactions(tracker.id, from, to)
  const summary = useSummary(tracker.id, from, to)
  const failure = list.error ?? summary.error
  const canAdd = tracker.canEdit && !tracker.archived

  return (
    <div className="flex flex-col gap-6 pb-24">
      {header}
      {failure && (
        <Alert tone="error">{failure instanceof ApiError ? failure.message : 'Could not reach the server.'}</Alert>
      )}
      {(list.isPending || summary.isPending) && <Spinner label="Loading" />}
      {summary.data && <SummaryTiles summary={summary.data} />}
      {summary.data && <SpendingInsights summary={summary.data} />}
      {list.data && (
        <TransactionList
          items={list.data}
          showWho={tracker.scope === 'SHARED'}
          onOpen={canAdd ? (t) => setModal({ open: true, editing: t }) : undefined}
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
        onOpenChange={(open) => setModal((m) => ({ ...m, open }))}
      />
    </div>
  )
}

/**
 * The one expense tracker of a budget. It switches between the budget's months and cutoffs, so what was missed can be
 * logged in an earlier cutoff, and it never makes another tracker: each cutoff's items and limits come from the budget.
 */
function LinkedLedger({ tracker, budget }: { tracker: Tracker; budget: Tracker }) {
  const cutoffDay1 = budget.cutoffDay1 ?? 15
  const [params, setParams] = useSearchParams()
  const [cutoff, setCutoff] = useState<Cutoff>(() => readCutoff(params, cutoffDay1))
  const go = (c: Cutoff) => {
    setCutoff(c)
    setParams({ month: monthKey(c.year, c.month0), slot: String(c.slot) }, { replace: true })
  }
  const month = monthKey(cutoff.year, cutoff.month0)
  const period = useBudgetPeriod(budget.id, month, cutoff.slot)
  const p = period.data && period.data.month === month && period.data.slot === cutoff.slot ? period.data : null
  const saved = p !== null && p.stored && p.status === 'SAVED'
  const hint = p ? `Covers ${shortDay(p.startsOn)} to ${shortDay(p.endsOn)}. Entries have to fall in these days.` : undefined
  const header = (
    <div className="flex flex-col gap-2">
      <CutoffBar value={cutoff} cutoffDay1={cutoffDay1} onChange={go} hint={hint} />
      <p className="text-center text-xs text-muted-foreground">Missed a day? Switch to an earlier cutoff or month and log it there.</p>
    </div>
  )

  if (period.isError) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <Alert tone="error">{period.error instanceof ApiError ? period.error.message : 'Could not load the budget.'}</Alert>
      </div>
    )
  }
  if (!p) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <Spinner label="Loading" />
      </div>
    )
  }
  if (!saved) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border p-5">
          <p className="font-semibold">
            {monthLabel(cutoff.year, cutoff.month0)}, {cutoff.slot === 1 ? '1st' : '2nd'} cutoff has no saved budget.
          </p>
          <p className="text-sm text-muted-foreground">
            Save that cutoff's budget first. Its items then show up here and you can log spending against them. This tracker stays the same one.{' '}
            <Link to={`${ROUTES.tracker(budget.id)}${cutoffQuery(cutoff)}`} className="font-semibold text-primary underline">
              Open the budget
            </Link>
          </p>
        </div>
      </div>
    )
  }
  const itemIds = p.sections.flatMap((s) => s.lines.map((l) => l.itemId))
  return (
    <Ledger
      key={`${month}-${cutoff.slot}`}
      tracker={tracker}
      from={p.startsOn}
      to={p.endsOn}
      fixedRange
      itemIds={itemIds}
      header={header}
    />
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
