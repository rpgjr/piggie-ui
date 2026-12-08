import { TrackerCard } from '@/components/trackers/TrackerCard'
import type { Tracker, TrackerScope } from '@/types/tracker'

const GROUPS: { scope: TrackerScope; title: string; empty: string }[] = [
  { scope: 'PERSONAL', title: 'Personal', empty: 'Only you can see these.' },
  { scope: 'SHARED', title: 'Shared', empty: 'Trackers you share, or that are shared with you.' },
]

/** The two menus from the plan: Personal (only you) and Shared (has other members). */
export function TrackerGroups({ trackers }: { trackers: Tracker[] }) {
  return (
    <div className="flex flex-col gap-8">
      {GROUPS.map(({ scope, title, empty }) => {
        const items = trackers.filter((t) => t.scope === scope)
        return (
          <section key={scope} aria-labelledby={`group-${scope}`} className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id={`group-${scope}`} className="text-lg font-bold">
                {title}
              </h2>
              <span className="text-sm text-muted-foreground">{items.length}</span>
            </div>
            {items.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                No {title.toLowerCase()} trackers yet. {empty}
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {items.map((tracker) => (
                  <li key={tracker.id}>
                    <TrackerCard tracker={tracker} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
