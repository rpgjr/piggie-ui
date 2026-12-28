import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import { ConfirmModal } from '@/components/common/modal/ConfirmModal'

/** Asks before the person leaves the page with changes they have not saved. Covers links, back, and closing the tab. */
export function UnsavedChangesModal({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  return (
    <ConfirmModal
      open={blocker.state === 'blocked'}
      onOpenChange={(open) => !open && blocker.state === 'blocked' && blocker.reset()}
      title="Leave without saving?"
      description="You have changes that are not saved. If you leave now, they are lost."
      confirmLabel="Leave without saving"
      onConfirm={() => blocker.state === 'blocked' && blocker.proceed()}
    />
  )
}
