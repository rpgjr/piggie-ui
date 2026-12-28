import { Card } from '@/components/common/card'
import { ProgressBar } from '@/components/common/feedback'
import type { PaidWith } from '@/types/transaction'
import { cn } from '@/utils/cn'
import { formatPeso } from '@/utils/money'

/** A credit card: what was charged to it, against the share of its limit the person wants to stay under. */
function CreditRow({ card }: { card: PaidWith }) {
  const limit = card.creditLimit ?? 0
  const percent = card.targetPercent ?? 30
  const allowed = (limit * percent) / 100
  const left = allowed - card.total
  const over = left < 0
  return (
    <li className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-medium">{card.name}</span>
        <span className="text-base font-bold tabular-nums">{formatPeso(card.total)}</span>
      </div>
      <ProgressBar
        value={allowed > 0 ? (card.total / allowed) * 100 : 0}
        tone={over ? 'destructive' : 'primary'}
        label={`${card.name} usage of the ${percent}% target`}
        className="h-1.5"
      />
      <p className={cn('text-xs tabular-nums', over ? 'font-medium text-destructive' : 'text-muted-foreground')}>
        {over ? `${formatPeso(-left)} over the ${percent}% mark` : `${formatPeso(left)} left of the ${percent}% mark`}
        <span className="text-muted-foreground"> · limit {formatPeso(limit)}</span>
      </p>
    </li>
  )
}

/** What was spent with cash and each account, and how far each credit card is toward the usage the person wants to stay under. */
export function PaymentMethods({ paidWith }: { paidWith: PaidWith[] }) {
  const credit = paidWith.filter((p) => p.type === 'CREDIT_CARD')
  const others = paidWith.filter((p) => p.type !== 'CREDIT_CARD' && (p.accountId === null || p.total > 0))
  if (credit.length === 0 && others.every((p) => p.total === 0)) return null
  return (
    <section aria-labelledby="paid-with-heading" className="flex flex-col gap-3">
      <h2 id="paid-with-heading" className="text-sm font-semibold">
        Spent by how it was paid
      </h2>
      <div className={cn('grid grid-cols-1 gap-3', credit.length > 0 && others.length > 0 && 'md:grid-cols-2')}>
        {others.length > 0 && (
          <Card className="p-4">
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Cash and accounts</h3>
            <ul className="divide-y divide-border">
              {others.map((p) => (
                <li key={p.accountId ?? 'cash'} className="flex min-h-11 items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-sm">{p.name}</span>
                  <span className="text-base font-semibold tabular-nums">{formatPeso(p.total)}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {credit.length > 0 && (
          <Card className="p-4">
            <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Credit cards</h3>
            <ul className="divide-y divide-border">
              {credit.map((c) => (
                <CreditRow key={c.accountId} card={c} />
              ))}
            </ul>
          </Card>
        )}
      </div>
    </section>
  )
}
