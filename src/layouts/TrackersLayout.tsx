import { useState } from 'react'
import { FiPlus } from 'react-icons/fi'
import { Link, Outlet } from 'react-router-dom'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { CreateTrackerModal } from '@/components/trackers/CreateTrackerModal'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'

/** The page frame for the Dashboard, Personal and Shared pages. The links to them are in the top bar. */
export function TrackersLayout() {
  const { user } = useAuth()
  const [creating, setCreating] = useState(false)
  const canCreate = user?.role === 'CREATOR'

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Trackers</h1>
        {canCreate && (
          <Button onClick={() => setCreating(true)}>
            <FiPlus aria-hidden size={18} />
            New tracker
          </Button>
        )}
      </div>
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
      {canCreate && <CreateTrackerModal open={creating} onOpenChange={setCreating} />}
    </section>
  )
}
