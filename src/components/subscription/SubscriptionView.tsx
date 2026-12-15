import { useState } from 'react'
import { Badge } from '@/components/common/badge'
import { AddFab } from '@/components/common/button'
import { Card } from '@/components/common/card'
import { Alert, Spinner } from '@/components/common/feedback'
import { ConfirmModal } from '@/components/common/modal'
import { Tabs } from '@/components/common/navigation'
import { SubscriptionDetails } from '@/components/subscription/SubscriptionDetails'
import { SubscriptionModal } from '@/components/subscription/SubscriptionModal'
import { useSetSubscriptionStatus, useSubscriptions } from '@/hooks/useSubscriptions'
import { ApiError } from '@/services/api'
import type { BillingCycle } from '@/types/subscription'
import type { Tracker } from '@/types/tracker'
import { cn } from '@/utils/cn'
import { dueText } from '@/utils/due'
import { formatPeso } from '@/utils/money'

const CYCLE: Record<BillingCycle, string> = {
  WEEKLY: 'week',
  MONTHLY: 'month',
  YEARLY: 'year',
}
const message = (e: unknown) => (e instanceof ApiError ? e.message : 'Could not reach the server.')

/** A Subscription tracker: what the recurring bills cost per month, and when each is next due. Rows open their details. */
export function SubscriptionView({ tracker }: { tracker: Tracker }) {
  const subs = useSubscriptions(tracker.id)
  const setStatus = useSetSubscriptionStatus(tracker.id)
  const [tab, setTab] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE')
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState<number | null>(null)
  const [cancelling, setCancelling] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const canEdit = tracker.canEdit && !tracker.archived

  if (subs.isPending) return <Spinner label="Loading subscriptions" />
  if (subs.isError) return <Alert tone="error">{message(subs.error)}</Alert>
  const { monthlyTotal, yearlyTotal, activeCount, items } = subs.data
  const active = items.filter((s) => s.status === 'ACTIVE')
  const inactive = items.filter((s) => s.status !== 'ACTIVE')
  const listed = tab === 'ACTIVE' ? active : inactive
  const opened = items.find((s) => s.id === openId) ?? null
  const cancelTarget = items.find((s) => s.id === cancelling) ?? null
  const next = active[0]

  return (
    <div className="flex flex-col gap-6 pb-20">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'Per month', value: formatPeso(monthlyTotal) },
          { label: 'Per year', value: formatPeso(yearlyTotal) },
          { label: 'Active', value: String(activeCount) },
        ].map((t) => (
          <Card key={t.label} className="flex items-baseline justify-between gap-2 p-4 sm:flex-col sm:items-start">
            <dt className="text-sm font-medium text-muted-foreground">{t.label}</dt>
            <dd className="text-2xl font-bold tabular-nums">{t.value}</dd>
          </Card>
        ))}
      </dl>
      {canEdit && <AddFab label="Add a subscription" onClick={() => setAdding(true)} />}
      {error && <Alert tone="error">{error}</Alert>}
      <Tabs
        label="Show subscriptions"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'ACTIVE', label: 'Active', count: active.length },
          {
            value: 'INACTIVE',
            label: 'Paused and cancelled',
            count: inactive.length,
          },
        ]}
      />
      {tab === 'ACTIVE' && next && (
        <p className="-mt-3 px-1 text-sm text-muted-foreground">
          Next: <span className="font-medium text-foreground">{next.name}</span>, {dueText(next.nextDueDate, next.daysUntilDue).toLowerCase()}
        </p>
      )}
      {listed.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
          {items.length === 0 ? 'No subscriptions yet.' : tab === 'ACTIVE' ? 'No active subscriptions.' : 'Nothing paused or cancelled.'}
        </p>
      ) : (
        <Card>
          <ul className="divide-y divide-border">
            {listed.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(s.id)}
                  aria-label={`${s.name}, ${formatPeso(s.amount)} every ${CYCLE[s.billingCycle]}. Open details`}
                  className={cn(
                    'flex w-full items-start justify-between gap-3 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                    s.status !== 'ACTIVE' && 'opacity-70',
                  )}
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="break-words text-base font-semibold leading-tight">{s.name}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      every {CYCLE[s.billingCycle]}
                      {s.billingCycle !== 'MONTHLY' && ` · ${formatPeso(s.monthlyCost)} a month`}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-lg font-bold leading-tight tabular-nums">{formatPeso(s.amount)}</span>
                    {s.status === 'ACTIVE' ? (
                      <Badge tone={s.overdue ? 'warning' : 'neutral'}>{dueText(s.nextDueDate, s.daysUntilDue)}</Badge>
                    ) : (
                      <Badge>{s.status === 'PAUSED' ? 'Paused' : 'Cancelled'}</Badge>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <SubscriptionModal trackerId={tracker.id} open={adding} onOpenChange={setAdding} />
      {opened && (
        <SubscriptionDetails
          trackerId={tracker.id}
          sub={opened}
          canEdit={canEdit}
          onClose={() => setOpenId(null)}
          onCancelSub={() => setCancelling(opened.id)}
        />
      )}
      <ConfirmModal
        open={cancelTarget !== null}
        onOpenChange={(o) => !o && setCancelling(null)}
        title={`Cancel ${cancelTarget?.name ?? 'this subscription'}?`}
        description="It stops counting in your totals and is marked cancelled."
        confirmLabel="Cancel subscription"
        busy={setStatus.isPending}
        onConfirm={async () => {
          if (!cancelTarget) return
          setError(null)
          try {
            await setStatus.mutateAsync({
              subId: cancelTarget.id,
              status: 'CANCELLED',
            })
            setOpenId(null)
          } catch (e) {
            setError(message(e))
          }
          setCancelling(null)
        }}
      />
    </div>
  )
}
