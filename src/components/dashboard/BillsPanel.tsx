import { FiAlertCircle } from 'react-icons/fi'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import type { Dashboard } from '@/types/dashboard'
import { comingUp } from '@/utils/dashboard'
import { shortDay } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

function PaidBar({ label, paid, left }: { label: string; paid: number; left: number }) {
  const total = paid + left
  const pct = total === 0 ? 0 : (paid / total) * 100
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-xs tabular-nums text-muted-foreground">{total === 0 ? 'Nothing here' : `${Math.round(pct)}% paid`}</span>
      </div>
      <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${label}: ${Math.round(pct)}% paid`}>
        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs tabular-nums text-muted-foreground">
        {formatPeso(paid)} paid · {formatPeso(left)} left
      </p>
    </div>
  )
}

/** What is paid and what is left on debts and installments, and what is due next. */
export function BillsPanel({ data }: { data: Dashboard }) {
  const due = comingUp(data).slice(0, 5)
  const d = data.debts
  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-6">
      <div className="flex min-h-0 flex-col gap-3 overflow-hidden">
        <h2 className="text-sm font-semibold">What is paid</h2>
        <PaidBar label="Debts I owe" paid={d.iOwePaid} left={d.iOweRemaining} />
        <PaidBar label="Debts owed to me" paid={d.owedToMePaid} left={d.owedToMeRemaining} />
        <PaidBar label="Installments" paid={data.installments.paid} left={data.installments.remaining} />
      </div>
      <div className="flex min-h-0 flex-col gap-2 overflow-hidden">
        <h3 className="text-xs text-muted-foreground">Coming up</h3>
        {due.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing is due soon.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {due.map((x) => (
              <li key={`${x.trackerId}-${x.name}-${x.dueDate}`}>
                <Link to={ROUTES.tracker(x.trackerId)} className="flex items-center justify-between gap-3 py-1.5 text-sm hover:underline">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{x.name}</span>
                    <span className={`flex items-center gap-1 text-xs ${x.overdue ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>
                      {x.overdue && <FiAlertCircle aria-hidden />}
                      {x.overdue ? 'Overdue · ' : ''}
                      {shortDay(x.dueDate)}
                    </span>
                  </span>
                  <span className="tabular-nums">{formatPeso(x.amount)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
