import { FiCornerDownRight, FiFlag } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { Card } from '@/components/common/card'
import { dayLabel } from '@/utils/dates'
import { payerOf, statusOf, typeOf } from '@/utils/entryDisplay'
import { formatPeso } from '@/utils/money'
import { cn } from '@/utils/cn'
import type { Transaction } from '@/types/transaction'

export type DateOrder = 'DESC' | 'ASC'

/** What earlier cutoffs left, shown as the first thing of the day the range starts on. It is not an entry and cannot be edited. */
export interface Carryover {
  amount: number
  day: string
}

interface TransactionListProps {
  items: Transaction[]
  showWho: boolean
  order: DateOrder
  carryover?: Carryover
  onOpen?: (transaction: Transaction) => void
}

function CarryoverRow({ amount }: { amount: number }) {
  return (
    <div className="flex w-full items-center gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate font-medium">Carried over</span>
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <FiCornerDownRight aria-hidden size={14} /> What earlier cutoffs left
        </span>
      </div>
      <span className={cn('shrink-0 font-bold tabular-nums', amount >= 0 ? 'text-primary' : 'text-destructive')}>
        {amount >= 0 ? '+' : '-'}
        {formatPeso(Math.abs(amount))}
      </span>
    </div>
  )
}

/** The columns a shared tracker adds to each entry: type, who paid and where it stands with the pool. */
const COLUMNS = 'md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_6rem_minmax(0,1.2fr)_minmax(0,1.4fr)_8.5rem] md:items-center md:gap-6'

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}

function Row({ t, showWho, onOpen }: { t: Transaction; showWho: boolean; onOpen?: (t: Transaction) => void }) {
  const income = t.type === 'INCOME'
  const title = t.description ?? t.categoryName ?? (income ? 'Income' : 'Expense')
  const type = typeOf(t)
  const status = statusOf(t)
  const owes = showWho && t.type === 'EXPENSE' && t.paidBy !== null && t.reimbursementStatus !== 'REIMBURSED'
  const amount = (
    <span className={cn('shrink-0 font-bold tabular-nums md:text-right md:leading-6', income && 'text-primary')}>
      {income ? '+' : '-'}
      {formatPeso(t.amount)}
    </span>
  )
  const hasCategory = Boolean(t.categoryName && t.categoryName !== title)
  const body = (
    <>
      <div className={cn('flex min-w-0 flex-1 flex-col gap-1', showWho && 'md:flex-none md:gap-0.5')}>
        <span className="truncate font-medium md:leading-6">{title}</span>
        {/* A phone shows only the description and amount in a shared log; the rest opens with the entry. A wide screen has a column for each. */}
        <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground', showWho && 'hidden')}>
          {hasCategory && <span>{t.categoryName}</span>}
          <Badge tone={type.tone}>{type.label}</Badge>
          {t.badChoice && (
            <Badge tone="warning" className="inline-flex items-center gap-1">
              <FiFlag aria-hidden size={12} /> Bad choice
            </Badge>
          )}
        </div>
        {showWho && <span className="hidden text-sm text-muted-foreground md:block">Added by: {t.createdByName}</span>}
      </div>
      {showWho && (
        <>
          <span className="hidden min-w-0 flex-col items-start gap-1 text-sm md:flex">
            <span className="flex h-6 items-center truncate text-muted-foreground">{hasCategory ? t.categoryName : '-'}</span>
            {t.badChoice && (
              <Badge tone="warning" className="inline-flex items-center gap-1">
                <FiFlag aria-hidden size={12} /> Bad choice
              </Badge>
            )}
          </span>
          <span className="hidden h-6 items-center md:flex">
            <Badge tone={type.tone}>{type.label}</Badge>
          </span>
          <span className="hidden h-6 min-w-0 items-center gap-2 md:flex">
            <Avatar name={payerOf(t)} />
            <span className="truncate text-sm">{payerOf(t)}</span>
          </span>
          {/* The pill, with what it means underneath. */}
          <span className="hidden min-w-0 flex-col items-start gap-0.5 md:flex">
            <span className="flex h-6 items-center">
              <Badge tone={status.tone}>{status.label}</Badge>
            </span>
            {status.sub && <span className="text-sm text-muted-foreground">{status.sub}</span>}
          </span>
        </>
      )}
      {amount}
    </>
  )
  const base = cn('flex w-full items-center gap-3 px-4 py-3 text-left', showWho ? `${COLUMNS} md:px-6 md:py-3` : '', owes && 'bg-amber-500/10')
  return onOpen ? (
    <button
      type="button"
      onClick={() => onOpen(t)}
      aria-label={`View ${title}, ${formatPeso(t.amount)}`}
      className={cn(base, 'min-h-14 hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring')}
    >
      {body}
    </button>
  ) : (
    <div className={base}>{body}</div>
  )
}

/** Column names for a wide screen. A phone shows the same facts inside each row. */
function ColumnHeads() {
  return (
    <div
      className={cn(
        'hidden rounded-lg bg-muted/50 py-2 pl-[calc(1.5rem+1px)] pr-[calc(1.5rem+1px)] text-xs font-semibold uppercase tracking-wide text-muted-foreground',
        COLUMNS,
      )}
      aria-hidden
    >
      <span>Description</span>
      <span>Category</span>
      <span>Type</span>
      <span>Paid by</span>
      <span>Status</span>
      <span className="text-right">Amount</span>
    </div>
  )
}

/** The log by day, with what was spent that day beside the date. Entries keep their order within a day. Carried-over money is the first thing of the cutoff, so it is last in newest first. */
export function TransactionList({ items, showWho, order, carryover, onOpen }: TransactionListProps) {
  const carry = carryover && carryover.amount !== 0 ? carryover : undefined
  // A payout stays in the books but not in the log: the log shows what was bought, marked Reimbursed.
  const visible = items.filter((t) => t.type !== 'REIMBURSEMENT')
  if (visible.length === 0 && !carry) {
    return <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">Nothing logged in this period yet.</p>
  }
  const newestFirst = order === 'DESC'
  const days = [...new Set([...visible.map((t) => t.txnDate), ...(carry ? [carry.day] : [])])].sort()
  if (newestFirst) days.reverse()
  return (
    <div className="flex flex-col gap-5">
      {showWho && <ColumnHeads />}
      {days.map((day) => {
        const rows = visible.filter((t) => t.txnDate === day)
        const spent = rows.filter((t) => t.type === 'EXPENSE').reduce((sum, t) => sum + t.amount, 0)
        const carried = carry?.day === day ? carry : undefined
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
                {carried && !newestFirst && (
                  <li>
                    <CarryoverRow amount={carried.amount} />
                  </li>
                )}
                {rows.map((t) => (
                  <li key={t.id}>
                    <Row t={t} showWho={showWho} onOpen={onOpen} />
                  </li>
                ))}
                {carried && newestFirst && (
                  <li>
                    <CarryoverRow amount={carried.amount} />
                  </li>
                )}
              </ul>
            </Card>
          </section>
        )
      })}
    </div>
  )
}
