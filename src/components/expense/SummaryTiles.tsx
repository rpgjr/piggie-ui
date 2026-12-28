import { useState } from 'react'
import { FiInfo } from 'react-icons/fi'
import { Card } from '@/components/common/card'
import { Modal } from '@/components/common/modal'
import { formatPeso } from '@/utils/money'
import { cn } from '@/utils/cn'
import type { Summary } from '@/types/transaction'

interface Line {
  label: string
  value: number
}

interface Group {
  title?: string
  lines: Line[]
}

interface Tile {
  label: string
  value: number
  tone: string
  /** What the value is made of. A tile that has this opens it in a modal when it is clicked. */
  groups?: Group[]
  /** The label of the closing line in the modal. */
  totalLabel?: string
}

/** What a tile's value is made of, in a modal so the tile keeps its height. */
function BreakdownModal({ tile, onClose }: { tile: Tile; onClose: () => void }) {
  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={tile.label} description="What this amount is made of.">
      <div className="flex flex-col gap-5">
        {tile.groups?.map((g, i) => (
          <section key={g.title ?? i} className="flex flex-col">
            {g.title && <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{g.title}</h3>}
            <dl className="flex flex-col">
              {g.lines.map((b) => (
                <div key={b.label} className="flex items-baseline justify-between gap-3 border-b border-border py-3 last:border-b-0">
                  <dt className="min-w-0 truncate text-muted-foreground">{b.label}</dt>
                  <dd className="tabular-nums">{formatPeso(b.value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
          <span className="font-semibold">{tile.totalLabel ?? tile.label}</span>
          <span className="text-xl font-bold tabular-nums">{formatPeso(tile.value)}</span>
        </div>
      </div>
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
      totalLabel: 'Current balance',
      groups: [
        {
          lines: [
            { label: 'Carried over', value: summary.carryover },
            { label: 'Money in', value: summary.income },
            ...cards.map((c) => ({ label: `Balance from ${c.name}`, value: c.balance })),
            { label: 'Less expenses', value: lessExpenses },
          ],
        },
      ],
    },
    ...(summary.owedToMembers > 0 ? [{ label: 'Owed to members', value: summary.owedToMembers, tone: 'text-amber-700 dark:text-amber-300' }] : []),
  ]
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
      {tiles.map((t) => (
        <Card
          key={t.label}
          className={cn(
            'relative flex min-w-0 flex-wrap items-baseline justify-between gap-2 p-4 sm:flex-col sm:items-start sm:flex-nowrap',
            t.groups && 'transition-colors hover:bg-muted/60',
          )}
        >
          <dt className="text-sm font-medium text-muted-foreground">
            {t.groups ? (
              <button
                type="button"
                onClick={() => setDetail(t)}
                aria-label={`${t.label} breakdown`}
                className="inline-flex items-center gap-1.5 rounded-lg after:absolute after:inset-0 after:rounded-xl after:content-[''] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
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
      {detail && <BreakdownModal tile={detail} onClose={() => setDetail(null)} />}
    </dl>
  )
}
