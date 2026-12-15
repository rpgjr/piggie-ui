import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiCheck } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { Button } from '@/components/common/button'
import { Alert, ProgressBar } from '@/components/common/feedback'
import { Card } from '@/components/common/card'
import { ConfirmModal, Modal } from '@/components/common/modal'
import { PlanEditForm } from '@/components/installment/PlanModal'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { usePayInstallment, useRemovePlan, useSetSharePaid, useUnpayInstallment } from '@/hooks/useInstallments'
import { ApiError } from '@/services/api'
import type { InstallmentPlan, PaymentStatus } from '@/types/installment'
import { cn } from '@/utils/cn'
import { dayLabel } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

const STATUS: Record<PaymentStatus, { label: string; tone: 'primary' | 'neutral' | 'warning' }> = {
  PAID: { label: 'Paid', tone: 'primary' },
  PENDING: { label: 'Upcoming', tone: 'neutral' },
  OVERDUE: { label: 'Overdue', tone: 'warning' },
  SKIPPED: { label: 'Skipped', tone: 'neutral' },
}

interface PlanDetailsProps {
  trackerId: number
  plan: InstallmentPlan
  canEdit: boolean
}

/** A plan opens read-only with its month-by-month schedule. Edit switches to the form, and Remove plan is only there. */
export function PlanDetails({ trackerId, plan, canEdit }: PlanDetailsProps) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // The month to take back, and for a split plan whose part it is.
  const [undoing, setUndoing] = useState<{ paymentId: number; userId?: number } | null>(null)
  const { user } = useAuth()
  const setShare = useSetSharePaid(trackerId)
  const remove = useRemovePlan(trackerId)
  const [removing, setRemoving] = useState(false)
  const navigate = useNavigate()
  const pay = usePayInstallment(trackerId)
  const unpay = useUnpayInstallment(trackerId)

  async function run(action: () => Promise<unknown>) {
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server.')
    }
  }

  const financed = plan.totalAmount - plan.downPayment
  // The people a split plan is divided between, one column each.
  const people = (plan.payments[0]?.shares ?? []).map((x) => ({ userId: x.userId, name: x.name }))

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 className="break-words text-2xl font-bold">{plan.name}</h1>
          <p className="text-sm text-muted-foreground">
            {[plan.merchant, plan.purchasedOn ? `bought ${dayLabel(plan.purchasedOn)}` : null].filter(Boolean).join(' · ')}
          </p>
        </div>
        {canEdit && <Button onClick={() => setEditing(true)}>Edit</Button>}
      </header>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex flex-col gap-1.5">
        <ProgressBar
          value={(plan.paidCount / plan.termMonths) * 100}
          tone={plan.overdueCount > 0 ? 'destructive' : 'primary'}
          label={`${plan.name} months paid`}
        />
        <p className="text-sm font-semibold tabular-nums">
          {plan.paidCount} of {plan.termMonths} months paid
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: 'Total price',
            value: formatPeso(plan.totalAmount),
            sub: plan.downPayment > 0 ? `${formatPeso(plan.downPayment)} down` : undefined,
          },
          { label: 'Monthly', value: formatPeso(plan.monthlyAmount), sub: plan.split ? `split between ${people.length}` : undefined },
          { label: 'Paid so far', value: formatPeso(plan.paidAmount), sub: `of ${formatPeso(financed)}` },
          { label: 'Left', value: formatPeso(plan.remainingAmount), sub: plan.overdueCount > 0 ? `${plan.overdueCount} overdue` : undefined },
        ].map((t) => (
          <Card key={t.label} className="flex flex-col gap-0.5 p-4">
            <dt className="text-sm font-medium text-muted-foreground">{t.label}</dt>
            <dd className="text-xl font-bold tabular-nums">{t.value}</dd>
            {t.sub && <dd className="text-sm text-muted-foreground">{t.sub}</dd>}
          </Card>
        ))}
      </dl>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Schedule</h2>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[34rem] text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left font-medium">
                  Month
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  Amount
                </th>
                {people.map((u) => (
                  <th key={u.userId} scope="col" className="px-4 py-2.5 text-right font-medium">
                    {u.userId === user?.id ? 'You' : u.name}
                  </th>
                ))}
                <th scope="col" className="px-4 py-2.5 text-left font-medium">
                  Status
                </th>
                {canEdit && (
                  <th scope="col" className="w-0 px-2 py-2.5">
                    <span className="sr-only">Action</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {plan.payments.map((m) => {
                // A split plan: each person marks their own part. Otherwise the whole month.
                const mine = m.shares.find((sh) => sh.userId === user?.id)
                const paid = mine ? mine.paidOn !== null : m.status === 'PAID'
                const target = mine ? { paymentId: m.id, userId: mine.userId } : { paymentId: m.id }
                return (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap px-4 py-2.5 font-medium">
                      {m.seqNo}. {dayLabel(m.dueDate)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatPeso(m.amountDue)}</td>
                    {people.map((u) => {
                      const sh = m.shares.find((x) => x.userId === u.userId)
                      return (
                        <td key={u.userId} className="px-4 py-2.5 text-right tabular-nums">
                          {sh && (
                            <>
                              <span className="block">{formatPeso(sh.amountDue)}</span>
                              <span className={cn('block text-xs', sh.paidOn ? 'text-primary' : 'text-muted-foreground')}>
                                {sh.paidOn ? `paid ${dayLabel(sh.paidOn)}` : 'to pay'}
                              </span>
                            </>
                          )}
                        </td>
                      )
                    })}
                    <td className="px-4 py-2.5">
                      <Badge tone={STATUS[m.status].tone}>{STATUS[m.status].label}</Badge>
                      {m.status === 'PAID' && m.paidOn && <span className="mt-0.5 block text-xs text-muted-foreground">{dayLabel(m.paidOn)}</span>}
                    </td>
                    {canEdit && (
                      <td className="px-2 py-1 text-right">
                        {m.shares.length > 0 && !mine ? null : paid ? (
                          <button
                            type="button"
                            aria-label={`Undo ${mine ? 'your part of ' : ''}payment ${m.seqNo}`}
                            onClick={() => setUndoing(target)}
                            className="min-h-11 rounded-lg px-2 text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-ring"
                          >
                            Undo
                          </button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label={`Mark ${mine ? 'your part of ' : ''}payment ${m.seqNo} paid`}
                            onClick={() =>
                              run(() =>
                                mine
                                  ? setShare.mutateAsync({ planId: plan.id, paymentId: m.id, userId: mine.userId, paid: true })
                                  : pay.mutateAsync({ planId: plan.id, paymentId: m.id }),
                              )
                            }
                            disabled={pay.isPending || setShare.isPending}
                          >
                            <FiCheck aria-hidden size={16} /> Paid
                          </Button>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
      <Modal open={editing} onOpenChange={setEditing} title="Edit plan" description="Change the name or the store.">
        <PlanEditForm trackerId={trackerId} plan={plan} onDone={() => setEditing(false)} onRemove={() => setRemoving(true)} />
      </Modal>
      <ConfirmModal
        open={removing}
        onOpenChange={setRemoving}
        title={`Remove ${plan.name}?`}
        description="The plan and its schedule leave the list and the totals."
        confirmLabel="Remove"
        busy={remove.isPending}
        onConfirm={async () => {
          await run(async () => {
            await remove.mutateAsync(plan.id)
            navigate(ROUTES.tracker(trackerId))
          })
          setRemoving(false)
        }}
      />
      <ConfirmModal
        open={undoing !== null}
        onOpenChange={(o) => !o && setUndoing(null)}
        title="Undo this payment?"
        description={undoing?.userId !== undefined ? 'Your part of the month goes back to unpaid.' : 'The month goes back to unpaid.'}
        confirmLabel="Undo payment"
        busy={unpay.isPending || setShare.isPending}
        onConfirm={async () => {
          if (undoing === null) return
          await run(() =>
            undoing.userId !== undefined
              ? setShare.mutateAsync({ planId: plan.id, paymentId: undoing.paymentId, userId: undoing.userId, paid: false })
              : unpay.mutateAsync({ planId: plan.id, paymentId: undoing.paymentId }),
          )
          setUndoing(null)
        }}
      />
    </div>
  )
}
