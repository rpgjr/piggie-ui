import { useRef, useState } from 'react'
import { FiPlus, FiTrash2, FiX } from 'react-icons/fi'
import { Button } from '@/components/common/button'
import { Input, MoneyInput } from '@/components/common/input'
import { parseAmount } from '@/utils/budgetTotals'
import type { DraftItem } from '@/utils/budgetDraft'
import { formatPeso } from '@/utils/money'
import type { PeriodSection } from '@/types/budget'

const KIND_LABEL: Record<string, string> = {
  INCOME: 'Money in',
  SAVINGS: 'Set aside',
  EXPENSE: 'Money out',
  ALLOWANCE: 'Money out',
  CUSTOM: 'Money out',
}

const iconButton =
  'flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring'

interface BudgetSectionCardProps {
  /** A monthly budget says month where a per-cutoff one says cutoff. */
  monthly?: boolean
  section: PeriodSection
  /** This section's items as they are on screen. Nothing here is saved until Save budget. */
  items: DraftItem[]
  canEdit: boolean
  total: number
  onAmount: (key: string, text: string) => void
  onName: (key: string, text: string) => void
  onAddItem: (sectionId: number, name: string, amount: string) => void
  onRemoveItem: (key: string) => void
  onRemoveSection: (sectionId: number, name: string) => void
}

/** The new-item row. Enter adds it to the list, Escape closes it, and the name field is focused when it opens. */
function AddItemRow({ onAdd, onClose }: { onAdd: (name: string, amount: string) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  function submit() {
    if (!name.trim()) return setError('Enter a name for the item.')
    if (parseAmount(amount) === null) return setError('Enter an amount like 5000 or 5000.50.')
    setError(null)
    onAdd(name.trim(), amount.trim() === '' ? '0' : amount.trim())
    setName('')
    setAmount('')
    nameRef.current?.focus()
  }

  // Enter adds the item unless an input method (Korean, Japanese, Chinese) is using it to confirm text.
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') return onClose()
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
    e.preventDefault()
    if (!e.repeat) submit()
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border bg-muted/40 px-4 py-3" onKeyDown={onKeyDown}>
      <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-2">
        <Input
          ref={nameRef}
          autoFocus
          autoComplete="off"
          placeholder="Item name"
          aria-label="New item name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <MoneyInput aria-label="New item amount" placeholder="0.00" value={amount} onChange={setAmount} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Done
        </Button>
        <Button onClick={submit}>Add item</Button>
      </div>
    </div>
  )
}

/** One section of this cutoff's budget: a header with its total, one row per item, and a way to add another. */
export function BudgetSectionCard({
  monthly = false,
  section,
  items,
  canEdit,
  total,
  onAmount,
  onName,
  onAddItem,
  onRemoveItem,
  onRemoveSection,
}: BudgetSectionCardProps) {
  const [adding, setAdding] = useState(false)

  return (
    <section aria-labelledby={`section-${section.id}`} className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
      <header className="flex items-center gap-2 border-b border-border py-1 pl-4 pr-1">
        <div className="flex min-w-0 flex-1 flex-col py-1">
          <h3 id={`section-${section.id}`} className="truncate text-base font-semibold leading-tight">
            {section.name}
          </h3>
          <span className="text-xs text-muted-foreground">{KIND_LABEL[section.kind]}</span>
        </div>
        <span className="pr-2 text-base font-semibold tabular-nums">{formatPeso(total)}</span>
        {canEdit && (
          <button
            type="button"
            aria-label={`Remove section ${section.name}`}
            title="Remove section"
            className={iconButton}
            onClick={() => onRemoveSection(section.id, section.name)}
          >
            <FiTrash2 aria-hidden size={18} />
          </button>
        )}
      </header>

      {section.kind === 'INCOME' ? (
        <ul className="divide-y divide-border">
          {section.lines.map((line) => (
            <li key={line.name} className="flex min-h-11 items-center justify-between gap-2 px-4 py-2 text-[15px]">
              <span className={line.planned > 0 ? '' : 'text-muted-foreground'}>{line.name}</span>
              <span className={`tabular-nums ${line.planned > 0 ? 'font-medium' : 'text-muted-foreground'}`}>{formatPeso(line.planned)}</span>
            </li>
          ))}
          <li className="px-4 py-2 text-xs text-muted-foreground">Not budgeted. This is what was received, logged in the expense tracker.</li>
        </ul>
      ) : items.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">No items in this {monthly ? 'month' : 'cutoff'} yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.key} className="flex items-center gap-2 py-1 pl-4 pr-1">
              <Input
                aria-label={`Name of ${item.name || 'item'}`}
                className="min-w-0 flex-1 border-transparent bg-transparent px-2 text-[15px] hover:border-border focus:bg-card"
                autoComplete="off"
                disabled={!canEdit}
                invalid={item.name.trim() === ''}
                value={item.name}
                onChange={(e) => onName(item.key, e.target.value)}
              />
              <MoneyInput
                id={`item-${item.key}`}
                className="w-36 shrink-0"
                disabled={!canEdit}
                invalid={parseAmount(item.amount) === null}
                value={item.amount}
                onChange={(v) => onAmount(item.key, v)}
              />
              {canEdit ? (
                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  title="Remove item"
                  className={iconButton}
                  onClick={() => onRemoveItem(item.key)}
                >
                  <FiX aria-hidden size={18} />
                </button>
              ) : (
                <span className="w-3" />
              )}
            </li>
          ))}
        </ul>
      )}

      {canEdit &&
        section.kind !== 'INCOME' &&
        (adding ? (
          <AddItemRow onAdd={(name, amount) => onAddItem(section.id, name, amount)} onClose={() => setAdding(false)} />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex min-h-11 w-full items-center gap-2 border-t border-border px-4 text-sm font-medium text-primary hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
          >
            <FiPlus aria-hidden size={18} /> Add item
          </button>
        ))}
    </section>
  )
}
