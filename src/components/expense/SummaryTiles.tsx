import { Card } from '@/components/common/card'
import { formatPeso } from '@/utils/money'
import { cn } from '@/utils/cn'
import type { Summary } from '@/types/transaction'

export function SummaryTiles({ summary }: { summary: Summary }) {
  const tiles = [
    { label: 'Money in', value: summary.income, tone: 'text-primary' },
    { label: 'Spent', value: summary.expense, tone: '' },
    { label: 'Balance', value: summary.balance, tone: summary.balance < 0 ? 'text-destructive' : '' },
  ]
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {tiles.map((t) => (
        <Card key={t.label} className="flex min-w-0 items-baseline justify-between gap-2 p-4 sm:flex-col sm:items-start">
          <dt className="text-sm font-medium text-muted-foreground">{t.label}</dt>
          <dd className={cn('truncate text-2xl font-bold tabular-nums', t.tone)}>{formatPeso(t.value)}</dd>
        </Card>
      ))}
    </dl>
  )
}
