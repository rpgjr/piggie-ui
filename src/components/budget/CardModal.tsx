import { useState } from 'react'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormActions, FormField, FormSection } from '@/components/common/form'
import { Input, MoneyInput } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { Select, type SelectOption } from '@/components/common/select'
import { ApiError } from '@/services/api'
import type { AccountType, Card, CardInput } from '@/types/account'
import { parseAmount } from '@/utils/budgetTotals'

const TYPES: SelectOption<AccountType>[] = [
  { value: 'BANK', label: 'Debit card or bank' },
  { value: 'EWALLET', label: 'E-wallet' },
  { value: 'CASH', label: 'Cash' },
  { value: 'CREDIT_CARD', label: 'Credit card' },
]

interface CardModalProps {
  card: Card | null
  busy: boolean
  onSave: (input: CardInput) => Promise<unknown>
  onClose: () => void
}

/** Add a card or wallet, or change one. The balance is typed in by hand and kept up to date by the person. */
export function CardModal({ card, busy, onSave, onClose }: CardModalProps) {
  const [name, setName] = useState(card?.name ?? '')
  const [type, setType] = useState<AccountType>(card?.type ?? 'BANK')
  const [balance, setBalance] = useState(card ? String(card.balance) : '')
  const [inBalance, setInBalance] = useState(card?.includeInBalance ?? false)
  const [inBudget, setInBudget] = useState(card?.includeInBudget ?? false)
  const [limit, setLimit] = useState(card?.creditLimit ? String(card.creditLimit) : '')
  const [target, setTarget] = useState(String(card?.creditTargetPercent ?? 30))
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const amount = balance.trim() === '' ? 0 : parseAmount(balance)
    const credit = type === 'CREDIT_CARD'
    const limitAmount = parseAmount(limit)
    const percent = Number(target)
    if (!name.trim()) return setError('Enter a name for the card.')
    if (credit && (limitAmount === null || limitAmount <= 0)) return setError('Enter the credit limit, like 50000.')
    if (credit && (!/^\d+(\.\d{1,2})?$/.test(target.trim()) || percent < 0.01 || percent > 100))
      return setError('Enter a percent from 0.01 to 100, like 7.69.')
    if (!credit && amount === null) return setError('Enter a balance like 5000 or 5000.50.')
    setError(null)
    try {
      await onSave(
        credit
          ? {
              name: name.trim(),
              type,
              balance: 0,
              includeInBalance: false,
              includeInBudget: false,
              creditLimit: limitAmount!,
              creditTargetPercent: percent,
            }
          : { name: name.trim(), type, balance: amount!, includeInBalance: inBalance, includeInBudget: inBalance && inBudget },
      )
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the card.')
    }
  }

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={card ? 'Edit card' : 'Add a card'}
      description="A debit card, credit card, e-wallet or cash you keep track of."
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {error && <Alert tone="error">{error}</Alert>}
        <FormSection title="The card">
          <FormField label="Name" required>
            <Input autoFocus autoComplete="off" placeholder="BPI debit, GCash" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="Type">
            <Select value={type} onValueChange={setType} options={TYPES} />
          </FormField>
        </FormSection>
        {type === 'CREDIT_CARD' ? (
          <FormSection title="Credit limit">
            <FormField label="Credit limit" required>
              <MoneyInput placeholder="0.00" value={limit} onChange={setLimit} />
            </FormField>
            <FormField label="Keep usage under (%)" hint="You are told how much of this share of the limit is left. 30 is a common target.">
              <Input inputMode="decimal" autoComplete="off" value={target} onChange={(e) => setTarget(e.target.value)} />
            </FormField>
          </FormSection>
        ) : (
          <FormSection title="Balance">
            <FormField label="Balance now">
              <MoneyInput placeholder="0.00" value={balance} onChange={setBalance} />
            </FormField>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
                checked={inBalance}
                onChange={(e) => setInBalance(e.target.checked)}
              />
              <span className="flex flex-col text-sm">
                <span className="font-medium">Include this amount as balance</span>
                <span className="text-muted-foreground">Adds it to the Balance of the expense tracker, shown apart from income.</span>
              </span>
            </label>
            {inBalance && (
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
                  checked={inBudget}
                  onChange={(e) => setInBudget(e.target.checked)}
                />
                <span className="flex flex-col text-sm">
                  <span className="font-medium">Include this balance in the budget</span>
                  <span className="text-muted-foreground">Shows it in the budget summary, next to the excess.</span>
                </span>
              </label>
            )}
          </FormSection>
        )}
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </Button>
        </FormActions>
      </form>
    </Modal>
  )
}
