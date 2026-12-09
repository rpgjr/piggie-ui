import { useState } from 'react'
import { FiArchive, FiArrowLeft, FiRotateCcw, FiUsers } from 'react-icons/fi'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '@/components/common/badge'
import { Button } from '@/components/common/button'
import { Alert, Spinner } from '@/components/common/feedback'
import { ConfirmModal } from '@/components/common/modal'
import { ExpenseView } from '@/components/expense/ExpenseView'
import { MembersModal } from '@/components/members/MembersModal'
import { ROUTES } from '@/constants/routes'
import { TRACKER_ROLE_LABEL, TRACKER_TYPE_LABEL } from '@/constants/tracker'
import { useArchiveTracker, useRestoreTracker, useTracker } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'

export function TrackerPage() {
  const id = Number(useParams().id)
  const tracker = useTracker(id)
  const archive = useArchiveTracker()
  const restore = useRestoreTracker()
  const [membersOpen, setMembersOpen] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (tracker.isPending) return <Spinner label="Loading tracker" />
  if (tracker.isError || !tracker.data) {
    const notFound = tracker.error instanceof ApiError && tracker.error.status === 404
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="error">{notFound ? 'That tracker does not exist, or you are not a member.' : 'Could not load the tracker.'}</Alert>
        <div>
          <Link to={ROUTES.home} className="font-medium underline">
            Back to trackers
          </Link>
        </div>
      </div>
    )
  }

  const t = tracker.data
  const isOwner = t.myRole === 'OWNER'

  async function onArchive() {
    setError(null)
    try {
      await archive.mutateAsync(t.id)
      setArchiving(false)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server.')
    }
  }

  async function onRestore() {
    setError(null)
    try {
      await restore.mutateAsync(t.id)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server.')
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <Link to={ROUTES.home} className="inline-flex h-11 w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <FiArrowLeft aria-hidden /> All trackers
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="break-words text-2xl font-bold">{t.name}</h1>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="primary">{TRACKER_TYPE_LABEL[t.type]}</Badge>
            <Badge>{t.scope === 'SHARED' ? 'Shared' : 'Personal'}</Badge>
            <Badge>{TRACKER_ROLE_LABEL[t.myRole]}</Badge>
            {t.archived && <Badge tone="warning">Archived</Badge>}
          </div>
          {t.description && <p className="text-muted-foreground">{t.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setMembersOpen(true)}>
            <FiUsers aria-hidden size={18} /> Members
          </Button>
          {isOwner &&
            (t.archived ? (
              <Button variant="outline" onClick={onRestore} disabled={restore.isPending}>
                <FiRotateCcw aria-hidden size={18} /> Restore
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setArchiving(true)}>
                <FiArchive aria-hidden size={18} /> Archive
              </Button>
            ))}
        </div>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {!t.canEdit && <Alert>You can view this tracker but not change it.</Alert>}
      {t.type === 'EXPENSE' ? (
        <ExpenseView tracker={t} />
      ) : (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
          This kind of tracker does not take entries yet. Expense trackers do.
        </div>
      )}
      <MembersModal tracker={t} open={membersOpen} onOpenChange={setMembersOpen} />
      <ConfirmModal
        open={archiving}
        onOpenChange={setArchiving}
        title="Archive this tracker?"
        description="It moves to Archived. Nothing is deleted, and you can restore it."
        confirmLabel="Archive"
        busy={archive.isPending}
        error={error}
        onConfirm={onArchive}
      />
    </section>
  )
}
