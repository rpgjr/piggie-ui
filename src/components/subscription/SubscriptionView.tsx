import { useState } from 'react'
import { FiCheck, FiPause, FiPlay, FiXCircle } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { AddFab, Button } from '@/components/common/button'
import { Card } from '@/components/common/card'
import { ConfirmModal } from '@/components/common/modal'
import { Alert, Spinner } from '@/components/common/feedback'
import { SubscriptionModal } from '@/components/subscription/SubscriptionModal'
import { usePaySubscription, useSetSubscriptionStatus, useSubscriptions } from '@/hooks/useSubscriptions'
import { ApiError } from '@/services/api'
import type { BillingCycle, Subscription } from '@/types/subscription'
import type { Tracker } from '@/types/tracker'
import { dueText } from '@/utils/due'
import { formatPeso } from '@/utils/money'
import { cn } from '@/utils/cn'

const CYCLE: Record<BillingCycle, string> = { WEEKLY: 'week', MONTHLY: 'month', YEARLY: 'year' }
const message = (e: unknown) => (e instanceof ApiError ? e.message : 'Could not reach the server.')

/** A Subscription tracker: what the recurring bills cost per month, and when each is next due. */
export function SubscriptionView({ tracker }: { tracker: Tracker }) {
  const subs = useSubscriptions(tracker.id)
  const pay = usePaySubscription(tracker.id)
  const setStatus = useSetSubscriptionStatus(tracker.id)
  const [adding, setAdding] = useState(false)
  const [cancelling, setCancelling] = useState<Subscription | null>(null)
  const [error, setError] = useState<string | null>(null)
  const canEdit = tracker.canEdit && !tracker.archived

  async function run(action: () => Promise<unknown>) {
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(message(e))
    }
  }

  if (subs.isPending) return <Spinner label="Loading subscriptions" />
  if (subs.isError) return <Alert tone="error">{message(subs.error)}</Alert>
  const { monthlyTotal, yearlyTotal, activeCount, items } = subs.data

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
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">No subscriptions yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((s) => (
            <li key={s.id}>
              <Card className={cn('flex flex-col gap-3 p-4', s.status !== 'ACTIVE' && 'opacity-70')}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="break-words font-semibold">{s.name}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {formatPeso(s.amount)} every {CYCLE[s.billingCycle]}
                      {s.billingCycle !== 'MONTHLY' && ` · ${formatPeso(s.monthlyCost)} a month`}
                    </span>
                  </div>
                  {s.status === 'ACTIVE' ? (
                    <Badge tone={s.overdue ? 'warning' : 'neutral'}>{dueText(s.nextDueDate, s.daysUntilDue)}</Badge>
                  ) : (
                    <Badge>{s.status === 'PAUSED' ? 'Paused' : 'Cancelled'}</Badge>
                  )}
                </div>
                {canEdit && s.status !== 'CANCELLED' && (
                  <div className="flex flex-wrap gap-2">
                    {s.status === 'ACTIVE' ? (
                      <>
                        <Button onClick={() => run(() => pay.mutateAsync(s.id))} disabled={pay.isPending}>
                          <FiCheck aria-hidden size={18} /> Mark paid
                        </Button>
                        <Button variant="outline" onClick={() => run(() => setStatus.mutateAsync({ subId: s.id, status: 'PAUSED' }))}>
                          <FiPause aria-hidden size={18} /> Pause
                        </Button>
                      </>
                    ) : (
                      <Button variant="outline" onClick={() => run(() => setStatus.mutateAsync({ subId: s.id, status: 'ACTIVE' }))}>
                        <FiPlay aria-hidden size={18} /> Resume
                      </Button>
                    )}
                    <Button variant="ghost" className="text-destructive" onClick={() => setCancelling(s)}>
                      <FiXCircle aria-hidden size={18} /> Cancel
                    </Button>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      <SubscriptionModal trackerId={tracker.id} open={adding} onOpenChange={setAdding} />
      <ConfirmModal
        open={cancelling !== null}
        onOpenChange={(o) => !o && setCancelling(null)}
        title={`Cancel ${cancelling?.name ?? 'this subscription'}?`}
        description="It stops counting in your totals and is marked cancelled."
        confirmLabel="Cancel subscription"
        busy={setStatus.isPending}
        onConfirm={async () => {
          if (!cancelling) return
          await run(() => setStatus.mutateAsync({ subId: cancelling.id, status: 'CANCELLED' }))
          setCancelling(null)
        }}
      />
    </div>
  )
}
