import { FiChevronRight } from 'react-icons/fi'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/common/badge'
import { Card } from '@/components/common/card'
import { ROUTES } from '@/constants/routes'
import { TRACKER_ROLE_LABEL, TRACKER_TYPE_LABEL } from '@/constants/tracker'
import type { Tracker } from '@/types/tracker'

function detail(tracker: Tracker) {
  if (tracker.type === 'BUDGET' && tracker.cadence === 'MONTHLY') return 'One budget a month'
  if (tracker.type === 'BUDGET' && tracker.cutoffDay1 && tracker.cutoffDay2) {
    return `Cutoffs on the ${tracker.cutoffDay1}th and ${tracker.cutoffDay2}th`
  }
  if (tracker.type === 'DEBT' && tracker.counterpartyName) {
    return tracker.debtDirection === 'I_OWE'
      ? `I owe ${tracker.counterpartyName}`
      : `${tracker.counterpartyName} owes me`
  }
  return tracker.description
}

export function TrackerTile({ tracker }: { tracker: Tracker }) {
  const text = detail(tracker)
  return (
    <Link
      to={ROUTES.tracker(tracker.id)}
      className="block min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Card className="flex h-full items-center gap-3 p-4 transition-colors hover:bg-muted/60">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate font-semibold">{tracker.name}</span>
          {text && <span className="truncate text-sm text-muted-foreground">{text}</span>}
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="primary">{TRACKER_TYPE_LABEL[tracker.type]}</Badge>
            {tracker.myRole !== 'OWNER' && <Badge>{TRACKER_ROLE_LABEL[tracker.myRole]}</Badge>}
            {tracker.archived && <Badge tone="warning">Archived</Badge>}
          </div>
        </div>
        <FiChevronRight aria-hidden size={20} className="shrink-0 text-muted-foreground" />
      </Card>
    </Link>
  )
}
