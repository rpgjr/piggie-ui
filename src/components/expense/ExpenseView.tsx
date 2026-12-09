import { useState } from 'react'
import { FiPlus } from 'react-icons/fi'
import { Button } from '@/components/common/button'
import { Alert, Spinner } from '@/components/common/feedback'
import { PeriodBar, type Period } from '@/components/expense/PeriodBar'
import { SpendingInsights } from '@/components/expense/SpendingInsights'
import { SummaryTiles } from '@/components/expense/SummaryTiles'
import { TransactionList } from '@/components/expense/TransactionList'
import { TransactionModal } from '@/components/expense/TransactionModal'
import { useSummary, useTransactions } from '@/hooks/useTransactions'
import { ApiError } from '@/services/api'
import type { Tracker } from '@/types/tracker'
import type { Transaction } from '@/types/transaction'
import { rangeFor } from '@/utils/dates'

/** The Expense tracker: pick a period, see the totals, add and edit entries. */
export function ExpenseView({ tracker }: { tracker: Tracker }) {
  const [period, setPeriod] = useState<Period>(() => {
    const now = new Date()
    return { year: now.getFullYear(), month0: now.getMonth(), kind: 'MONTH' }
  })
  const [modal, setModal] = useState<{ open: boolean; editing: Transaction | null }>({ open: false, editing: null })
  const { from, to } = rangeFor(period.year, period.month0, period.kind)
  const list = useTransactions(tracker.id, from, to)
  const summary = useSummary(tracker.id, from, to)
  const failure = list.error ?? summary.error

  return (
    <div className="flex flex-col gap-6">
      <PeriodBar period={period} onChange={setPeriod} />
      {tracker.canEdit && !tracker.archived && (
        <Button size="lg" className="w-full sm:w-fit" onClick={() => setModal({ open: true, editing: null })}>
          <FiPlus aria-hidden size={20} />
          Add an entry
        </Button>
      )}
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
          onOpen={tracker.canEdit && !tracker.archived ? (t) => setModal({ open: true, editing: t }) : undefined}
        />
      )}
      <TransactionModal
        trackerId={tracker.id}
        open={modal.open}
        editing={modal.editing}
        onOpenChange={(open) => setModal((m) => ({ ...m, open }))}
      />
    </div>
  )
}
