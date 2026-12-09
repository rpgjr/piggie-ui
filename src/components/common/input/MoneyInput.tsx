import { useState, type InputHTMLAttributes, type Ref } from 'react'
import { cn } from '@/utils/cn'

type MoneyInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string
  onChange: (value: string) => void
  invalid?: boolean
  ref?: Ref<HTMLInputElement>
}

const shown = (text: string) => {
  const n = Number(text.replace(/,/g, ''))
  return text.trim() === '' || Number.isNaN(n) ? text : n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/**
 * An amount field: a peso sign on the left, digits right-aligned so columns line up, and thousands separators once you
 * leave the field. While you type it shows exactly what you typed.
 */
export function MoneyInput({ value, onChange, invalid, className, ref, onFocus, onBlur, ...props }: MoneyInputProps) {
  const [focused, setFocused] = useState(false)
  return (
    <div className={cn('relative', className)}>
      <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        ₱
      </span>
      <input
        ref={ref}
        inputMode="decimal"
        autoComplete="off"
        aria-invalid={invalid || undefined}
        value={focused ? value : shown(value)}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => {
          setFocused(true)
          e.currentTarget.select()
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          onBlur?.(e)
        }}
        className={cn(
          'h-11 w-full rounded-lg border bg-card pl-7 pr-3 text-right text-base tabular-nums text-card-foreground placeholder:text-muted-foreground',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50',
          invalid ? 'border-destructive' : 'border-border',
        )}
        {...props}
      />
    </div>
  )
}
