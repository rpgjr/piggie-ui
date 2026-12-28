import { FormActions } from '@/components/common/form'
import { useState } from 'react'
import { Badge } from '@/components/common/badge'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { ConfirmModal, Modal } from '@/components/common/modal'
import { AddDebtForm } from '@/components/debt/DebtFormModals'
import { useAuth } from '@/hooks/useAuth'
import { lentText } from '@/utils/debtWords'
import { usePayRemaining, useVoidPayment } from '@/hooks/useDebts'
import { ApiError } from '@/services/api'
import type { DebtEntry } from '@/types/debt'
import { cn } from '@/utils/cn'
import { dayLabel } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

interface DebtDetailsProps {
  trackerId: number
  entry: DebtEntry
  canEdit: boolean
  onClose: () => void
  onPay: () => void
  onDelete: () => void
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 last:border-b-0">
      <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  )
}

/** The payments of a debt as a table: date, note and amount. With onUndo each row also has an Undo button. */
function PaymentsTable({
  payments,
  onUndo,
  className,
}: {
  payments: DebtEntry['payments']
  onUndo?: (paymentId: number) => void
  className?: string
}) {
  if (payments.length === 0) return null
  const paid = payments.reduce((t, p) => t + p.amount, 0)
  return (
    <section className={cn('flex flex-col gap-1', className)}>
      <h3 className="text-sm font-semibold">Payments</h3>
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 text-left font-medium">
                Date
              </th>
              <th scope="col" className="hidden px-3 py-2 text-left font-medium sm:table-cell">
                Note
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Amount
              </th>
              {onUndo && (
                <th scope="col" className="w-0 px-2 py-2">
                  <span className="sr-only">Undo</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-3 py-2 align-top">
                  <span className="whitespace-nowrap">{dayLabel(p.paidOn)}</span>
                  {p.note && <span className="mt-0.5 block text-xs text-muted-foreground sm:hidden">{p.note}</span>}
                </td>
                <td className="hidden px-3 py-2 align-top text-muted-foreground sm:table-cell">{p.note ?? ''}</td>
                <td className="px-3 py-2 text-right align-top font-medium tabular-nums">{formatPeso(p.amount)}</td>
                {onUndo && (
                  <td className="px-1 py-0.5 text-right">
                    <button
                      type="button"
                      aria-label={`Undo payment of ${formatPeso(p.amount)}`}
                      onClick={() => onUndo(p.id)}
                      className="min-h-11 rounded-lg px-2 text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      Undo
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          {payments.length > 1 && (
            <tfoot className="border-t border-border bg-muted/30 font-semibold">
              <tr>
                <th scope="row" colSpan={2} className="hidden px-3 py-2 text-left sm:table-cell">
                  Total paid
                </th>
                <th scope="row" className="px-3 py-2 text-left sm:hidden">
                  Total
                </th>
                <td className="px-3 py-2 text-right tabular-nums">{formatPeso(paid)}</td>
                {onUndo && <td />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  )
}

/** A debt opens read-only so nothing is changed by accident. Edit switches to the form, and Delete is only there. */
export function DebtDetails({ trackerId, entry, canEdit, onClose, onPay, onDelete }: DebtDetailsProps) {
  const { user } = useAuth()
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [undoing, setUndoing] = useState<number | null>(null)
  const payRemaining = usePayRemaining(trackerId)
  const voidPayment = useVoidPayment(trackerId)

  async function run(action: () => Promise<unknown>) {
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server.')
    }
  }

  const status = entry.status === 'PAID' ? 'Paid' : entry.overdue ? 'Overdue' : entry.status === 'PARTIAL' ? 'Part paid' : 'Unpaid'

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={editing ? 'Edit debt' : entry.title}
      description={editing ? 'Something borrowed or lent.' : undefined}
      size={editing ? 'wide' : 'lg'}
    >
      {editing ? (
        <>
          <AddDebtForm trackerId={trackerId} entry={entry} onDone={() => setEditing(false)} onDelete={onDelete} />
          <PaymentsTable payments={entry.payments} onUndo={setUndoing} className="mt-4 border-t border-border pt-3" />
          {error && <Alert tone="error">{error}</Alert>}
        </>
      ) : (
        <div className="flex flex-col gap-4">
          {error && <Alert tone="error">{error}</Alert>}
          <dl className="flex flex-col">
            {entry.lenderName && entry.borrowerName && (
              <Row label="Between">
                <span className="inline-flex items-center gap-1.5 font-medium">{lentText(entry, user?.id)}</span>
              </Row>
            )}
            <Row label="Status">
              <Badge tone={entry.status === 'PAID' ? 'primary' : entry.overdue ? 'warning' : 'neutral'}>{status}</Badge>
            </Row>
            <Row label="Date">{dayLabel(entry.entryDate)}</Row>
            {entry.dueDate && (
              <Row label="Due">
                <span className={cn(entry.overdue && 'font-medium text-destructive')}>{dayLabel(entry.dueDate)}</span>
              </Row>
            )}
            {entry.totalAmount !== null && entry.totalAmount !== entry.amount && (
              <Row label="Total bill">
                <span className="tabular-nums">{formatPeso(entry.totalAmount)}</span>
              </Row>
            )}
            <Row label={entry.totalAmount !== null && entry.totalAmount !== entry.amount ? 'Owed' : 'Amount'}>
              <span className="tabular-nums">{formatPeso(entry.amount)}</span>
            </Row>
            <Row label="Paid">
              <span className="tabular-nums">{formatPeso(entry.amountPaid)}</span>
            </Row>
            <Row label="Left">
              <span className="text-lg font-bold tabular-nums">{formatPeso(entry.remaining)}</span>
            </Row>
            {entry.note && (
              <Row label="Note">
                <span className="break-words">{entry.note}</span>
              </Row>
            )}
          </dl>
          <PaymentsTable payments={entry.payments} />
          {canEdit && (
            <FormActions>
              {entry.remaining > 0 && (
                <>
                  <Button variant="outline" onClick={onPay}>
                    Add payment
                  </Button>
                  <Button variant="outline" onClick={() => run(() => payRemaining.mutateAsync(entry.id))} disabled={payRemaining.isPending}>
                    Mark paid
                  </Button>
                </>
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
        description="It stops counting, and the debt shows that amount owed again."
        confirmLabel="Undo payment"
        busy={voidPayment.isPending}
        onConfirm={async () => {
          if (undoing === null) return
          await run(() => voidPayment.mutateAsync({ entryId: entry.id, paymentId: undoing }))
          setUndoing(null)
        }}
      />
    </Modal>
  )
}
