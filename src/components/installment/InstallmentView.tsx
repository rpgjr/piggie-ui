import { useState } from 'react'
import { FiCheck, FiTrash2 } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { AddFab, Button } from '@/components/common/button'
import { Card } from '@/components/common/card'
import { Alert, ProgressBar, Spinner } from '@/components/common/feedback'
import { ConfirmModal } from '@/components/common/modal'
import { PlanModal } from '@/components/installment/PlanModal'
import { useInstallments, usePayInstallment, useRemovePlan, useUnpayInstallment } from '@/hooks/useInstallments'
import { ApiError } from '@/services/api'
import type { InstallmentPlan, PaymentStatus } from '@/types/installment'
import type { Tracker } from '@/types/tracker'
import { dayLabel } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

const message = (e: unknown) => (e instanceof ApiError ? e.message : 'Could not reach the server.')

const STATUS: Record<PaymentStatus, { label: string; tone: 'primary' | 'neutral' | 'warning' }> = {
  PAID: { label: 'Paid', tone: 'primary' },
  PENDING: { label: 'Upcoming', tone: 'neutral' },
  OVERDUE: { label: 'Overdue', tone: 'warning' },
  SKIPPED: { label: 'Skipped', tone: 'neutral' },
}

/** An Installment tracker: each plan with how many months are paid, and its month-by-month schedule. */
export function InstallmentView({ tracker }: { tracker: Tracker }) {
  const plans = useInstallments(tracker.id)
  const pay = usePayInstallment(tracker.id)
  const unpay = useUnpayInstallment(tracker.id)
  const remove = useRemovePlan(tracker.id)
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<InstallmentPlan | null>(null)
  const [undoing, setUndoing] = useState<{ planId: number; paymentId: number } | null>(null)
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

  if (plans.isPending) return <Spinner label="Loading plans" />
  if (plans.isError) return <Alert tone="error">{message(plans.error)}</Alert>

  return (
    <div className="flex flex-col gap-6 pb-20">
      {canEdit && <AddFab label="Add a plan" onClick={() => setAdding(true)} />}
      {error && <Alert tone="error">{error}</Alert>}
      {plans.data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">No installment plans yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {plans.data.map((p) => (
            <li key={p.id}>
              <Card className="flex flex-col gap-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <h2 className="break-words text-lg font-bold">{p.name}</h2>
                    {p.merchant && <span className="text-sm text-muted-foreground">{p.merchant}</span>}
                  </div>
                  {p.status === 'COMPLETED' ? (
                    <Badge tone="primary">All paid</Badge>
                  ) : p.overdueCount > 0 ? (
                    <Badge tone="warning">{p.overdueCount} overdue</Badge>
                  ) : null}
                </div>
                <ProgressBar
                  value={(p.paidCount / p.termMonths) * 100}
                  tone={p.overdueCount > 0 ? 'destructive' : 'primary'}
                  label={`${p.name} months paid`}
                />
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm tabular-nums">
                  <span className="font-semibold">
                    {p.paidCount} of {p.termMonths} months paid
                  </span>
                  <span className="text-muted-foreground">
                    {formatPeso(p.remainingAmount)} left of {formatPeso(p.totalAmount - p.downPayment)}
                  </span>
                </div>
                {p.nextDueDate && p.nextDueAmount !== null && (
                  <p className="text-sm text-muted-foreground">
                    Next: <span className="font-medium text-foreground">{formatPeso(p.nextDueAmount)}</span> on {dayLabel(p.nextDueDate)}
                  </p>
                )}
                <details className="text-sm">
                  <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary">Payment schedule</summary>
                  <ul className="flex flex-col divide-y divide-border">
                    {p.payments.map((m) => (
                      <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                        <span className="w-6 text-muted-foreground tabular-nums">{m.seqNo}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium tabular-nums">{formatPeso(m.amountDue)}</span>
                          <span className="text-muted-foreground">
                            {m.status === 'PAID' && m.paidOn ? `Paid ${dayLabel(m.paidOn)}` : `Due ${dayLabel(m.dueDate)}`}
                          </span>
                        </span>
                        <Badge tone={STATUS[m.status].tone}>{STATUS[m.status].label}</Badge>
                        {canEdit &&
                          (m.status === 'PAID' ? (
                            <Button size="sm" variant="ghost" onClick={() => setUndoing({ planId: p.id, paymentId: m.id })}>
                              Undo
                            </Button>
                          ) : (
                            <Button size="sm" onClick={() => run(() => pay.mutateAsync({ planId: p.id, paymentId: m.id }))} disabled={pay.isPending}>
                              <FiCheck aria-hidden size={16} /> Mark paid
                            </Button>
                          ))}
                      </li>
                    ))}
                  </ul>
                </details>
                {canEdit && (
                  <div>
                    <Button variant="ghost" className="text-destructive" onClick={() => setDeleting(p)}>
                      <FiTrash2 aria-hidden size={18} /> Remove plan
                    </Button>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      <PlanModal trackerId={tracker.id} open={adding} onOpenChange={setAdding} />
      <ConfirmModal
        open={undoing !== null}
        onOpenChange={(o) => !o && setUndoing(null)}
        title="Undo this payment?"
        description="The month goes back to unpaid."
        confirmLabel="Undo payment"
        busy={unpay.isPending}
        onConfirm={async () => {
          if (!undoing) return
          await run(() => unpay.mutateAsync(undoing))
          setUndoing(null)
        }}
      />
      <ConfirmModal
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Remove ${deleting?.name ?? 'this plan'}?`}
        description="The plan and its schedule leave the list and the totals."
        confirmLabel="Remove"
        busy={remove.isPending}
        onConfirm={async () => {
          if (!deleting) return
          await run(() => remove.mutateAsync(deleting.id))
          setDeleting(null)
        }}
      />
    </div>
  )
}
