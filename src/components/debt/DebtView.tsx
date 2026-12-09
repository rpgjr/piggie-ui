import { useState } from 'react'
import { FiCheck, FiPlus, FiTrash2 } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { Button } from '@/components/common/button'
import { Card } from '@/components/common/card'
import { Alert, ProgressBar, Spinner } from '@/components/common/feedback'
import { ConfirmModal } from '@/components/common/modal'
import { AddDebtModal, PaymentModal } from '@/components/debt/DebtFormModals'
import { usePayRemaining, useDebts, useRemoveDebt, useVoidPayment } from '@/hooks/useDebts'
import { ApiError } from '@/services/api'
import type { Tracker } from '@/types/tracker'
import type { DebtEntry } from '@/types/debt'
import { cn } from '@/utils/cn'
import { dayLabel } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

const message = (e: unknown) => (e instanceof ApiError ? e.message : 'Could not reach the server.')

function statusBadge(e: DebtEntry) {
  if (e.status === 'PAID') return <Badge tone="primary">Paid</Badge>
  if (e.overdue) return <Badge tone="warning">Overdue</Badge>
  return <Badge>{e.status === 'PARTIAL' ? 'Part paid' : 'Unpaid'}</Badge>
}

/** A Debt tracker: every IOU with how much of it is paid, and the payments behind that. */
export function DebtView({ tracker }: { tracker: Tracker }) {
  const debts = useDebts(tracker.id)
  const payRemaining = usePayRemaining(tracker.id)
  const remove = useRemoveDebt(tracker.id)
  const voidPayment = useVoidPayment(tracker.id)
  const [adding, setAdding] = useState(false)
  const [paying, setPaying] = useState<DebtEntry | null>(null)
  const [deleting, setDeleting] = useState<DebtEntry | null>(null)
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

  if (debts.isPending) return <Spinner label="Loading debts" />
  if (debts.isError) return <Alert tone="error">{message(debts.error)}</Alert>
  const { summary, entries } = debts.data
  const who = tracker.counterpartyName ?? 'them'
  const heading = tracker.debtDirection === 'I_OWE' ? `What you owe ${who}` : `What ${who} owes you`
  const pct = summary.total === 0 ? 0 : (summary.paid / summary.total) * 100

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">{heading}</h2>
          {summary.overdueCount > 0 && <Badge tone="warning">{summary.overdueCount} overdue</Badge>}
        </div>
        <p className={cn('text-3xl font-bold tabular-nums', summary.remaining === 0 && summary.total > 0 && 'text-primary')}>
          {summary.total > 0 && summary.remaining === 0 ? 'All paid' : formatPeso(summary.remaining)}
        </p>
        <ProgressBar value={pct} label="Share of the debt that is paid" />
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatPeso(summary.paid)} paid of {formatPeso(summary.total)}
        </p>
      </Card>

      {canEdit && (
        <Button size="lg" className="w-full sm:w-fit" onClick={() => setAdding(true)}>
          <FiPlus aria-hidden size={20} /> Add a debt
        </Button>
      )}
      {error && <Alert tone="error">{error}</Alert>}

      {entries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">No debts recorded yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {entries.map((e) => (
            <li key={e.id}>
              <Card className="flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="break-words font-semibold">{e.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {dayLabel(e.entryDate)}
                      {e.dueDate && ` · due ${dayLabel(e.dueDate)}`}
                    </span>
                  </div>
                  {statusBadge(e)}
                </div>
                <ProgressBar
                  value={(e.amountPaid / e.amount) * 100}
                  tone={e.overdue ? 'destructive' : 'primary'}
                  label={`${e.title} paid`}
                />
                <p className="text-sm tabular-nums text-muted-foreground">
                  {formatPeso(e.amountPaid)} paid of {formatPeso(e.amount)}
                  {e.remaining > 0 && <span className="font-semibold text-foreground"> · {formatPeso(e.remaining)} left</span>}
                </p>
                {e.note && <p className="text-sm text-muted-foreground">{e.note}</p>}
                {e.payments.length > 0 && (
                  <details className="text-sm">
                    <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary">
                      {e.payments.length} payment{e.payments.length > 1 ? 's' : ''}
                    </summary>
                    <ul className="flex flex-col divide-y divide-border">
                      {e.payments.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-2 py-1">
                          <span className="tabular-nums">
                            {formatPeso(p.amount)} <span className="text-muted-foreground">· {dayLabel(p.paidOn)}</span>
                          </span>
                          {canEdit && (
                            <button
                              type="button"
                              aria-label={`Undo payment of ${formatPeso(p.amount)}`}
                              onClick={() => run(() => voidPayment.mutateAsync({ entryId: e.id, paymentId: p.id }))}
                              className="min-h-11 px-2 text-destructive hover:underline"
                            >
                              Undo
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {canEdit && (
                  <div className="flex flex-wrap gap-2">
                    {e.remaining > 0 && (
                      <>
                        <Button variant="outline" onClick={() => setPaying(e)}>
                          Add payment
                        </Button>
                        <Button onClick={() => run(() => payRemaining.mutateAsync(e.id))} disabled={payRemaining.isPending}>
                          <FiCheck aria-hidden size={18} /> Mark paid
                        </Button>
                      </>
                    )}
                    <Button variant="ghost" className="ml-auto text-destructive" onClick={() => setDeleting(e)} aria-label={`Delete ${e.title}`}>
                      <FiTrash2 aria-hidden size={18} />
                    </Button>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <AddDebtModal trackerId={tracker.id} open={adding} onOpenChange={setAdding} />
      <PaymentModal trackerId={tracker.id} entry={paying} onClose={() => setPaying(null)} />
      <ConfirmModal
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.title ?? 'this debt'}?`}
        description="It leaves the list and the totals."
        confirmLabel="Delete"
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
