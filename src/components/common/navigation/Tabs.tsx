import { cn } from '@/utils/cn'

interface TabsProps<T extends string> {
  label: string
  value: T
  onChange: (value: T) => void
  tabs: { value: T; label: string; count?: number }[]
}

/** Underlined tabs that switch what a tracker lists, such as Unsettled and Settled. */
export function Tabs<T extends string>({ label, value, onChange, tabs }: TabsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex gap-6 border-b border-border">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          aria-pressed={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            '-mb-px min-h-11 border-b-2 px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring',
            value === t.value ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {t.label} {t.count !== undefined && <span className="font-normal">({t.count})</span>}
        </button>
      ))}
    </div>
  )
}
