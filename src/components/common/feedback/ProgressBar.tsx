import { cn } from '@/utils/cn'

interface ProgressBarProps {
  /** 0 to 100. Values outside are clamped. */
  value: number
  tone?: 'primary' | 'destructive' | 'muted'
  /** What the bar measures, for screen readers. */
  label: string
  className?: string
}

/** A thin bar. The number it shows should always be written out next to it too. */
export function ProgressBar({ value, tone = 'primary', label, className }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn('h-2 overflow-hidden rounded-full bg-muted', className)}
    >
      <div
        className={cn('h-full rounded-full', tone === 'destructive' ? 'bg-destructive' : tone === 'muted' ? 'bg-muted-foreground/50' : 'bg-primary')}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
