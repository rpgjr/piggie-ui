import { FiPlus } from 'react-icons/fi'

interface AddFabProps {
  /** Names the button for screen readers, and shows beside the plus from the sm breakpoint up. */
  label: string
  onClick: () => void
}

/** The round add button fixed to the corner of a tracker. Every tracker except the budget adds its entries with it. */
export function AddFab({ label, onClick }: AddFabProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-30 flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-primary px-4 text-base font-semibold text-primary-foreground shadow-lg shadow-black/30 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none sm:bottom-8 sm:right-8 sm:px-6"
    >
      <FiPlus aria-hidden size={24} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}
