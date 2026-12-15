import * as Dialog from '@radix-ui/react-dialog'
import { useState, type ReactNode } from 'react'
import { FiX } from 'react-icons/fi'
import { SuspendContext } from '@/components/common/modal/suspend'
import { cn } from '@/utils/cn'

interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  /** Wide gives a form or a set of details more room. */
  size?: 'md' | 'lg' | 'wide' | 'xl'
}

/** Radix Dialog: focus is trapped, Escape closes it and focus returns to the button that opened it. */
export function Modal({ open, onOpenChange, title, description, children, size = 'md' }: ModalProps) {
  const [suspended, setSuspended] = useState(false)
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={cn('fixed inset-0 z-40 bg-black/50', suspended && 'invisible')} />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:p-6',
            size === 'xl' ? 'max-w-3xl' : size === 'wide' ? 'max-w-2xl' : size === 'lg' ? 'max-w-xl' : 'max-w-md',
            suspended && 'invisible',
          )}
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="text-lg font-bold leading-tight">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="text-sm text-muted-foreground">{description}</Dialog.Description>
              ) : (
                <Dialog.Description className="sr-only">{title}</Dialog.Description>
              )}
            </div>
            <Dialog.Close
              aria-label="Close"
              className="-mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <FiX aria-hidden size={20} />
            </Dialog.Close>
          </div>
          <SuspendContext.Provider value={setSuspended}>{children}</SuspendContext.Provider>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
