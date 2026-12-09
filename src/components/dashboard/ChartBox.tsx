import type { ReactNode } from 'react'
import { useElementSize } from '@/hooks/useElementSize'

/** Gives a chart exactly the room that is left, so it never forces the page to scroll. */
export function ChartBox({ children }: { children: (size: { width: number; height: number }) => ReactNode }) {
  const [ref, size] = useElementSize<HTMLDivElement>()
  return (
    <div ref={ref} className="relative min-h-0 min-w-0 flex-1">
      <div className="absolute inset-0">{children(size)}</div>
    </div>
  )
}

/** The facts next to a chart: a label, a number, and a line that says what it means. */
export function Fact({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={`truncate text-lg font-bold tabular-nums ${tone ?? ''}`}>{value}</dd>
      {note && <dd className="truncate text-xs text-muted-foreground">{note}</dd>}
    </div>
  )
}
