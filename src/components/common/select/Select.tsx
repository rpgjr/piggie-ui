import type { Ref, SelectHTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement>; invalid?: boolean }

/** A native select: best keyboard and screen reader support, and the phone's own picker. */
export function Select({ className, invalid, ref, ...props }: SelectProps) {
  return (
    <select
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        'h-11 w-full rounded-lg border bg-card px-3 text-base text-card-foreground',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50',
        invalid ? 'border-destructive' : 'border-border',
        className,
      )}
      {...props}
    />
  )
}
