import { useState } from 'react'
import { FiArchive, FiRotateCcw, FiTrash2 } from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { ConfirmModal } from '@/components/common/modal'
import { DeleteTrackerModal } from '@/components/trackers/DeleteTrackerModal'
import { ROUTES } from '@/constants/routes'
import { useArchiveTracker, useRestoreTracker } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import type { Tracker } from '@/types/tracker'
import { ARCHIVE_RETENTION_DAYS, archiveCountdown } from '@/utils/archive'

/** Archive moves a tracker out of the way without deleting anything. Restore brings it back. */
export function ArchiveSettings({ tracker }: { tracker: Tracker }) {
  const archive = useArchiveTracker()
  const restore = useRestoreTracker()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fail = (e: unknown) => setError(e instanceof ApiError ? e.message : 'Could not reach the server.')

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert tone="error">{error}</Alert>}
      {tracker.archived ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {tracker.archivedAt ? `${archiveCountdown(tracker.archivedAt)}. ` : ''}An archived tracker is deleted for good after{' '}
            {ARCHIVE_RETENTION_DAYS} days. Restore it before then to keep it.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={restore.isPending}
              onClick={() => {
                setError(null)
                restore.mutateAsync(tracker.id).catch(fail)
              }}
            >
              <FiRotateCcw aria-hidden size={18} /> {restore.isPending ? 'Restoring…' : 'Restore this tracker'}
            </Button>
            {tracker.parentTrackerId === null && (
              <Button variant="outline" className="border-destructive/50 text-destructive" onClick={() => setDeleting(true)}>
                <FiTrash2 aria-hidden size={18} /> Delete for good
              </Button>
            )}
          </div>
          {tracker.parentTrackerId !== null && (
            <p className="text-sm text-muted-foreground">This is the expense tracker of a budget. It is deleted when the budget is.</p>
          )}
        </div>
      ) : (
        <div>
          <Button variant="outline" className="border-destructive/50 text-destructive" onClick={() => setConfirming(true)}>
            <FiArchive aria-hidden size={18} /> Archive this tracker
          </Button>
        </div>
      )}
      {deleting && <DeleteTrackerModal tracker={tracker} onClose={() => setDeleting(false)} onDeleted={() => navigate(ROUTES.archived)} />}
      <ConfirmModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Archive this tracker?"
        description={`It moves to Archived. Nothing is deleted yet. You can restore it for ${ARCHIVE_RETENTION_DAYS} days, then it is deleted for good.`}
        confirmLabel="Archive"
        busy={archive.isPending}
        error={error}
        onConfirm={async () => {
          setError(null)
          try {
            await archive.mutateAsync(tracker.id)
            setConfirming(false)
          } catch (e) {
            fail(e)
          }
        }}
      />
    </div>
  )
}
