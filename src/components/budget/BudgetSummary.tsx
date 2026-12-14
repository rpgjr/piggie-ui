import { Badge } from '@/components/common/badge'
import { cn } from '@/utils/cn'
import { formatPeso } from '@/utils/money'
import type { BudgetTotals } from '@/types/budget'

export type SaveState = 'unsaved-changes' | 'saved' | 'not-saved'

const STATE: Record<SaveState, { label: string; tone: 'primary' | 'warning' | 'neutral' }> = {
  saved: { label: 'Saved', tone: 'primary' },
  'unsaved-changes': { label: 'Unsaved changes', tone: 'warning' },
  'not-saved': { label: 'Not saved yet', tone: 'neutral' },
}

/** The sheet's summary for one cutoff: each section's total, then the excess that is left over. */
export function BudgetSummary({
  totals,
  state,
  monthly = false,
  cards = [],
  children,
}: {
  totals: BudgetTotals
  state: SaveState
  monthly?: boolean
  /** Cards the person chose to show in the budget. */
  cards?: { id: number; name: string; balance: number }[]
  children?: React.ReactNode
}) {
  const cardTotal = cards.reduce((t, c) => t + c.balance, 0)
  const rows = [
    { label: 'Income', value: totals.income },
    { label: 'Savings', value: totals.savings },
    { label: 'Expenses', value: totals.expenses },
    { label: 'Allowance', value: totals.allowance },
    ...(totals.custom > 0 ? [{ label: 'Other', value: totals.custom }] : []),
  ]
  const over = totals.excess < 0
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{monthly ? 'This month' : 'This cutoff'}</h2>
        <Badge tone={STATE[state].tone}>{STATE[state].label}</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 text-sm lg:grid-cols-1">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-2 py-1.5">
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd className="tabular-nums">{formatPeso(r.value)}</dd>
          </div>
        ))}
        <div className="col-span-2 mt-1 flex items-baseline justify-between gap-3 border-t border-border pt-3 lg:col-span-1">
          <dt className="font-semibold">Excess</dt>
          <dd className={cn('text-xl font-bold tabular-nums', over ? 'text-destructive' : 'text-primary')}>{formatPeso(totals.excess)}</dd>
        </div>
      </dl>
      {cards.length > 0 && (
        <dl className="flex flex-col gap-1 border-t border-border pt-3 text-sm">
          {cards.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-2">
              <dt className="truncate text-muted-foreground">{c.name}</dt>
              <dd className="tabular-nums">{formatPeso(c.balance)}</dd>
            </div>
          ))}
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <dt className="font-semibold">Excess + cards</dt>
            <dd className="font-bold tabular-nums">{formatPeso(totals.excess + cardTotal)}</dd>
          </div>
        </dl>
      )}
      <p className={cn('text-xs', over ? 'font-medium text-destructive' : 'text-muted-foreground')} role={over ? 'status' : undefined}>
        {over ? 'You planned to spend more than comes in.' : 'Income minus savings, expenses and allowance.'}
      </p>
      {children}
    </div>
  )
}
