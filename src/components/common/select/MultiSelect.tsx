import * as Menu from '@radix-ui/react-dropdown-menu'
import { FiCheck, FiChevronDown } from 'react-icons/fi'
import { cn } from '@/utils/cn'
import type { SelectOption } from '@/components/common/select/Select'

interface MultiSelectProps {
  options: SelectOption[]
  value: string[]
  onValueChange: (value: string[]) => void
  /** Shown when nothing is picked. */
  placeholder: string
  /** Names the field for screen readers, since the trigger shows a summary and not a label. */
  'aria-label': string
  id?: string
  className?: string
}

/**
 * A dropdown where several options can be ticked. The list stays open while you tick, scrolls when it is long, and has
 * Select all and Clear so a long list is not a chore.
 */
export function MultiSelect({ options, value, onValueChange, placeholder, className, id, ...props }: MultiSelectProps) {
  const picked = new Set(value)
  const summary =
    picked.size === 0
      ? placeholder
      : picked.size <= 2
        ? options.filter((o) => picked.has(o.value)).map((o) => o.label).join(', ')
        : `${picked.size} selected`

  function toggle(v: string, on: boolean) {
    const next = new Set(picked)
    if (on) next.add(v)
    else next.delete(v)
    onValueChange(options.map((o) => o.value).filter((x) => next.has(x)))
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        id={id}
        aria-label={props['aria-label']}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 text-left text-base text-card-foreground',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring data-[state=open]:border-primary',
          picked.size === 0 && 'text-muted-foreground',
          className,
        )}
      >
        <span className="truncate">{summary}</span>
        <FiChevronDown aria-hidden size={18} className="shrink-0 text-muted-foreground" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[60] flex max-h-[min(22rem,var(--radix-dropdown-menu-content-available-height))] w-[var(--radix-dropdown-menu-trigger-width)] min-w-56 flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-2 py-1">
            <button
              type="button"
              onClick={() => onValueChange(options.map((o) => o.value))}
              className="min-h-11 rounded-lg px-2 text-sm font-medium text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={() => onValueChange([])}
              className="min-h-11 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              Clear
            </button>
          </div>
          <div className="overflow-y-auto p-1.5">
            {options.map((o) => (
              <Menu.CheckboxItem
                key={o.value}
                checked={picked.has(o.value)}
                onCheckedChange={(on) => toggle(o.value, on)}
                onSelect={(e) => e.preventDefault()}
                className="flex min-h-11 cursor-pointer select-none items-center justify-between gap-3 rounded-lg px-3 text-base outline-none data-[highlighted]:bg-muted"
              >
                {o.label}
                <Menu.ItemIndicator className="text-primary">
                  <FiCheck aria-hidden size={18} />
                </Menu.ItemIndicator>
              </Menu.CheckboxItem>
            ))}
          </div>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
