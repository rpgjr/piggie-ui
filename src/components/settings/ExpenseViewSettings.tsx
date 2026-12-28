import { useEffect, useRef, useState } from 'react'
import type { SectionChange } from '@/components/settings/sectionHandle'
import { useExpenseViews, type ExpenseViews } from '@/hooks/useExpenseViews'
import type { Tracker } from '@/types/tracker'
import { cn } from '@/utils/cn'

const OPTIONS: { value: ExpenseViews; title: string; hint: string }[] = [
  { value: 'BOTH', title: 'Both', hint: 'Show the Per cutoff and Monthly tabs.' },
  { value: 'CUTOFF', title: 'Per cutoff only', hint: 'Read spending one cutoff at a time.' },
  { value: 'MONTH', title: 'Monthly only', hint: 'Read spending for the whole month.' },
]

/** Choose which tabs the expense tracker shows. It is saved with the rest of the page. The choice is kept on this device. */
export function ExpenseViewSettings({ tracker, onChange }: { tracker: Tracker; onChange?: SectionChange }) {
  const { views, choose } = useExpenseViews(tracker.id)
  const [pick, setPick] = useState<ExpenseViews>(views)
  const dirty = pick !== views
  const latest = useRef(() => choose(pick))
  useEffect(() => {
    latest.current = () => choose(pick)
  })
  useEffect(
    () =>
      onChange?.({
        dirty,
        validate: async () => true,
        save: async () => {
          latest.current()
          return true
        },
      }),
    [dirty, onChange],
  )
  return (
    <div role="radiogroup" aria-label="Show spending" className="flex flex-col gap-2">
      {OPTIONS.map((o) => (
        <label
          key={o.value}
          className={cn(
            'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3',
            pick === o.value ? 'border-primary bg-primary/5' : 'border-border',
          )}
        >
          <input
            type="radio"
            name="expense-views"
            className="mt-1 size-4 accent-primary"
            checked={pick === o.value}
            onChange={() => setPick(o.value)}
          />
          <span className="flex flex-col">
            <span className="text-sm font-medium">{o.title}</span>
            <span className="text-xs text-muted-foreground">{o.hint}</span>
          </span>
        </label>
      ))}
    </div>
  )
}
