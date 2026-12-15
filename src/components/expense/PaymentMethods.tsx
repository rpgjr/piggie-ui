import { Card } from '@/components/common/card'
import { ProgressBar } from '@/components/common/feedback'
import type { PaidWith } from '@/types/transaction'
import { cn } from '@/utils/cn'
import { formatPeso } from '@/utils/money'

/** A credit card: what was charged to it, and how much is left before the share of its limit the person wants to stay under. */
function CreditTile({ card }: { card: PaidWith }) {
  const limit = card.creditLimit ?? 0
  const percent = card.targetPercent ?? 30
  const allowed = (limit * percent) / 100
  const left = allowed - card.total
  const over = left < 0
  return (
    <Card className="flex flex-col gap-2 p-4 sm:col-span-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="min-w-0 truncate text-sm font-medium text-muted-foreground">{card.name} (credit card)</h3>
        <span className="text-sm tabular-nums text-muted-foreground">{formatPeso(limit)} limit</span>
      </div>
      <p className="text-2xl font-bold tabular-nums">{formatPeso(card.total)}</p>
      <ProgressBar
        value={allowed > 0 ? (card.total / allowed) * 100 : 0}
        tone={over ? 'destructive' : 'primary'}
        label={`${card.name} usage of the ${percent}% target`}
      />
      <p className={cn('text-sm tabular-nums', over ? 'font-medium text-destructive' : 'text-muted-foreground')}>
        {over
          ? `${formatPeso(-left)} over the ${percent}% mark (${formatPeso(allowed)})`
          : `${formatPeso(left)} left before ${percent}% of the limit (${formatPeso(allowed)})`}
      </p>
    </Card>
  )
}

/** What was spent with cash, with each card, and how far each credit card is toward the usage the person wants to stay under. */
export function PaymentMethods({ paidWith }: { paidWith: PaidWith[] }) {
  const credit = paidWith.filter((p) => p.type === 'CREDIT_CARD')
  const others = paidWith.filter((p) => p.type !== 'CREDIT_CARD' && (p.accountId === null || p.total > 0))
  if (credit.length === 0 && others.every((p) => p.total === 0)) return null
  return (
    <section aria-labelledby="paid-with-heading" className="flex flex-col gap-3">
      <h2 id="paid-with-heading" className="text-sm font-semibold">
        Spent by how it was paid
      </h2>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {others.map((p) => (
          <Card key={p.accountId ?? 'cash'} className="flex items-baseline justify-between gap-2 p-4 sm:flex-col sm:items-start">
            <dt className="min-w-0 truncate text-sm font-medium text-muted-foreground">{p.name}</dt>
            <dd className="text-2xl font-bold tabular-nums">{formatPeso(p.total)}</dd>
          </Card>
        ))}
        {credit.map((c) => (
          <CreditTile key={c.accountId} card={c} />
        ))}
      </dl>
    </section>
  )
}
