import { useState } from 'react'
import { FiInfo } from 'react-icons/fi'
import { Card } from '@/components/common/card'
import { Modal } from '@/components/common/modal'
import { formatPeso } from '@/utils/money'
import { cn } from '@/utils/cn'
import type { Summary } from '@/types/transaction'

interface Tile {
  label: string
  value: number
  tone: string
  /** Lines that add up to the value. */
  breakdown?: { label: string; value: number }[]
}

/** What a tile's value is made of, in a modal so the tile keeps its height. */
function BreakdownModal({
  title,
  total,
  lines,
  onClose,
}: {
  title: string
  total: number
  lines: { label: string; value: number }[]
  onClose: () => void
}) {
  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={title} description="What this amount is made of.">
      <dl className="flex flex-col">
        {lines.map((b) => (
          <div key={b.label} className="flex items-baseline justify-between gap-3 border-b border-border py-3">
            <dt className="min-w-0 truncate text-muted-foreground">{b.label}</dt>
            <dd className="tabular-nums">{formatPeso(b.value)}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 pt-3">
          <dt className="font-semibold">Current balance</dt>
          <dd className="text-xl font-bold tabular-nums">{formatPeso(total)}</dd>
        </div>
      </dl>
    </Modal>
  )
}

export function SummaryTiles({ summary }: { summary: Summary }) {
  const [detail, setDetail] = useState<Tile | null>(null)
  const cards = summary.cards ?? []
  const cardTotal = cards.reduce((t, c) => t + c.balance, 0)
  const fromIncome = summary.carryover + summary.income
  // What the balance lost to spending, so the lines add up: the part paid from the pool, not what members paid themselves.
  const lessExpenses = summary.balance - cardTotal - fromIncome
  const tiles: Tile[] = [
    { label: 'Money in', value: summary.income, tone: 'text-primary' },
    { label: 'Spent', value: summary.expense, tone: '' },
    {
      label: 'Balance',
      value: summary.balance,
      tone: summary.balance < 0 ? 'text-destructive' : '',
      breakdown:
        cards.length === 0
          ? undefined
          : [
              { label: 'Balance from income', value: fromIncome },
              ...cards.map((c) => ({ label: `Balance from ${c.name}`, value: c.balance })),
              { label: 'Less expenses', value: lessExpenses },
            ],
    },
    ...(summary.owedToMembers > 0 ? [{ label: 'Owed to members', value: summary.owedToMembers, tone: 'text-amber-700 dark:text-amber-300' }] : []),
  ]
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
      {tiles.map((t) => (
        <Card
          key={t.label}
          className={cn('flex min-w-0 flex-wrap items-baseline justify-between gap-2 p-4 sm:flex-col sm:items-start sm:flex-nowrap')}
        >
          <dt className="text-sm font-medium text-muted-foreground">
            {t.breakdown ? (
              <button
                type="button"
                onClick={() => setDetail(t)}
                aria-label={`${t.label} breakdown`}
                className="relative inline-flex items-center gap-1.5 rounded-lg after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                {t.label}
                <FiInfo aria-hidden size={14} />
              </button>
            ) : (
              t.label
            )}
          </dt>
          <dd className="flex min-w-0 flex-col sm:items-start">
            <span className={cn('truncate text-2xl font-bold tabular-nums', t.tone)}>{formatPeso(t.value)}</span>
          </dd>
        </Card>
      ))}
      {detail?.breakdown && <BreakdownModal title={detail.label} total={detail.value} lines={detail.breakdown} onClose={() => setDetail(null)} />}
    </dl>
  )
}
