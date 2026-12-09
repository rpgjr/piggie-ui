import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Spinner } from '@/components/common/feedback'
import { BillsPanel } from '@/components/dashboard/BillsPanel'
import { BudgetPanel } from '@/components/dashboard/BudgetPanel'
import { SavingsPanel } from '@/components/dashboard/SavingsPanel'
import { SpendingPanel } from '@/components/dashboard/SpendingPanel'
import { ROUTES } from '@/constants/routes'
import { useDashboard } from '@/hooks/useDashboard'
import { ApiError } from '@/services/api'
import { cn } from '@/utils/cn'
import { comingUp } from '@/utils/dashboard'
import { shortDay } from '@/utils/dates'
import { formatPeso } from '@/utils/money'
import { savingsPlan } from '@/utils/savings'

type View = 'spending' | 'budget' | 'savings' | 'bills'

interface Kpi {
  id: View
  label: string
  value: string
  note: string
  tone?: string
}

/** The big picture on one screen: four numbers, and a chart for the one you pick. It never scrolls. */
export function DashboardPage() {
  const dashboard = useDashboard()
  const [view, setView] = useState<View>('spending')
  const d = dashboard.data
  const plan = useMemo(() => (d ? savingsPlan(d.savings.months) : null), [d])

  if (dashboard.isPending) return <Spinner label="Loading dashboard" />
  if (dashboard.isError || !d || !plan) {
    return <Alert tone="error">{dashboard.error instanceof ApiError ? dashboard.error.message : 'Could not reach the server.'}</Alert>
  }
  const empty =
    d.budgets.length === 0 &&
    d.pendingBudgets.length === 0 &&
    d.debts.cards.length === 0 &&
    d.installments.plans.length === 0 &&
    d.subscriptions.activeCount === 0
  if (empty) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
        Nothing to show yet. Create a tracker on the <Link to={ROUTES.personal} className="font-semibold text-primary underline">Personal</Link> page, and your budget, spending and debts will appear here.
      </p>
    )
  }

  const left = d.budgets.reduce((t, b) => t + b.left, 0)
  const planned = d.budgets.reduce((t, b) => t + b.planned, 0)
  const days = d.budgets.length > 0 ? Math.min(...d.budgets.map((b) => b.daysLeft)) : 0
  const next = comingUp(d)[0]
  const overdue = d.debts.overdueCount + d.installments.overdueCount
  const kpis: Kpi[] = [
    {
      id: 'spending',
      label: 'Spent this month',
      value: formatPeso(d.spending.spent),
      note: `${formatPeso(d.spending.perDay)} a day`,
    },
    {
      id: 'budget',
      label: 'Budget left',
      value: d.budgets.length === 0 ? 'No budget' : formatPeso(left),
      note: d.budgets.length === 0 ? 'None saved this cutoff' : `${days} day${days === 1 ? '' : 's'} left of ${formatPeso(planned)}`,
      tone: left < 0 ? 'text-destructive' : 'text-primary',
    },
    {
      id: 'savings',
      label: 'Set aside so far',
      value: formatPeso(plan.savedSoFar),
      note: plan.perMonth > 0 ? `${formatPeso(plan.in12)} in 12 months` : 'No savings planned',
    },
    {
      id: 'bills',
      label: overdue > 0 ? `${overdue} overdue` : 'Next due',
      value: next ? formatPeso(next.amount) : 'All clear',
      note: next ? `${next.name} · ${shortDay(next.dueDate)}` : 'Nothing due soon',
      tone: overdue > 0 ? 'text-destructive' : undefined,
    },
  ]

  return (
    <div className="flex h-[calc(100dvh-6.5rem)] min-h-0 flex-col gap-3 overflow-hidden">
      <div role="tablist" aria-label="Dashboard view" className="grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
        {kpis.map((k) => (
          <button
            key={k.id}
            type="button"
            role="tab"
            id={`tab-${k.id}`}
            aria-selected={view === k.id}
            aria-controls="dashboard-panel"
            onClick={() => setView(k.id)}
            className={cn(
              'flex min-h-11 min-w-0 flex-col items-start rounded-xl border bg-card px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              view === k.id ? 'border-primary ring-1 ring-primary' : 'border-border hover:bg-muted',
            )}
          >
            <span className="w-full truncate text-xs text-muted-foreground">{k.label}</span>
            <span className={cn('w-full truncate text-lg font-bold tabular-nums lg:text-xl', k.tone)}>{k.value}</span>
            <span className="w-full truncate text-xs text-muted-foreground">{k.note}</span>
          </button>
        ))}
      </div>
      <section id="dashboard-panel" role="tabpanel" aria-labelledby={`tab-${view}`} className="min-h-0 flex-1 overflow-hidden rounded-xl border border-border bg-card p-4 text-card-foreground">
        {view === 'spending' && <SpendingPanel data={d} />}
        {view === 'budget' && <BudgetPanel data={d} />}
        {view === 'savings' && <SavingsPanel data={d} />}
        {view === 'bills' && <BillsPanel data={d} />}
      </section>
    </div>
  )
}
