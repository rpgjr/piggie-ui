import { cn } from '@/utils/cn'

export function Spinner({ label = 'Loading', className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn('flex items-center justify-center gap-3 py-10 text-muted-foreground', className)}>
      <span
        aria-hidden
        className="size-5 animate-spin rounded-full border-2 border-border border-t-primary motion-reduce:animate-none"
      />
      <span className="text-sm">{label}…</span>
    </div>
  )
}
