import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'

interface FormFieldProps {
  label: string
  error?: string
  hint?: string
  children: ReactElement<{ id?: string; invalid?: boolean; 'aria-describedby'?: string }>
}

/** A visible label, the control, a hint and an error tied to the control for screen readers. */
export function FormField({ label, error, hint, children }: FormFieldProps) {
  const id = useId()
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ')
  const control: ReactNode = isValidElement(children)
    ? cloneElement(children, { id, invalid: !!error, 'aria-describedby': describedBy || undefined })
    : children
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {control}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
