import { useState } from 'react'
import { FiPlus } from 'react-icons/fi'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/button'
import { Alert, Spinner } from '@/components/common/feedback'
import { ROUTES } from '@/constants/routes'
import { CreateTrackerModal } from '@/components/trackers/CreateTrackerModal'
import { TrackerGroups } from '@/components/trackers/TrackerGroups'
import { useAuth } from '@/hooks/useAuth'
import { useTrackers } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'

export function MyTrackersPage() {
  const { user } = useAuth()
  const [creating, setCreating] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const trackers = useTrackers(showArchived)
  const canCreate = user?.role === 'CREATOR'

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{showArchived ? 'Archived trackers' : 'My trackers'}</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? 'Show active' : 'Show archived'}
          </Button>
          {canCreate && (
            <Button onClick={() => setCreating(true)}>
              <FiPlus aria-hidden size={18} />
              New tracker
            </Button>
          )}
        </div>
      </div>
      {user?.role === 'ADMIN' && (
        <Alert>
          The admin account does not hold trackers. Make a Creator account on the <Link to={ROUTES.adminUsers} className="font-semibold underline">Users</Link> page.
        </Alert>
      )}
      {trackers.isPending && <Spinner label="Loading trackers" />}
      {trackers.isError && (
        <Alert tone="error">
          {trackers.error instanceof ApiError ? trackers.error.message : 'Could not reach the server.'}
        </Alert>
      )}
      {trackers.data && <TrackerGroups trackers={trackers.data} />}
      {canCreate && <CreateTrackerModal open={creating} onOpenChange={setCreating} />}
    </section>
  )
}
