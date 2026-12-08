import { Link } from 'react-router-dom'
import { Alert, Spinner } from '@/components/common/feedback'
import { TrackerTile } from '@/components/common/tile'
import { StatTiles } from '@/components/dashboard/StatTiles'
import { TypeBreakdown } from '@/components/dashboard/TypeBreakdown'
import { ROUTES } from '@/constants/routes'
import { useTrackers } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import { trackerStats } from '@/utils/trackerStats'

export function DashboardPage() {
  const trackers = useTrackers()

  if (trackers.isPending) return <Spinner label="Loading dashboard" />
  if (trackers.isError) {
    return (
      <Alert tone="error">
        {trackers.error instanceof ApiError ? trackers.error.message : 'Could not reach the server.'}
      </Alert>
    )
  }
  if (trackers.data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
        Nothing here yet. Create your first tracker with the New tracker button, and its numbers will show up on this
        page.
      </p>
    )
  }

  const stats = trackerStats(trackers.data)
  return (
    <div className="flex flex-col gap-6">
      <StatTiles
        stats={[
          { label: 'All trackers', value: stats.total, note: 'Active, across every type' },
          { label: 'Personal', value: stats.personal, note: 'Only you can see these' },
          { label: 'Shared', value: stats.shared, note: 'Other people are members' },
          { label: 'Shared with me', value: stats.sharedWithMe, note: 'Owned by someone else' },
        ]}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TypeBreakdown rows={stats.byType} biggest={stats.biggestType} />
        <section aria-labelledby="recent" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="recent" className="text-lg font-bold">
              Recently added
            </h2>
            <Link to={ROUTES.personal} className="inline-flex h-11 items-center text-sm font-medium text-primary underline">
              See all
            </Link>
          </div>
          <ul className="flex flex-col gap-3">
            {stats.recent.map((tracker) => (
              <li key={tracker.id}>
                <TrackerTile tracker={tracker} />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="text-sm text-muted-foreground">
        Money totals, such as spent against budget, will appear here once transactions are added.
      </p>
    </div>
  )
}
