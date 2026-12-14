import { createContext, useContext, useEffect } from 'react'

/** A modal that opens another one (a confirmation) hides itself meanwhile, so only one is on screen. Its form state stays. */
export const SuspendContext = createContext<((suspended: boolean) => void) | null>(null)

/** Call with true while a modal opened from inside another modal is showing. */
export function useSuspendParentModal(active: boolean) {
  const suspend = useContext(SuspendContext)
  useEffect(() => {
    if (!active || !suspend) return
    suspend(true)
    return () => suspend(false)
  }, [active, suspend])
}
