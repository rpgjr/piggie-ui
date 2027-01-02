import { useState } from 'react'
import { FiTrash2 } from 'react-icons/fi'
import { Button } from '@/components/common/button'
import { Alert, Spinner } from '@/components/common/feedback'
import { DeleteTrackerModal } from '@/components/trackers/DeleteTrackerModal'
import { TrackersByType } from '@/components/trackers/TrackersByType'
import { useTrackers } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import type { Tracker, TrackerScope } from '@/types/tracker'

const SCOPES: { scope: TrackerScope; title: string }[] = [
  { scope: 'PERSONAL', title: 'Personal' },
  { scope: 'SHARED', title: 'Shared' },
]

/** Archived trackers, personal and shared, each grouped by type. Open one to restore it, or delete it for good. */
export function ArchivedPage() {
  const trackers = useTrackers(true)
  const [deleting, setDeleting] = useState<Tracker | null>(null)

  if (trackers.isPending) return <Spinner label="Loading archived trackers" />
  if (trackers.isError) {
    return <Alert tone="error">{trackers.error instanceof ApiError ? trackers.error.message : 'Could not reach the server.'}</Alert>
  }
  if (trackers.data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
        Nothing is archived. Archive a tracker from its page and it will wait here until you restore it.
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-10">
      {SCOPES.map(({ scope, title }) => {
        const items = trackers.data.filter((t) => t.scope === scope)
        if (items.length === 0) return null
        return (
          <section key={scope} aria-labelledby={`archived-${scope}`} className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-2 border-b border-border pb-2">
              <h2 id={`archived-${scope}`} className="text-xl font-bold">
                {title}
              </h2>
              <span className="text-sm text-muted-foreground">{items.length}</span>
            </div>
            <TrackersByType
              trackers={items}
              empty=""
              heading="h3"
              action={(t) =>
                // Only an owner can delete. A budget's expense tracker goes with its budget.
                t.myRole === 'OWNER' && t.parentTrackerId === null ? (
                  <Button
                    variant="outline"
                    size="icon"
                    className="border-destructive/50 text-destructive"
                    aria-label={`Delete ${t.name} for good`}
                    onClick={() => setDeleting(t)}
                  >
                    <FiTrash2 aria-hidden size={18} />
                  </Button>
                ) : undefined
              }
            />
          </section>
        )
      })}
      {deleting && <DeleteTrackerModal tracker={deleting} onClose={() => setDeleting(null)} />}
    </div>
  )
}
