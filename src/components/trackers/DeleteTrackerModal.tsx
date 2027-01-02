import { useState } from 'react'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { useDeleteTracker } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import type { Tracker } from '@/types/tracker'

/** Deleting for good needs the name typed, so it cannot be done by a stray tap. */
export function DeleteTrackerModal({ tracker, onClose, onDeleted }: { tracker: Tracker; onClose: () => void; onDeleted?: () => void }) {
  const remove = useDeleteTracker()
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const budget = tracker.type === 'BUDGET'
  const matches = typed.trim() === tracker.name

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!matches) return
    setError(null)
    try {
      await remove.mutateAsync(tracker.id)
      onDeleted?.()
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    }
  }

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title="Delete this tracker for good?"
      description={`Everything in ${tracker.name} is deleted${budget ? ', and so is its expense tracker' : ''}. This cannot be undone.`}
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {error && <Alert tone="error">{error}</Alert>}
        <FormField label={`Type "${tracker.name}" to confirm`}>
          <Input autoComplete="off" autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" disabled={!matches || remove.isPending}>
            {remove.isPending ? 'Deleting…' : 'Delete for good'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
