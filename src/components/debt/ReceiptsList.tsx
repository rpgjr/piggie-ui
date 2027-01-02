import { useState } from 'react'
import { FiDownload, FiEye } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { Button } from '@/components/common/button'
import { Alert, Spinner } from '@/components/common/feedback'
import { Card } from '@/components/common/card'
import { useDebtReceipts } from '@/hooks/useDebts'
import type { DebtReceipt } from '@/types/debt'
import { dayLabel } from '@/utils/dates'
import { formatPeso } from '@/utils/money'
import { downloadReceiptPdf, receiptParties, viewReceiptPdf } from '@/utils/receiptPdf'

/** Buttons to view one receipt in the browser or save it as a PDF. */
export function ReceiptActions({ receipt, downloadLabel = 'PDF' }: { receipt: DebtReceipt; downloadLabel?: string }) {
  const [busy, setBusy] = useState<'view' | 'save' | null>(null)
  const [failed, setFailed] = useState(false)
  async function run(kind: 'view' | 'save') {
    setBusy(kind)
    setFailed(false)
    try {
      await (kind === 'view' ? viewReceiptPdf(receipt) : downloadReceiptPdf(receipt))
    } catch {
      setFailed(true)
    } finally {
      setBusy(null)
    }
  }
  return (
    <span className="flex flex-col items-end gap-1">
      <span className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={busy !== null} onClick={() => run('view')} aria-label={`View receipt ${receipt.receiptNo}`}>
          <FiEye aria-hidden size={16} /> {busy === 'view' ? 'Opening…' : 'View'}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy !== null}
          onClick={() => run('save')}
          aria-label={`Download receipt ${receipt.receiptNo} as a PDF`}
        >
          <FiDownload aria-hidden size={16} /> {busy === 'save' ? 'Making…' : downloadLabel}
        </Button>
      </span>
      {failed && <span className="text-xs text-destructive">Could not make the PDF.</span>}
    </span>
  )
}

/** The history of every settling up, newest first, each with its receipt to download. */
export function ReceiptsList({ trackerId }: { trackerId: number }) {
  const receipts = useDebtReceipts(trackerId)
  if (receipts.isPending) return <Spinner label="Loading receipts" />
  if (receipts.isError) return <Alert tone="error">Could not load the receipts.</Alert>
  if (receipts.data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
        No receipts yet. One is made each time you settle up.
      </p>
    )
  }
  return (
    <Card>
      <ul className="divide-y divide-border">
        {receipts.data.map((r) => (
          <li key={r.id} className="flex items-start justify-between gap-3 p-4">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2 font-semibold">
                {r.receiptNo}
                <Badge tone={r.kind === 'PAYMENT' ? 'primary' : 'neutral'}>{r.kind === 'PAYMENT' ? 'Paid' : 'Offset'}</Badge>
                {r.reversed && <Badge tone="warning">Reversed</Badge>}
              </span>
              <span className="text-sm text-muted-foreground">{receiptParties(r)}</span>
              <span className="text-xs text-muted-foreground">
                {dayLabel(r.paidOn)} · Settled by {r.recordedBy} · {r.lines.length} item{r.lines.length === 1 ? '' : 's'} settled
              </span>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <span className="text-lg font-bold tabular-nums">{formatPeso(r.amount)}</span>
              <ReceiptActions receipt={r} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
