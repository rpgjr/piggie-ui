import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'

interface SettingsSectionProps {
  title: string
  description?: string
  /** A red border, for actions that are hard to undo. */
  danger?: boolean
  children: ReactNode
}

/** One group on the Settings page: a heading, a line saying what it is for, then its controls. */
export function SettingsSection({ title, description, danger, children }: SettingsSectionProps) {
  const id = `settings-${title.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <section
      aria-labelledby={id}
      className={cn('flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-5', danger ? 'border-destructive/40' : 'border-border')}
    >
      <div className="flex flex-col gap-1">
        <h2 id={id} className={cn('text-base font-semibold', danger && 'text-destructive')}>
          {title}
        </h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  )
}
