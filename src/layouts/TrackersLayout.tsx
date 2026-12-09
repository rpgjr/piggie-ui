import { useState } from 'react'
import { FiPlus } from 'react-icons/fi'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { CreateTrackerModal } from '@/components/trackers/CreateTrackerModal'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'

/** Titles for the list pages. The Dashboard has none: it is a summary, not a tracker list. */
const TITLES: Record<string, string> = {
  [ROUTES.personal]: 'Personal trackers',
  [ROUTES.shared]: 'Shared trackers',
  [ROUTES.archived]: 'Archived trackers',
}

/** The page frame for the Dashboard, Personal, Shared and Archived pages. The links to them are in the sidebar. */
export function TrackersLayout() {
  const { user } = useAuth()
  const [creating, setCreating] = useState(false)
  const { pathname } = useLocation()
  const title = TITLES[pathname]
  const canCreate = user?.role === 'CREATOR' && pathname !== ROUTES.home && pathname !== ROUTES.archived

  return (
    <section className="flex flex-col gap-6">
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">{title}</h1>
          {canCreate && (
            <Button onClick={() => setCreating(true)}>
              <FiPlus aria-hidden size={18} />
              New tracker
            </Button>
          )}
        </div>
      ) : (
        <h1 className="sr-only">Dashboard</h1>
      )}
      {user?.role === 'ADMIN' && (
        <Alert>
          The admin account does not hold trackers. Make a Creator account on the{' '}
          <Link to={ROUTES.adminUsers} className="font-semibold underline">
            Users
          </Link>{' '}
          page.
        </Alert>
      )}
      <Outlet />
      {user?.role === 'CREATOR' && <CreateTrackerModal open={creating} onOpenChange={setCreating} />}
    </section>
  )
}
