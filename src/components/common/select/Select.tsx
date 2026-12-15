import * as RadixSelect from '@radix-ui/react-select'
import { FiCheck, FiChevronDown } from 'react-icons/fi'
import { cn } from '@/utils/cn'

export interface SelectOption<T extends string = string> {
  value: T
  label: string
  /** A second line under the label. */
  hint?: string
  /** Classes for the hint line, such as a text colour. */
  hintClassName?: string
}

export interface SelectProps<T extends string = string> {
  value: T
  onValueChange: (value: T) => void
  options: SelectOption<T>[]
  id?: string
  invalid?: boolean
  disabled?: boolean
  className?: string
  /** Shown while nothing is chosen. Give the value as an empty string to start with none. */
  placeholder?: string
  'aria-label'?: string
  'aria-describedby'?: string
}

/**
 * A styled dropdown on Radix Select: the list is ours instead of the operating system's, keyboard and
 * screen reader support stay, and the chevron sits inside the field with room around it.
 */
export function Select<T extends string = string>({
  value,
  onValueChange,
  options,
  invalid,
  className,
  placeholder,
  ...props
}: SelectProps<T>) {
  return (
    <RadixSelect.Root value={value === '' ? undefined : value} onValueChange={(v) => onValueChange(v as T)} disabled={props.disabled}>
      <RadixSelect.Trigger
        id={props.id}
        aria-label={props['aria-label']}
        aria-describedby={props['aria-describedby']}
        aria-invalid={invalid || undefined}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-lg border bg-card py-2 pl-3 pr-3 text-left text-base text-card-foreground',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
          'data-[state=open]:border-primary disabled:cursor-not-allowed disabled:opacity-50',
          invalid ? 'border-destructive' : 'border-border',
          className,
        )}
      >
        <span className={cn('truncate', value === '' && 'text-muted-foreground')}>
          <RadixSelect.Value placeholder={placeholder} />
        </span>
        <RadixSelect.Icon asChild>
          <FiChevronDown aria-hidden size={18} className="shrink-0 text-muted-foreground" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="z-[60] max-h-[min(20rem,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] min-w-40 overflow-hidden rounded-xl border border-border bg-card p-1.5 text-card-foreground shadow-xl"
        >
          <RadixSelect.Viewport>
            {options.map((option) => (
              <RadixSelect.Item
                key={option.value}
                value={option.value}
                className="relative flex min-h-11 cursor-pointer select-none items-center rounded-lg py-2 pl-3 pr-10 text-base outline-none data-[highlighted]:bg-muted data-[state=checked]:font-semibold"
              >
                <span className="flex min-w-0 flex-col">
                  <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                  {option.hint && <span className={cn('text-sm font-normal text-muted-foreground', option.hintClassName)}>{option.hint}</span>}
                </span>
                <RadixSelect.ItemIndicator className="absolute right-3 flex items-center text-primary">
                  <FiCheck aria-hidden size={18} />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  )
}
