import { useState } from 'react'
import { FiCopy } from 'react-icons/fi'
import { Link } from 'react-router-dom'
import { ApplyBudgetModal } from '@/components/budget/ApplyBudgetModal'
import { CutoffBar, type Cutoff } from '@/components/budget/CutoffBar'
import { Button } from '@/components/common/button'
import { Alert, Spinner } from '@/components/common/feedback'
import { ROUTES } from '@/constants/routes'
import { useBudgetPeriod } from '@/hooks/useBudget'
import { ApiError } from '@/services/api'
import type { Tracker } from '@/types/tracker'
import { monthKey, monthLabel } from '@/utils/dates'

/** Copy one cutoff's budget to other months, or make it repeat. Pick the cutoff to copy from, then choose where it goes. */
export function BudgetCopySettings({ tracker }: { tracker: Tracker }) {
  const cutoffDay1 = tracker.cutoffDay1 ?? 15
  const monthly = tracker.cadence === 'MONTHLY'
  const [cutoff, setCutoff] = useState<Cutoff>(() => {
    const now = new Date()
    return { year: now.getFullYear(), month0: now.getMonth(), slot: monthly || now.getDate() <= cutoffDay1 ? 1 : 2 }
  })
  const [applying, setApplying] = useState(false)
  const period = useBudgetPeriod(tracker.id, monthKey(cutoff.year, cutoff.month0), cutoff.slot)
  const items = period.data?.sections.reduce((n, s) => n + s.lines.length, 0) ?? 0
  const saved = period.data?.stored && period.data.status === 'SAVED'
  const label = monthly ? monthLabel(cutoff.year, cutoff.month0) : `${monthLabel(cutoff.year, cutoff.month0)}, ${cutoff.slot === 1 ? '1st' : '2nd'} cutoff`

  return (
    <div className="flex flex-col gap-4">
      <CutoffBar value={cutoff} cutoffDay1={cutoffDay1} onChange={setCutoff} monthly={monthly} />
      {period.isError && <Alert tone="error">{period.error instanceof ApiError ? period.error.message : 'Could not reach the server.'}</Alert>}
      {period.isPending ? (
        <Spinner label={monthly ? 'Loading month' : 'Loading cutoff'} />
      ) : (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {saved ? (
            <>
              <span className="font-medium text-foreground">{label}</span> is saved with {items} item{items === 1 ? '' : 's'}.
            </>
          ) : (
            <>
              <span className="font-medium text-foreground">{label}</span> is not saved yet.{' '}
              <Link to={ROUTES.tracker(tracker.id)} className="font-semibold text-primary underline">
                Open the budget
              </Link>{' '}
              and save it first.
            </>
          )}
        </p>
      )}
      <div>
        <Button variant="outline" disabled={!saved || items === 0} onClick={() => setApplying(true)}>
          <FiCopy aria-hidden size={18} /> Choose where to copy it
        </Button>
      </div>
      <ApplyBudgetModal trackerId={tracker.id} year={cutoff.year} month0={cutoff.month0} slot={cutoff.slot} monthly={monthly} open={applying} onOpenChange={setApplying} />
    </div>
  )
}
