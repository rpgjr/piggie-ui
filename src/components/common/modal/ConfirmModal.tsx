import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { Modal } from '@/components/common/modal/Modal'
import { useSuspendParentModal } from '@/components/common/modal/suspend'

interface ConfirmModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  busy?: boolean
  error?: string | null
  onConfirm: () => void
}

export function ConfirmModal({ open, onOpenChange, title, description, confirmLabel, busy, error, onConfirm }: ConfirmModalProps) {
  useSuspendParentModal(open)
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <div className="flex flex-col gap-4">
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="danger" autoFocus onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="outline" onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
