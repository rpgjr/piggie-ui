import * as Popover from '@radix-ui/react-popover'
import { useState, useSyncExternalStore } from 'react'
import { DayPicker } from 'react-day-picker'
import { FiCalendar, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { cn } from '@/utils/cn'
import { fromISODate, prettyDate, toISODate, today } from '@/utils/dates'

interface DatePickerProps {
  /** 2026-12-08, or an empty string when no day is chosen. */
  value: string
  onChange: (value: string) => void
  /** The earliest and latest day that can be picked, as 2026-12-08. Days outside are greyed out and cannot be chosen. */
  min?: string
  max?: string
  id?: string
  invalid?: boolean
  disabled?: boolean
  placeholder?: string
  /** Adds a Clear button, for a date that may be left empty. */
  clearable?: boolean
  'aria-describedby'?: string
}

const nav =
  'flex size-11 items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-30'

const COARSE = '(pointer: coarse)'
const subscribeCoarse = (cb: () => void) => {
  const mq = window.matchMedia(COARSE)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

/** True on phones and tablets, where a popover calendar inside a dialog is unreliable and the device's own date picker works better. */
const useCoarsePointer = () =>
  useSyncExternalStore(
    subscribeCoarse,
    () => window.matchMedia(COARSE).matches,
    () => false,
  )

/**
 * A date field that opens a calendar. It shows the date as "Dec 9, 2026" instead of the browser's own picker, which
 * looks different in every browser. Keyboard: arrow keys move between days, Enter picks, Escape closes.
 */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  id,
  invalid,
  disabled,
  placeholder = 'Choose a date',
  clearable,
  ...props
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const coarse = useCoarsePointer()
  const selected = value ? fromISODate(value) : undefined
  const outside = (iso: string) => (min !== undefined && iso < min) || (max !== undefined && iso > max)
  const todayIso = today()

  if (coarse) {
    return (
      <div className="flex items-center gap-2">
        <input
          type="date"
          id={id}
          value={value}
          min={min}
          max={max}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={props['aria-describedby']}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'h-11 w-full min-w-0 rounded-lg border bg-card px-3 text-base text-card-foreground',
            'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50',
            invalid ? 'border-destructive' : 'border-border',
            !value && 'text-muted-foreground',
          )}
        />
        {clearable && value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            Clear
          </button>
        )}
      </div>
    )
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={props['aria-describedby']}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-lg border bg-card px-3 text-left text-base text-card-foreground',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring data-[state=open]:border-primary disabled:opacity-50',
          invalid ? 'border-destructive' : 'border-border',
          !value && 'text-muted-foreground',
        )}
      >
        <span className="truncate">{value ? prettyDate(value) : placeholder}</span>
        <FiCalendar aria-hidden size={18} className="shrink-0 text-muted-foreground" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[60] rounded-xl border border-border bg-card p-3 text-card-foreground shadow-xl"
        >
          <DayPicker
            mode="single"
            selected={selected}
            defaultMonth={selected ?? fromISODate(min && todayIso < min ? min : todayIso)}
            onSelect={(day) => {
              if (!day) return
              onChange(toISODate(day))
              setOpen(false)
            }}
            disabled={(day) => outside(toISODate(day))}
            showOutsideDays
            components={{
              Chevron: ({ orientation }) =>
                orientation === 'left' ? <FiChevronLeft aria-hidden size={20} /> : <FiChevronRight aria-hidden size={20} />,
            }}
            classNames={{
              root: 'w-fit',
              months: 'relative',
              month: 'flex flex-col gap-1',
              month_caption: 'flex h-11 items-center justify-center',
              caption_label: 'text-base font-semibold',
              nav: 'absolute inset-x-0 top-0 flex h-11 items-center justify-between',
              button_previous: nav,
              button_next: nav,
              month_grid: 'border-collapse',
              weekdays: 'flex',
              weekday: 'flex h-8 w-11 items-center justify-center text-xs font-medium text-muted-foreground',
              week: 'flex',
              day: 'size-11 p-0',
              day_button:
                'flex size-11 items-center justify-center rounded-lg text-sm tabular-nums hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring',
              selected: '[&>button]:bg-primary [&>button]:font-semibold [&>button]:text-primary-foreground [&>button:hover]:bg-primary',
              today: '[&>button]:ring-1 [&>button]:ring-inset [&>button]:ring-primary [&>button]:font-semibold',
              outside: 'opacity-40',
              disabled: 'opacity-25 [&>button]:pointer-events-none',
              hidden: 'invisible',
            }}
          />
          <div className="mt-1 flex items-center justify-between border-t border-border pt-2">
            {clearable && value ? (
              <button
                type="button"
                onClick={() => {
                  onChange('')
                  setOpen(false)
                }}
                className="min-h-11 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                Clear
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              disabled={outside(todayIso)}
              onClick={() => {
                onChange(todayIso)
                setOpen(false)
              }}
              className="min-h-11 rounded-lg px-3 text-sm font-medium text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40"
            >
              Today
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
