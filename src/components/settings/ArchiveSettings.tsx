import { useState } from 'react'
import { FiArchive, FiRotateCcw } from 'react-icons/fi'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { ConfirmModal } from '@/components/common/modal'
import { useArchiveTracker, useRestoreTracker } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import type { Tracker } from '@/types/tracker'

/** Archive moves a tracker out of the way without deleting anything. Restore brings it back. */
export function ArchiveSettings({ tracker }: { tracker: Tracker }) {
  const archive = useArchiveTracker()
  const restore = useRestoreTracker()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fail = (e: unknown) => setError(e instanceof ApiError ? e.message : 'Could not reach the server.')

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert tone="error">{error}</Alert>}
      {tracker.archived ? (
        <div>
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
        </div>
      ) : (
        <div>
          <Button variant="outline" className="border-destructive/50 text-destructive" onClick={() => setConfirming(true)}>
            <FiArchive aria-hidden size={18} /> Archive this tracker
          </Button>
        </div>
      )}
      <ConfirmModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Archive this tracker?"
        description="It moves to Archived. Nothing is deleted, and you can restore it here any time."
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
