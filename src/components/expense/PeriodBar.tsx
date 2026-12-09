import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { monthLabel, type RangeKind } from '@/utils/dates'
import { cn } from '@/utils/cn'

export interface Period {
  year: number
  month0: number
  kind: RangeKind
}

const KINDS: { kind: RangeKind; label: string }[] = [
  { kind: 'MONTH', label: 'Whole month' },
  { kind: 'FIRST', label: '1st to 15th' },
  { kind: 'SECOND', label: '16th to end' },
]

const arrow =
  'flex size-11 items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring'

/** Pick the month, then the whole month or one payday half. */
export function PeriodBar({ period, onChange }: { period: Period; onChange: (period: Period) => void }) {
  function shift(by: number) {
    const d = new Date(period.year, period.month0 + by, 1)
    onChange({ ...period, year: d.getFullYear(), month0: d.getMonth() })
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Previous month" className={arrow} onClick={() => shift(-1)}>
          <FiChevronLeft aria-hidden size={22} />
        </button>
        <h2 className="text-lg font-bold" aria-live="polite">
          {monthLabel(period.year, period.month0)}
        </h2>
        <button type="button" aria-label="Next month" className={arrow} onClick={() => shift(1)}>
          <FiChevronRight aria-hidden size={22} />
        </button>
      </div>
      <div role="group" aria-label="Part of the month" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {KINDS.map(({ kind, label }) => (
          <button
            key={kind}
            type="button"
            aria-pressed={period.kind === kind}
            onClick={() => onChange({ ...period, kind })}
            className={cn(
              'min-h-11 rounded-lg px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring',
              period.kind === kind ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
