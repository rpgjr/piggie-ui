import { useState } from 'react'
import { FiCheck } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { AddFab } from '@/components/common/button'
import { Card } from '@/components/common/card'
import { Alert, ProgressBar, Spinner } from '@/components/common/feedback'
import { ConfirmModal } from '@/components/common/modal'
import { ReceiptsList } from '@/components/debt/ReceiptsList'
import { SettleModal } from '@/components/debt/SettleModal'
import { Button } from '@/components/common/button'
import { useAuth } from '@/hooks/useAuth'
import { lentText } from '@/utils/debtWords'
import { netsOf } from '@/utils/debtNet'
import { DebtDetails } from '@/components/debt/DebtDetails'
import { AddDebtModal, PaymentModal } from '@/components/debt/DebtFormModals'
import { useDebtReceipts, useDebts, useRemoveDebt } from '@/hooks/useDebts'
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
  const { user } = useAuth()
  const remove = useRemoveDebt(tracker.id)
  const [adding, setAdding] = useState(false)
  const [tab, setTab] = useState<'OPEN' | 'SETTLED' | 'RECEIPTS'>('OPEN')
  const receipts = useDebtReceipts(tracker.id)
  const [settling, setSettling] = useState(false)
  const [paying, setPaying] = useState<DebtEntry | null>(null)
  const [openId, setOpen] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<DebtEntry | null>(null)
  const [error, setError] = useState<string | null>(null)
  const opened = debts.data?.entries.find((x) => x.id === openId) ?? null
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
  const shared = tracker.scope === 'SHARED'
  const heading = tracker.debtDirection === 'I_OWE' ? `What you owe ${who}` : `What ${who} owes you`
  // Paid debts move to their own tab, so the first view is only what is still owed.
  const openEntries = entries.filter((e) => e.status !== 'PAID')
  const settledEntries = entries.filter((e) => e.status === 'PAID')
  const listed = tab === 'OPEN' ? openEntries : tab === 'SETTLED' ? settledEntries : []
  const days = [...new Set(listed.map((e) => e.entryDate))].sort().reverse()
  const nets = netsOf(openEntries, user?.id ?? 0)
  const pct = summary.total === 0 ? 0 : (summary.paid / summary.total) * 100

  return (
    <div className="flex flex-col gap-6 pb-20">
      {shared && (
        <div className="grid grid-cols-2 gap-3">
          <Card className="flex flex-col gap-1 p-4">
            <span className="text-sm font-medium text-muted-foreground">You are owed</span>
            <span className="text-2xl font-bold tabular-nums text-primary">{formatPeso(summary.owedToMe)}</span>
          </Card>
          <Card className="flex flex-col gap-1 p-4">
            <span className="text-sm font-medium text-muted-foreground">You owe</span>
            <span className="text-2xl font-bold tabular-nums">{formatPeso(summary.iOwe)}</span>
          </Card>
        </div>
      )}
      {shared ? (
        <Card className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">Net balance</h2>
            {summary.overdueCount > 0 && <Badge tone="warning">{summary.overdueCount} overdue</Badge>}
          </div>
          {nets.length === 0 ? (
            <p className="text-3xl font-bold text-primary">All even</p>
          ) : (
            nets.map((n) => (
              <p
                key={n.userId}
                className={cn('flex flex-wrap items-baseline justify-between gap-x-3 text-2xl font-bold sm:text-3xl', n.amount > 0 && 'text-primary')}
              >
                <span>{n.amount === 0 ? `Even with ${n.name}` : n.amount < 0 ? `I owe ${n.name}` : `${n.name} owes me`}</span>
                {n.amount !== 0 && <span className="tabular-nums">{formatPeso(Math.abs(n.amount))}</span>}
              </p>
            ))
          )}
        </Card>
      ) : (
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
      )}

      {canEdit && <AddFab label="Add a debt" onClick={() => setAdding(true)} />}
      {error && <Alert tone="error">{error}</Alert>}

      <div className="flex items-end justify-between gap-3 border-b border-border">
        <div role="group" aria-label="Show debts" className="flex gap-6">
          {(
            [
              ['OPEN', 'Unsettled', openEntries.length],
              ['SETTLED', 'Settled', settledEntries.length],
              ['RECEIPTS', 'Receipts', receipts.data?.length ?? 0],
            ] as const
          ).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                '-mb-px min-h-11 border-b-2 px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring',
                tab === value ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {label} <span className="font-normal">({count})</span>
            </button>
          ))}
        </div>
        {canEdit && tab === 'OPEN' && openEntries.length > 0 && (
          <Button className="mb-2 shrink-0" onClick={() => setSettling(true)}>
            <FiCheck aria-hidden size={16} /> Settle up
          </Button>
        )}
      </div>

      {tab === 'RECEIPTS' ? (
        <ReceiptsList trackerId={tracker.id} />
      ) : listed.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
          {entries.length === 0 ? 'No debts recorded yet.' : tab === 'OPEN' ? 'Everything is settled.' : 'Nothing settled yet.'}
        </p>
      ) : (
        <div className="flex flex-col gap-5">
          {days.map((day) => {
            const rows = listed.filter((e) => e.entryDate === day)
            return (
              <section key={day} aria-labelledby={`debt-day-${day}`} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2 px-1">
                  <h3 id={`debt-day-${day}`} className="text-sm font-semibold">
                    {dayLabel(day)}
                  </h3>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {formatPeso(rows.reduce((t, e) => t + e.amount, 0))} {tab === 'OPEN' ? 'lent' : 'settled'}
                  </span>
                </div>
                <Card>
                  <ul className="divide-y divide-border">
                    {rows.map((e) => (
                      <li key={e.id}>
                        <button
                          type="button"
                          onClick={() => setOpen(e.id)}
                          aria-label={`${e.title}, ${formatPeso(e.remaining)} left. Open details`}
                          className={cn(
                            'flex w-full flex-col gap-3 border-l-4 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                            // Green when you lent it and are owed. Orange when you borrowed it and owe.
                            e.lenderId === user?.id ? 'border-l-primary' : e.borrowerId === user?.id ? 'border-l-amber-500' : 'border-l-transparent',
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 flex-col gap-1">
                              <span className="break-words text-base font-semibold leading-tight">{e.title}</span>
                              <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-muted-foreground">
                                {e.lenderName && e.borrowerName && (
                                  <span
                                    className={cn(
                                      'font-medium',
                                      e.lenderId === user?.id ? 'text-primary' : e.borrowerId === user?.id ? 'text-amber-500' : 'text-foreground',
                                    )}
                                  >
                                    {lentText(e, user?.id)}
                                  </span>
                                )}
                                {e.totalAmount !== null && e.totalAmount !== e.amount && <span>· of {formatPeso(e.totalAmount)} bill</span>}
                                {e.dueDate && (
                                  <span className={cn(e.overdue && 'font-medium text-destructive')}>
                                    {e.lenderName && '· '}due {dayLabel(e.dueDate)}
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <span className={cn('text-lg font-bold leading-tight tabular-nums', e.remaining === 0 && 'text-primary')}>
                                {e.remaining === 0 ? formatPeso(e.amount) : formatPeso(e.remaining)}
                              </span>
                              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                {e.remaining > 0 && 'left'}
                                {statusBadge(e)}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <ProgressBar
                              value={(e.amountPaid / e.amount) * 100}
                              tone={e.overdue ? 'destructive' : 'primary'}
                              label={`${e.title} paid`}
                            />
                            <p className="text-xs tabular-nums text-muted-foreground">
                              {formatPeso(e.amountPaid)} paid of {formatPeso(e.amount)}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </Card>
              </section>
            )
          })}
        </div>
      )}

      <AddDebtModal trackerId={tracker.id} open={adding} onOpenChange={setAdding} />
      {opened && (
        <DebtDetails
          key={opened.id}
          trackerId={tracker.id}
          entry={opened}
          canEdit={canEdit}
          onClose={() => setOpen(null)}
          onPay={() => {
            setPaying(opened)
            setOpen(null)
          }}
          onDelete={() => {
            setDeleting(opened)
            setOpen(null)
          }}
        />
      )}
      {settling && <SettleModal trackerId={tracker.id} open={openEntries} onClose={() => setSettling(false)} />}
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
