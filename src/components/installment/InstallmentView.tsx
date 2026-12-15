import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { Badge } from '@/components/common/badge'
import { AddFab } from '@/components/common/button'
import { Card } from '@/components/common/card'
import { Alert, ProgressBar, Spinner } from '@/components/common/feedback'
import { Tabs } from '@/components/common/navigation'
import { PlanModal } from '@/components/installment/PlanModal'
import { useAuth } from '@/hooks/useAuth'
import { useInstallments } from '@/hooks/useInstallments'
import { ApiError } from '@/services/api'
import type { InstallmentPlan } from '@/types/installment'
import type { Tracker } from '@/types/tracker'
import { dayLabel } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

/** What is left of a split plan's months for one person. */
const yourLeft = (p: InstallmentPlan, me?: number) =>
  p.payments.reduce((t, m) => t + m.shares.filter((s) => s.userId === me && s.paidOn === null).reduce((x, s) => x + s.amountDue, 0), 0)

const message = (e: unknown) => (e instanceof ApiError ? e.message : 'Could not reach the server.')

/** An Installment tracker: each plan with how many months are paid. Rows open the plan's details and schedule. */
export function InstallmentView({ tracker }: { tracker: Tracker }) {
  const plans = useInstallments(tracker.id)
  const { user } = useAuth()
  const [tab, setTab] = useState<'ACTIVE' | 'DONE'>('ACTIVE')
  const [adding, setAdding] = useState(false)
  const canEdit = tracker.canEdit && !tracker.archived

  if (plans.isPending) return <Spinner label="Loading plans" />
  if (plans.isError) return <Alert tone="error">{message(plans.error)}</Alert>

  const active = plans.data.filter((p) => p.status !== 'COMPLETED')
  const done = plans.data.filter((p) => p.status === 'COMPLETED')
  const listed = tab === 'ACTIVE' ? active : done
  const left = active.reduce((t, p) => t + p.remainingAmount, 0)
  const nextPlan = active.filter((p) => p.nextDueDate).sort((a, b) => a.nextDueDate!.localeCompare(b.nextDueDate!))[0]

  return (
    <div className="flex flex-col gap-6 pb-20">
      {canEdit && <AddFab label="Add a plan" onClick={() => setAdding(true)} />}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="flex items-baseline justify-between gap-2 p-4 sm:flex-col sm:items-start">
          <dt className="text-sm font-medium text-muted-foreground">Left to pay</dt>
          <dd className="text-2xl font-bold tabular-nums">{formatPeso(left)}</dd>
        </Card>
        <Card className="flex items-baseline justify-between gap-2 p-4 sm:flex-col sm:items-start">
          <dt className="text-sm font-medium text-muted-foreground">Next payment</dt>
          <dd className="text-right sm:text-left">
            {nextPlan && nextPlan.nextDueDate && nextPlan.nextDueAmount !== null ? (
              <>
                <span className="block text-2xl font-bold tabular-nums">{formatPeso(nextPlan.nextDueAmount)}</span>
                <span className="text-sm text-muted-foreground">
                  {nextPlan.name}, {dayLabel(nextPlan.nextDueDate)}
                </span>
              </>
            ) : (
              <span className="text-2xl font-bold">None</span>
            )}
          </dd>
        </Card>
        <Card className="flex items-baseline justify-between gap-2 p-4 sm:flex-col sm:items-start">
          <dt className="text-sm font-medium text-muted-foreground">Active plans</dt>
          <dd className="text-2xl font-bold tabular-nums">{active.length}</dd>
        </Card>
      </dl>
      <Tabs
        label="Show plans"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'ACTIVE', label: 'Active', count: active.length },
          { value: 'DONE', label: 'Completed', count: done.length },
        ]}
      />
      {listed.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
          {plans.data.length === 0 ? 'No installment plans yet.' : tab === 'ACTIVE' ? 'Every plan is paid off.' : 'No completed plans yet.'}
        </p>
      ) : (
        <Card>
          <ul className="divide-y divide-border">
            {listed.map((p) => (
              <li key={p.id}>
                <Link
                  to={ROUTES.plan(tracker.id, p.id)}
                  aria-label={`${p.name}, ${p.paidCount} of ${p.termMonths} months paid. Open details`}
                  className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="break-words text-base font-semibold leading-tight">{p.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {p.merchant && `${p.merchant} · `}
                        {p.nextDueDate && p.nextDueAmount !== null
                          ? `next ${formatPeso(p.nextDueAmount)} on ${dayLabel(p.nextDueDate)}`
                          : 'all months paid'}
                      </span>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-lg font-bold leading-tight tabular-nums">{formatPeso(p.remainingAmount)}</span>
                      {p.split && <span className="text-xs tabular-nums text-muted-foreground">you owe {formatPeso(yourLeft(p, user?.id))}</span>}
                      {p.status === 'COMPLETED' ? (
                        <Badge tone="primary">All paid</Badge>
                      ) : p.overdueCount > 0 ? (
                        <Badge tone="warning">{p.overdueCount} overdue</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">left</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <ProgressBar
                      value={(p.paidCount / p.termMonths) * 100}
                      tone={p.overdueCount > 0 ? 'destructive' : 'primary'}
                      label={`${p.name} months paid`}
                    />
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {p.paidCount} of {p.termMonths} months paid
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <PlanModal trackerId={tracker.id} open={adding} onOpenChange={setAdding} />
    </div>
  )
}
