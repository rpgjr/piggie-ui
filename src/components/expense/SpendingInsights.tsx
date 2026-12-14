import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/card'
import { cn } from '@/utils/cn'
import { shortDay } from '@/utils/dates'
import { formatPeso } from '@/utils/money'
import type { Summary } from '@/types/transaction'

/** Where the money went: by category, plus the needs and wants split and the bad choices. */
export function SpendingInsights({ summary }: { summary: Summary }) {
  if (summary.expense === 0 && summary.byCategory.every((c) => c.limit === null)) return null
  const biggest = Math.max(...summary.byCategory.map((c) => Math.max(c.total, c.limit ?? 0)), 1)
  const tagged = summary.needTotal + summary.wantTotal
  const needShare = tagged === 0 ? 0 : (summary.needTotal / tagged) * 100
  // Below a wide screen the two cards sit side by side and scroll sideways, each snapping into place.
  return (
    <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0">
      <Card className="w-[88%] shrink-0 snap-start sm:w-[70%] lg:w-auto lg:min-w-0">
        <CardHeader>
          <CardTitle>Spent against the budget</CardTitle>
          {summary.progressFrom && (
            <CardDescription>Counted from {shortDay(summary.progressFrom)}, because this budget covers the whole month.</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-3">
            {summary.byCategory.map((c) => {
              const over = c.limit !== null && c.total > c.limit
              return (
                <li key={c.categoryId ?? 'none'} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{c.name}</span>
                    <span className={cn('tabular-nums', over ? 'font-semibold text-destructive' : 'text-muted-foreground')}>
                      {formatPeso(c.total)}
                      {c.limit !== null && ` of ${formatPeso(c.limit)}`}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div
                      className={cn('h-full', over ? 'bg-destructive' : 'bg-primary')}
                      style={{ width: `${Math.min(100, ((c.limit ?? biggest) === 0 ? 0 : c.total / (c.limit ?? biggest)) * 100)}%` }}
                    />
                  </div>
                  {over && <span className="text-xs text-destructive">Over by {formatPeso(c.total - (c.limit ?? 0))}</span>}
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
      <Card className="w-[88%] shrink-0 snap-start sm:w-[70%] lg:w-auto lg:min-w-0">
        <CardHeader>
          <CardTitle>Needs and wants</CardTitle>
          <CardDescription>Tag an expense as a need or a want when you add it.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {tagged === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing is tagged in this period yet.</p>
          ) : (
            <>
              <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="bg-primary" style={{ width: `${needShare}%` }} />
                <div className="bg-amber-500" style={{ width: `${100 - needShare}%` }} />
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <span aria-hidden className="size-2.5 rounded-full bg-primary" />
                    Needs
                  </dt>
                  <dd className="text-lg font-bold tabular-nums">{formatPeso(summary.needTotal)}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <span aria-hidden className="size-2.5 rounded-full bg-amber-500" />
                    Wants
                  </dt>
                  <dd className="text-lg font-bold tabular-nums">{formatPeso(summary.wantTotal)}</dd>
                </div>
              </dl>
            </>
          )}
          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-3 text-sm">
            <span className="text-muted-foreground">Bad choices</span>
            <span className="font-bold tabular-nums">{formatPeso(summary.badChoiceTotal)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
