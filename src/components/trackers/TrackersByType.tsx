import type { ReactNode } from 'react'
import { TrackerTile } from '@/components/common/tile'
import { TRACKER_TYPE_LABEL, TRACKER_TYPES } from '@/constants/tracker'
import type { Tracker } from '@/types/tracker'

/** Trackers grouped under their type: Budget, Expense, Debt, Installment, Subscription. Empty types are left out. */
export function TrackersByType({
  trackers,
  empty,
  heading: Heading = 'h2',
  action,
}: {
  trackers: Tracker[]
  empty: string
  heading?: 'h2' | 'h3'
  /** A button for the end of each tile, or nothing for a tile. */
  action?: (tracker: Tracker) => ReactNode
}) {
  const groups = TRACKER_TYPES.map((type) => ({ type, items: trackers.filter((t) => t.type === type) })).filter((g) => g.items.length > 0)
  if (groups.length === 0) {
    return <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">{empty}</p>
  }
  return (
    <div className="flex flex-col gap-8">
      {groups.map(({ type, items }) => (
        <section key={type} aria-labelledby={`type-${type}`} className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <Heading id={`type-${type}`} className="text-lg font-bold">
              {TRACKER_TYPE_LABEL[type]}
            </Heading>
            <span className="text-sm text-muted-foreground">{items.length}</span>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {items.map((tracker) => (
              <li key={tracker.id}>
                <TrackerTile tracker={tracker} action={action?.(tracker)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
