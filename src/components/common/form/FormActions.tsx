import type { ReactNode } from 'react'

/**
 * The buttons at the foot of a modal. They stay fixed at the bottom while the form scrolls, so Save and Cancel never need a scroll to reach.
 * The negative margins undo the modal's padding so the bar spans its full width.
 */
export function FormActions({ children }: { children: ReactNode }) {
  return (
    <div className="sticky -bottom-5 z-10 -mx-5 -mb-5 mt-2 flex flex-wrap items-center justify-end gap-2 border-t border-border bg-card px-5 py-3 sm:-mx-6 sm:-bottom-6 sm:-mb-6 sm:px-6 sm:py-4">
      {children}
    </div>
  )
}
