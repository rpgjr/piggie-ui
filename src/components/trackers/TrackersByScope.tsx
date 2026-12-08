import { Alert, Spinner } from '@/components/common/feedback'
import { TrackersByType } from '@/components/trackers/TrackersByType'
import { useTrackers } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import type { TrackerScope } from '@/types/tracker'

/** The active trackers of one scope, grouped by type. Archived ones live on the Archived page. */
export function TrackersByScope({ scope, label }: { scope: TrackerScope; label: string }) {
  const trackers = useTrackers(false)

  if (trackers.isPending) return <Spinner label="Loading trackers" />
  if (trackers.isError) {
    return (
      <Alert tone="error">
        {trackers.error instanceof ApiError ? trackers.error.message : 'Could not reach the server.'}
      </Alert>
    )
  }
  return <TrackersByType trackers={trackers.data.filter((t) => t.scope === scope)} empty={`No ${label} trackers yet.`} />
}
