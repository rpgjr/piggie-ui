import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { Tooltip } from '@/components/common/feedback'
import { cutoffRange, monthLabel, shortDay } from '@/utils/dates'
import { cn } from '@/utils/cn'

export interface Cutoff {
  year: number
  month0: number
  slot: 1 | 2
}

const arrow = 'flex size-11 items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring'

/** Pick the month, then the first or second cutoff. Each shows the days it covers. */
export function CutoffBar({
  value,
  cutoffDay1,
  onChange,
  hint,
  monthly = false,
}: {
  value: Cutoff
  cutoffDay1: number
  onChange: (c: Cutoff) => void
  /** A note shown as a tooltip on the cutoff that is open. */
  hint?: string
  /** A monthly budget has no cutoffs, so only the month is picked. */
  monthly?: boolean
}) {
  function shift(by: number) {
    const d = new Date(value.year, value.month0 + by, 1)
    onChange({ ...value, year: d.getFullYear(), month0: d.getMonth() })
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Previous month" className={arrow} onClick={() => shift(-1)}>
          <FiChevronLeft aria-hidden size={22} />
        </button>
        <h2 className="text-lg font-bold" aria-live="polite">
          {monthLabel(value.year, value.month0)}
        </h2>
        <button type="button" aria-label="Next month" className={arrow} onClick={() => shift(1)}>
          <FiChevronRight aria-hidden size={22} />
        </button>
      </div>
      {!monthly && (
        <div role="group" aria-label="Cutoff" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {([1, 2] as const).map((slot) => {
            const r = cutoffRange(value.year, value.month0, cutoffDay1, slot)
            const tab = (
              <button
                key={slot}
                type="button"
                aria-pressed={value.slot === slot}
                onClick={() => onChange({ ...value, slot })}
                className={cn(
                  'flex min-h-12 flex-col items-center justify-center rounded-lg px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring',
                  value.slot === slot ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span>{slot === 1 ? '1st cutoff' : '2nd cutoff'}</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {shortDay(r.from)} to {shortDay(r.to)}
                </span>
              </button>
            )
            return hint && value.slot === slot ? (
              <Tooltip key={slot} content={hint}>
                {tab}
              </Tooltip>
            ) : (
              tab
            )
          })}
        </div>
      )}
    </div>
  )
}
