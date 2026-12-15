import { useState } from 'react'
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi'
import { CardModal } from '@/components/budget/CardModal'
import { Badge } from '@/components/common/badge'
import { Button } from '@/components/common/button'
import { ConfirmModal } from '@/components/common/modal'
import { useAddCard, useCards, useRemoveCard, useUpdateCard } from '@/hooks/useCards'
import type { AccountType, Card } from '@/types/account'
import { formatPeso } from '@/utils/money'

const TYPE_LABEL: Record<AccountType, string> = { BANK: 'Debit card', EWALLET: 'E-wallet', CASH: 'Cash', CREDIT_CARD: 'Credit card' }

const iconButton =
  'flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring'

/** The cards and wallets, each with a balance. A card marked "count as income" adds its balance to this cutoff's money in. */
export function CardsCard({ trackerId, canEdit }: { trackerId: number; canEdit: boolean }) {
  const cards = useCards(trackerId)
  const add = useAddCard(trackerId)
  const update = useUpdateCard(trackerId)
  const remove = useRemoveCard(trackerId)
  const [editing, setEditing] = useState<Card | 'new' | null>(null)
  const [removing, setRemoving] = useState<Card | null>(null)
  const list = cards.data ?? []
  const total = list.reduce((t, c) => t + (c.type === 'CREDIT_CARD' ? 0 : c.balance), 0)

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-base font-semibold">Cards and wallets</h2>
          <p className="text-sm text-muted-foreground">Balances you keep track of</p>
        </div>
        <span className="text-lg font-bold tabular-nums">{formatPeso(total)}</span>
      </header>
      {list.length === 0 ? (
        <p className="border-t border-border px-4 py-4 text-sm text-muted-foreground">
          No cards yet. Add your debit cards and e-wallets to track their balances.
        </p>
      ) : (
        <ul>
          {list.map((c) => (
            <li key={c.id} className="flex items-center gap-2 border-t border-border py-1 pl-4 pr-2">
              <div className="flex min-w-0 flex-1 flex-col py-1.5">
                <span className="truncate font-medium">{c.name}</span>
                <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  {TYPE_LABEL[c.type]}
                  {c.includeInBalance && <Badge tone="primary">In balance</Badge>}
                  {c.includeInBudget && <Badge tone="info">In budget</Badge>}
                </span>
              </div>
              <span className="tabular-nums">{c.type === 'CREDIT_CARD' ? `${formatPeso(c.creditLimit ?? 0)} limit` : formatPeso(c.balance)}</span>
              {canEdit && (
                <>
                  <button type="button" aria-label={`Edit ${c.name}`} className={iconButton} onClick={() => setEditing(c)}>
                    <FiEdit2 aria-hidden size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${c.name}`}
                    className={`${iconButton} hover:text-destructive`}
                    onClick={() => setRemoving(c)}
                  >
                    <FiTrash2 aria-hidden size={18} />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <div className="border-t border-border p-2">
          <Button variant="ghost" className="w-full justify-start text-primary" onClick={() => setEditing('new')}>
            <FiPlus aria-hidden size={18} /> Add card
          </Button>
        </div>
      )}
      {editing && (
        <CardModal
          card={editing === 'new' ? null : editing}
          busy={add.isPending || update.isPending}
          onSave={(input) => (editing === 'new' ? add.mutateAsync(input) : update.mutateAsync({ cardId: editing.id, input }))}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmModal
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.name ?? 'card'}?`}
        description="The card and its balance stop showing. Money in that was already received is not changed."
        confirmLabel="Remove"
        busy={remove.isPending}
        onConfirm={async () => {
          if (removing) await remove.mutateAsync(removing.id)
          setRemoving(null)
        }}
      />
    </section>
  )
}
