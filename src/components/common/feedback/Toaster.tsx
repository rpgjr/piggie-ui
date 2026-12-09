import { useEffect, useRef } from 'react'
import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi'
import { cn } from '@/utils/cn'
import { dismissToast, useToasts, type ToastItem, type ToastTone } from './toast'

const TONES: Record<ToastTone, { icon: typeof FiInfo; tint: string; accent: string; ms: number }> = {
  success: { icon: FiCheckCircle, tint: 'bg-emerald-500/10', accent: 'border-l-emerald-500 text-emerald-600 dark:text-emerald-400', ms: 4000 },
  info: { icon: FiInfo, tint: 'bg-sky-500/10', accent: 'border-l-sky-500 text-sky-600 dark:text-sky-400', ms: 5000 },
  warning: { icon: FiAlertTriangle, tint: 'bg-amber-500/10', accent: 'border-l-amber-500 text-amber-600 dark:text-amber-400', ms: 7000 },
  error: { icon: FiAlertCircle, tint: 'bg-destructive/10', accent: 'border-l-destructive text-destructive', ms: 8000 },
}

function Toast({ item }: { item: ToastItem }) {
  const { icon: Icon, tint, accent, ms } = TONES[item.tone]
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const start = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => dismissToast(item.id), ms)
  }
  useEffect(() => {
    start()
    return () => clearTimeout(timer.current)
  })

  return (
    <div
      role={item.tone === 'error' || item.tone === 'warning' ? 'alert' : 'status'}
      onMouseEnter={() => clearTimeout(timer.current)}
      onMouseLeave={start}
      className="pointer-events-auto animate-[toast-in_180ms_ease-out] overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-lg motion-reduce:animate-none"
    >
      <div className={cn('flex items-start gap-3 border-l-4 py-3 pl-3 pr-1', tint, accent)}>
        <Icon aria-hidden size={20} className="mt-0.5 shrink-0" />
        <p className="min-w-0 flex-1 py-0.5 text-sm font-medium text-card-foreground">{item.text}</p>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => dismissToast(item.id)}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <FiX aria-hidden size={16} />
        </button>
      </div>
    </div>
  )
}

/** Where toasts show: the top of the screen on a phone, the top right on a wider one. Mount it once. */
export function Toaster() {
  const items = useToasts()
  return (
    <div className="pointer-events-none fixed inset-x-3 top-3 z-[100] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:top-4 sm:w-96">
      {items.map((t) => (
        <Toast key={t.id} item={t} />
      ))}
    </div>
  )
}
