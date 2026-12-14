import { useState } from 'react'
import { FiCheck, FiEdit2, FiPlus, FiX } from 'react-icons/fi'
import { Button } from '@/components/common/button'
import { Input } from '@/components/common/input'
import { Select, type SelectOption } from '@/components/common/select'
import { useAddTile, useCards, useRemoveTile, useRenameTile, useTiles } from '@/hooks/useCards'
import type { BudgetTotals } from '@/types/budget'
import type { Card, Tile } from '@/types/account'
import { cn } from '@/utils/cn'
import { formatPeso } from '@/utils/money'

interface ShownTile {
  key: string
  label: string
  value: number
  hint: string
  tone?: string
  /** Set on the tiles a person added. The four fixed tiles have none. */
  tile?: Tile
}

function describe(tile: Tile, totals: BudgetTotals, cards: Card[]): ShownTile {
  const base = { key: `t${tile.id}`, tile }
  if (tile.type === 'ALLOWANCE') return { ...base, label: tile.label ?? 'Allowance', value: totals.allowance, hint: 'planned' }
  if (tile.type === 'ALL_CARDS_BALANCE')
    return { ...base, label: tile.label ?? 'All cards', value: cards.reduce((t, c) => t + c.balance, 0), hint: `${cards.length} cards` }
  const card = cards.find((c) => c.id === tile.accountId)
  return { ...base, label: tile.label ?? card?.name ?? 'Card', value: card?.balance ?? 0, hint: card ? 'balance' : 'card removed' }
}

/**
 * The summary tiles. Income, savings, expenses and excess are always shown and cannot be removed. A person can add more
 * (allowance, one card, every card), rename them and take them off again. They show on every month and cutoff.
 */
export function BudgetTiles({ trackerId, totals }: { trackerId: number; totals: BudgetTotals }) {
  const tiles = useTiles(trackerId)
  const cards = useCards(trackerId)
  const add = useAddTile(trackerId)
  const rename = useRenameTile(trackerId)
  const remove = useRemoveTile(trackerId)
  const [editing, setEditing] = useState(false)
  const [pick, setPick] = useState('')

  const cardList = cards.data ?? []
  const fixed: ShownTile[] = [
    { key: 'income', label: 'Income', value: totals.income, hint: 'received' },
    { key: 'savings', label: 'Savings', value: totals.savings, hint: 'planned' },
    { key: 'expenses', label: 'Expenses', value: totals.expenses, hint: 'planned' },
    { key: 'excess', label: 'Excess', value: totals.excess, hint: 'income – planned', tone: totals.excess < 0 ? 'text-destructive' : 'text-primary' },
  ]
  const extra = (tiles.data ?? []).map((t) => describe(t, totals, cardList))
  const has = (type: Tile['type'], accountId?: number) =>
    (tiles.data ?? []).some((t) => t.type === type && (accountId === undefined || t.accountId === accountId))
  const options: SelectOption[] = [
    ...(has('ALLOWANCE') ? [] : [{ value: 'ALLOWANCE', label: 'Allowance' }]),
    ...(has('ALL_CARDS_BALANCE') ? [] : [{ value: 'ALL_CARDS_BALANCE', label: 'All cards balance' }]),
    ...cardList.filter((c) => !has('CARD_BALANCE', c.id)).map((c) => ({ value: `card:${c.id}`, label: c.name, hint: 'Card balance' })),
  ]

  async function addPicked() {
    if (!pick) return
    if (pick.startsWith('card:')) await add.mutateAsync({ type: 'CARD_BALANCE', accountId: Number(pick.slice(5)) })
    else await add.mutateAsync({ type: pick as Tile['type'] })
    setPick('')
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setEditing((v) => !v)} aria-pressed={editing}>
          {editing ? <FiCheck aria-hidden size={16} /> : <FiEdit2 aria-hidden size={16} />} {editing ? 'Done' : 'Customize tiles'}
        </Button>
        {!editing && <span className="text-sm text-muted-foreground">Tiles apply to every month and cutoff</span>}
        {editing && options.length > 0 && (
          <>
            <Select className="w-48" value={pick} onValueChange={setPick} options={options} placeholder="Choose a tile" aria-label="Tile to add" />
            <Button size="sm" onClick={addPicked} disabled={!pick || add.isPending}>
              <FiPlus aria-hidden size={16} /> Add tile
            </Button>
          </>
        )}
        {editing && (
          <span className="text-sm text-muted-foreground">Income, savings, expenses and excess stay. Rename or remove the ones you added.</span>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
        {[...fixed, ...extra].map((t) => (
          <div
            key={t.key}
            className={cn(
              'relative flex min-w-0 flex-col gap-0.5 rounded-xl border bg-card p-3 text-card-foreground sm:p-4',
              editing && t.tile ? 'border-dashed border-primary/50' : 'border-border',
            )}
          >
            {editing && t.tile ? (
              <TileName label={t.tile.label ?? t.label} onSave={(label) => rename.mutateAsync({ tileId: t.tile!.id, label })} />
            ) : (
              <dt className="truncate text-sm font-medium text-muted-foreground">{t.label}</dt>
            )}
            <dd className={cn('truncate text-xl font-bold tabular-nums sm:text-2xl', t.tone)}>{formatPeso(t.value)}</dd>
            <dd className="truncate text-xs text-muted-foreground sm:text-sm">{t.hint}</dd>
            {editing && t.tile && (
              <button
                type="button"
                aria-label={`Remove ${t.label} tile`}
                className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-lg text-destructive hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                onClick={() => remove.mutate(t.tile!.id)}
              >
                <FiX aria-hidden size={18} />
              </button>
            )}
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Renames on blur, so nothing is lost by tapping away. */
function TileName({ label, onSave }: { label: string; onSave: (label: string) => Promise<unknown> }) {
  const [text, setText] = useState(label)
  return (
    <Input
      aria-label="Tile name"
      className="h-9 w-[calc(100%-2.75rem)] px-2 text-sm"
      value={text}
      maxLength={60}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => text.trim() !== label && onSave(text)}
    />
  )
}
