import { FormActions } from '@/components/common/form'
import { FiFlag } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { Button } from '@/components/common/button'
import type { Transaction } from '@/types/transaction'
import { prettyDate } from '@/utils/dates'
import { payerOf, statusOf, typeOf } from '@/utils/entryDisplay'
import { formatPeso } from '@/utils/money'
import { cn } from '@/utils/cn'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-b-0">
      <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right text-[15px] font-medium">{children}</dd>
    </div>
  )
}

/** One entry, read only. Nothing here can be changed by accident: Edit opens the form. */
export function EntryDetails({
  entry,
  shared,
  canEdit,
  onEdit,
  onClose,
}: {
  entry: Transaction
  shared: boolean
  canEdit: boolean
  onEdit: () => void
  onClose: () => void
}) {
  const income = entry.type === 'INCOME'
  const type = typeOf(entry)
  const status = statusOf(entry)
  return (
    <div className="flex flex-col gap-4">
      <p className={cn('text-3xl font-bold tabular-nums', income && 'text-primary')}>
        {income ? '+' : '-'}
        {formatPeso(entry.amount)}
      </p>
      <dl className="flex flex-col">
        <Row label="Date">{prettyDate(entry.txnDate)}</Row>
        <Row label="Type">{income ? 'Money in' : 'Expense'}</Row>
        <Row label={income ? 'Money in from' : 'Budget item'}>{entry.categoryName ?? '-'}</Row>
        {!income && (
          <Row label="Need or want">
            <Badge tone={type.tone}>{type.label}</Badge>
          </Row>
        )}
        {!income && (
          <Row label="Bad choice">
            {entry.badChoice ? (
              <Badge tone="warning" className="inline-flex items-center gap-1">
                <FiFlag aria-hidden size={12} /> Yes
              </Badge>
            ) : (
              'No'
            )}
          </Row>
        )}
        {!income && !shared && <Row label="Paid with">{entry.paidWithName ?? 'Cash'}</Row>}
        {shared && <Row label="Paid by">{payerOf(entry)}</Row>}
        {shared && (
          <Row label="Status">
            <span className="flex flex-col items-end gap-0.5">
              <Badge tone={status.tone}>{status.label}</Badge>
              {status.sub && <span className="text-sm font-normal text-muted-foreground">{status.sub}</span>}
            </span>
          </Row>
        )}
        <Row label="Added by">{entry.createdByName}</Row>
        {income && entry.description && <Row label="Note">{entry.description}</Row>}
        {entry.note && <Row label="Details">{entry.note}</Row>}
      </dl>
      <FormActions>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
        {canEdit && <Button onClick={onEdit}>Edit</Button>}
      </FormActions>
    </div>
  )
}
