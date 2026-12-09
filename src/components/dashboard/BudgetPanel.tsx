import { FiAlertTriangle } from 'react-icons/fi'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import type { BudgetCard, Dashboard } from '@/types/dashboard'
import { cutoffQuery } from '@/utils/cutoffParams'
import { fromISODate, today } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

const DAY = 86_400_000

/** Where in the cutoff we are, 0 to 1: the line a budget is held up against. */
function elapsed(card: BudgetCard) {
  const from = fromISODate(card.from).getTime()
  const to = fromISODate(card.to).getTime()
  const now = fromISODate(today()).getTime()
  return Math.min(1, Math.max(0, (now - from + DAY) / (to - from + DAY)))
}

function BudgetRow({ card }: { card: BudgetCard }) {
  const used = card.planned > 0 ? Math.min(1, card.spent / card.planned) : 0
  const pace = elapsed(card)
  const over = card.left < 0
  const ahead = used > pace + 0.05
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Link to={`${ROUTES.tracker(card.expenseTrackerId)}`} className="truncate font-semibold hover:underline">
          {card.name}
        </Link>
        <span className={`text-lg font-bold tabular-nums ${over ? 'text-destructive' : 'text-primary'}`}>{formatPeso(card.left)} left</span>
      </div>
      <div className="relative h-3 rounded-full bg-muted" role="img" aria-label={`${Math.round(used * 100)}% of the budget used, ${Math.round(pace * 100)}% of the cutoff has passed`}>
        <div className={`h-full rounded-full ${over || ahead ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${used * 100}%` }} />
        <div className="absolute -top-1 h-5 w-0.5 rounded bg-foreground" style={{ left: `${pace * 100}%` }} title="Where you would be if you spent evenly" />
      </div>
      <p className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
        <span className="tabular-nums">
          {formatPeso(card.spent)} of {formatPeso(card.planned)} spent
        </span>
        <span>
          {over ? 'Over budget' : ahead ? 'Ahead of an even pace' : 'On pace'} · {card.daysLeft} day{card.daysLeft === 1 ? '' : 's'} left
        </span>
      </p>
    </li>
  )
}

/** Each budget for this cutoff against an even pace, and the items that went over. */
export function BudgetPanel({ data }: { data: Dashboard }) {
  const over = data.budgets.flatMap((b) => b.overItems.map((i) => ({ ...i, budget: b.name })))
  const first = data.budgets[0]
  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-6">
      <div className="flex min-h-0 flex-col gap-3">
        <h2 className="text-sm font-semibold">This cutoff, against an even pace</h2>
        {data.budgets.length === 0 ? (
          <p className="text-sm text-muted-foreground">No budget is saved for this cutoff yet.</p>
        ) : (
          <ul className="flex min-h-0 flex-col gap-4 overflow-hidden">
            {data.budgets.slice(0, 4).map((b) => (
              <BudgetRow key={b.expenseTrackerId} card={b} />
            ))}
          </ul>
        )}
        {data.pendingBudgets.map((p) => (
          <p key={p.trackerId} className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{p.name}</span> has no saved budget for this cutoff.{' '}
            <Link to={ROUTES.tracker(p.trackerId)} className="font-semibold text-primary underline">
              Set it up
            </Link>
          </p>
        ))}
      </div>
      <div className="flex min-h-0 flex-col gap-2 overflow-hidden">
        <h3 className="text-xs text-muted-foreground">Over their limit</h3>
        {over.length === 0 ? (
          <p className="text-sm text-muted-foreground">No item is over its limit.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {over.slice(0, 4).map((i) => (
              <li key={`${i.budget}-${i.name}`} className="flex items-start gap-2 text-sm">
                <FiAlertTriangle aria-hidden className="mt-0.5 shrink-0 text-amber-500" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{i.name}</span>
                  <span className="block truncate text-xs tabular-nums text-muted-foreground">
                    {formatPeso(i.spent)} of {formatPeso(i.limit)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {first && (
          <Link to={`${ROUTES.tracker(first.expenseTrackerId)}${cutoffQuery({ year: fromISODate(first.from).getFullYear(), month0: fromISODate(first.from).getMonth(), slot: fromISODate(first.from).getDate() === 1 ? 1 : 2 })}`} className="mt-auto text-sm font-semibold text-primary underline">
            Log spending
          </Link>
        )}
      </div>
    </div>
  )
}
