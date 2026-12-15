import { FormActions } from '@/components/common/form'
import { useState } from 'react'
import { FiCheck, FiPause, FiPlay } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { Button } from '@/components/common/button'
import { DetailRow } from '@/components/common/card'
import { Alert } from '@/components/common/feedback'
import { ConfirmModal, Modal } from '@/components/common/modal'
import { SubscriptionForm } from '@/components/subscription/SubscriptionModal'
import { usePaySubscription, useSetSubscriptionStatus, useUndoSubscriptionPayment } from '@/hooks/useSubscriptions'
import { ApiError } from '@/services/api'
import type { BillingCycle, Subscription } from '@/types/subscription'
import { cn } from '@/utils/cn'
import { dayLabel } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

const CYCLE: Record<BillingCycle, string> = {
  WEEKLY: 'week',
  MONTHLY: 'month',
  YEARLY: 'year',
}
const STATUS = {
  ACTIVE: 'Active',
  PAUSED: 'Paused',
  CANCELLED: 'Cancelled',
} as const

interface SubscriptionDetailsProps {
  trackerId: number
  sub: Subscription
  canEdit: boolean
  onClose: () => void
  onCancelSub: () => void
}

/** A subscription opens read-only. Edit switches to the form, and Cancel subscription is only there. */
export function SubscriptionDetails({ trackerId, sub, canEdit, onClose, onCancelSub }: SubscriptionDetailsProps) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [undoing, setUndoing] = useState<number | null>(null)
  const pay = usePaySubscription(trackerId)
  const setStatus = useSetSubscriptionStatus(trackerId)
  const undo = useUndoSubscriptionPayment(trackerId)
  const latestId = sub.payments[0]?.id

  async function run(action: () => Promise<unknown>) {
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server.')
    }
  }

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={editing ? 'Edit subscription' : sub.name}
      description={editing ? 'Netflix, Spotify, a gym or any recurring bill.' : undefined}
      size="lg"
    >
      {editing ? (
        <SubscriptionForm
          trackerId={trackerId}
          sub={sub}
          onDone={() => setEditing(false)}
          onCancelSub={sub.status !== 'CANCELLED' ? onCancelSub : undefined}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {error && <Alert tone="error">{error}</Alert>}
          <dl className="flex flex-col">
            <DetailRow label="Status">
              <Badge tone={sub.status === 'ACTIVE' ? (sub.overdue ? 'warning' : 'primary') : 'neutral'}>{STATUS[sub.status]}</Badge>
            </DetailRow>
            <DetailRow label="Amount">
              <span className="tabular-nums">
                {formatPeso(sub.amount)} every {CYCLE[sub.billingCycle]}
              </span>
            </DetailRow>
            {sub.billingCycle !== 'MONTHLY' && (
              <DetailRow label="Per month">
                <span className="tabular-nums">{formatPeso(sub.monthlyCost)}</span>
              </DetailRow>
            )}
            {sub.status === 'ACTIVE' && (
              <DetailRow label="Next payment">
                <span className={cn('font-medium', sub.overdue && 'text-destructive')}>{dayLabel(sub.nextDueDate)}</span>
              </DetailRow>
            )}
            <DetailRow label="Started">{dayLabel(sub.startedOn)}</DetailRow>
          </dl>
          {sub.payments.length > 0 && (
            <section className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold">Payments</h3>
              <div className="overflow-hidden rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-3 py-2 text-left font-medium">
                        Paid
                      </th>
                      <th scope="col" className="hidden px-3 py-2 text-left font-medium sm:table-cell">
                        For
                      </th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">
                        Amount
                      </th>
                      {canEdit && (
                        <th scope="col" className="w-0 px-2 py-2">
                          <span className="sr-only">Undo</span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {sub.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-3 py-2 align-top">
                          <span className="whitespace-nowrap">{dayLabel(p.paidOn)}</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground sm:hidden">for {dayLabel(p.dueDate)}</span>
                        </td>
                        <td className="hidden px-3 py-2 align-top text-muted-foreground sm:table-cell">{dayLabel(p.dueDate)}</td>
                        <td className="px-3 py-2 text-right align-top font-medium tabular-nums">{formatPeso(p.amount)}</td>
                        {canEdit && (
                          <td className="px-1 py-0.5 text-right">
                            {p.id === latestId && (
                              <button
                                type="button"
                                aria-label={`Undo payment of ${formatPeso(p.amount)}`}
                                onClick={() => setUndoing(p.id)}
                                className="min-h-11 rounded-lg px-2 text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-ring"
                              >
                                Undo
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {canEdit && (
            <FormActions>
              {sub.status === 'ACTIVE' && (
                <>
                  <Button
                    variant="outline"
                    onClick={() =>
                      run(() =>
                        setStatus.mutateAsync({
                          subId: sub.id,
                          status: 'PAUSED',
                        }),
                      )
                    }
                  >
                    <FiPause aria-hidden size={16} /> Pause
                  </Button>
                  <Button variant="outline" onClick={() => run(() => pay.mutateAsync(sub.id))} disabled={pay.isPending}>
                    <FiCheck aria-hidden size={16} /> Mark paid
                  </Button>
                </>
              )}
              {sub.status !== 'ACTIVE' && (
                <Button
                  variant="outline"
                  onClick={() =>
                    run(() =>
                      setStatus.mutateAsync({
                        subId: sub.id,
                        status: 'ACTIVE',
                      }),
                    )
                  }
                >
                  <FiPlay aria-hidden size={16} /> Resume
                </Button>
              )}
              <Button onClick={() => setEditing(true)}>Edit</Button>
            </FormActions>
          )}
        </div>
      )}
      <ConfirmModal
        open={undoing !== null}
        onOpenChange={(o) => !o && setUndoing(null)}
        title="Undo this payment?"
        description="The next payment date goes back to the one it covered."
        confirmLabel="Undo payment"
        busy={undo.isPending}
        onConfirm={async () => {
          if (undoing === null) return
          await run(() => undo.mutateAsync({ subId: sub.id, paymentId: undoing }))
          setUndoing(null)
        }}
      />
    </Modal>
  )
}
