import { FiFlag } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { Card } from '@/components/common/card'
import { dayLabel } from '@/utils/dates'
import { formatPeso } from '@/utils/money'
import { cn } from '@/utils/cn'
import type { Transaction } from '@/types/transaction'

interface TransactionListProps {
  items: Transaction[]
  showWho: boolean
  onOpen?: (transaction: Transaction) => void
}

function Row({ t, showWho, onOpen }: { t: Transaction; showWho: boolean; onOpen?: (t: Transaction) => void }) {
  const income = t.type === 'INCOME'
  const title = t.description ?? t.categoryName ?? (income ? 'Income' : 'Expense')
  const body = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate font-medium">{title}</span>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          {t.categoryName && t.categoryName !== title && <span>{t.categoryName}</span>}
          {t.spendType && <Badge>{t.spendType === 'NEED' ? 'Need' : 'Want'}</Badge>}
          {t.badChoice && (
            <Badge tone="warning" className="inline-flex items-center gap-1">
              <FiFlag aria-hidden size={12} /> Bad choice
            </Badge>
          )}
        </div>
        {showWho && <span className="text-sm text-muted-foreground">Added by: {t.createdByName}</span>}
      </div>
      <span className={cn('shrink-0 font-bold tabular-nums', income && 'text-primary')}>
        {income ? '+' : '-'}
        {formatPeso(t.amount)}
      </span>
    </>
  )
  const base = 'flex w-full items-center gap-3 px-4 py-3 text-left'
  return onOpen ? (
    <button
      type="button"
      onClick={() => onOpen(t)}
      aria-label={`Edit ${title}, ${formatPeso(t.amount)}`}
      className={cn(base, 'min-h-14 hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring')}
    >
      {body}
    </button>
  ) : (
    <div className={base}>{body}</div>
  )
}

/** The log, newest day first, with what was spent that day beside the date. */
export function TransactionList({ items, showWho, onOpen }: TransactionListProps) {
  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
        Nothing logged in this period yet.
      </p>
    )
  }
  const days = [...new Set(items.map((t) => t.txnDate))]
  return (
    <div className="flex flex-col gap-5">
      {days.map((day) => {
        const rows = items.filter((t) => t.txnDate === day)
        const spent = rows.filter((t) => t.type === 'EXPENSE').reduce((sum, t) => sum + t.amount, 0)
        return (
          <section key={day} aria-labelledby={`day-${day}`} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2 px-1">
              <h3 id={`day-${day}`} className="text-sm font-semibold">
                {dayLabel(day)}
              </h3>
              {spent > 0 && <span className="text-sm tabular-nums text-muted-foreground">{formatPeso(spent)} spent</span>}
            </div>
            <Card>
              <ul className="divide-y divide-border">
                {rows.map((t) => (
                  <li key={t.id}>
                    <Row t={t} showWho={showWho} onOpen={onOpen} />
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        )
      })}
    </div>
  )
}
