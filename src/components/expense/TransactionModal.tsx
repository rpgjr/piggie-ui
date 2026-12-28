import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormActions, FormField, FormSection } from '@/components/common/form'
import { FormDatePicker, Input } from '@/components/common/input'
import { ConfirmModal, Modal } from '@/components/common/modal'
import { FormSelect, type SelectOption } from '@/components/common/select'
import { useAddTransaction, useUndoReimbursement, useCategories, useDeleteTransaction, useEditTransaction } from '@/hooks/useTransactions'
import { useCards } from '@/hooks/useCards'
import { useMembers } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import type { Transaction, TransactionInput } from '@/types/transaction'
import { EntryDetails } from '@/components/expense/EntryDetails'
import { addDays, prettyDate, today } from '@/utils/dates'
import { MONEY_IN_SOURCES } from '@/constants/moneyIn'
import { applyApiError } from '@/utils/formErrors'

/** The Paid by choice for the shared pool. A select cannot hold an empty value. */
const POOL = 'pool'
/** The Paid with choice for cash. A select cannot hold an empty value. */
const CASH = 'cash'

const schema = z
  .object({
    type: z.enum(['EXPENSE', 'INCOME']),
    amount: z
      .string()
      .trim()
      .regex(/^\d{1,12}(\.\d{1,2})?$/, 'Enter an amount like 150 or 150.50')
      .refine((v) => Number(v) > 0, 'Enter an amount above zero'),
    txnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
    description: z.string().trim().max(255, 'Use at most 255 characters'),
    category: z.string(),
    source: z.string(),
    paidBy: z.string(),
    paidWith: z.string(),
    spendType: z.enum(['NONE', 'NEED', 'WANT']),
    badChoice: z.boolean(),
  })
  // Money out needs a name and a budget item. Money in needs a source and nothing else.
  .superRefine((v, ctx) => {
    if (v.type === 'EXPENSE' && v.description === '') ctx.addIssue({ code: 'custom', path: ['description'], message: 'Enter what this was' })
    if (v.type === 'EXPENSE' && v.category === '') ctx.addIssue({ code: 'custom', path: ['category'], message: 'Choose a budget item' })
    if (v.type === 'INCOME' && v.source === '') ctx.addIssue({ code: 'custom', path: ['source'], message: 'Choose where it came from' })
  })
type Values = z.infer<typeof schema>

/** How far ahead of today an entry can be dated. Any earlier day of the cutoff is fine. */
const DAYS_AHEAD = 7

/** The days that can be picked: from the start of the cutoff, to 7 days from today or the end of the cutoff, whichever is sooner. */
function allowedDays(range?: { from: string; to: string }) {
  const latest = addDays(today(), DAYS_AHEAD)
  return { min: range?.from, max: range && range.to < latest ? range.to : latest }
}

/** Today, or the nearest allowed day when today is outside the allowed days. */
function clamp(day: string, allowed: { min?: string; max?: string }) {
  if (allowed.min && day < allowed.min) return allowed.min
  if (allowed.max && day > allowed.max) return allowed.max
  return day
}

const TYPE_OPTIONS: SelectOption[] = [
  { value: 'EXPENSE', label: 'Expense', hint: 'Money you spent' },
  { value: 'INCOME', label: 'Money in', hint: 'Salary or anything received' },
]
const SPEND_OPTIONS: SelectOption[] = [
  { value: 'NONE', label: 'Not set' },
  { value: 'NEED', label: 'Need', hint: 'You have to pay it' },
  { value: 'WANT', label: 'Want', hint: 'Nice to have' },
]

interface FormProps {
  trackerId: number
  editing: Transaction | null
  range?: { from: string; to: string }
  itemIds?: number[]
  /** The budget this tracker belongs to, whose cards an expense can be paid with. */
  budgetId?: number | null
  /** A shared tracker: an expense can be paid by a member, who is then owed it back. */
  shared: boolean
  onDone: () => void
  /** Leave the form without saving. For an entry that goes back to its details. */
  onCancel: () => void
}

function TransactionForm({ trackerId, editing, range, itemIds, budgetId, shared, onDone, onCancel }: FormProps) {
  const cards = useCards(budgetId ?? 0, budgetId != null)
  const members = useMembers(trackerId)
  const categories = useCategories(trackerId)
  const add = useAddTransaction(trackerId)
  const edit = useEditTransaction(trackerId)
  const remove = useDeleteTransaction(trackerId)
  const undo = useUndoReimbursement(trackerId)
  const [confirmingUndo, setConfirmingUndo] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: editing?.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
      amount: editing ? String(editing.amount) : '',
      txnDate: editing?.txnDate ?? clamp(today(), allowedDays(range)),
      description: editing?.description ?? '',
      category: editing?.type === 'EXPENSE' && editing.categoryId ? String(editing.categoryId) : '',
      paidBy: editing?.paidBy ? String(editing.paidBy) : POOL,
      paidWith: editing?.paidWithId ? String(editing.paidWithId) : CASH,
      source: editing?.type === 'INCOME' ? (editing.categoryName ?? '') : 'Salary',
      spendType: editing?.spendType ?? 'NONE',
      badChoice: editing?.badChoice ?? false,
    },
  })
  const type = useWatch({ control, name: 'type' })

  const income = type === 'INCOME'
  // Cash, or one of the budget's cards. A cash account of the budget is the same as Cash here.
  const paidWithOptions: SelectOption[] = [
    { value: CASH, label: 'Cash' },
    ...(cards.data ?? [])
      .filter((c) => c.type !== 'CASH')
      .map((c) => ({
        value: String(c.id),
        label: c.name,
        hint: c.type === 'CREDIT_CARD' ? 'Credit card' : c.type === 'EWALLET' ? 'E-wallet' : 'Debit card',
      })),
    // A card removed since the entry was made stays on it.
    ...(editing?.paidWithId && !(cards.data ?? []).some((c) => c.id === editing.paidWithId)
      ? [{ value: String(editing.paidWithId), label: editing.paidWithName ?? 'Removed card' }]
      : []),
  ]
  const items: SelectOption[] = (categories.data ?? [])
    .filter((c) => c.group !== 'INCOME')
    // Only the items of the budget for the cutoff being shown.
    .filter((c) => !itemIds || (c.sourceId !== null && itemIds.includes(c.sourceId)))
    .map((c) => ({ value: String(c.id), label: c.name }))
  // An older entry may sit under a name that is not one of the fixed sources. It keeps it.
  const legacy =
    editing?.type === 'INCOME' && editing.categoryName && !(MONEY_IN_SOURCES as readonly string[]).includes(editing.categoryName)
      ? editing.categoryName
      : null
  const sourceOptions: SelectOption[] = [...(legacy ? [legacy] : []), ...MONEY_IN_SOURCES].map((x) => ({ value: x, label: x }))
  const allowed = allowedDays(range)
  const payerOptions: SelectOption[] = [
    { value: POOL, label: 'Shared pool', hint: 'The balance drops now' },
    ...(members.data ?? []).map((m) => ({ value: String(m.userId), label: m.displayName, hint: 'Paid from their pocket. The pool owes them' })),
  ]
  const paidBack = (editing?.reimbursedAmount ?? 0) > 0

  // A budget item from the other kind no longer applies when the type flips.
  useEffect(() => {
    const current = getValues('category')
    // Wait for the items to load, or a saved choice would be cleared before it could show.
    if (income ? current !== '' : categories.isSuccess && current !== '' && !items.some((o) => o.value === current)) setValue('category', '')
  })

  async function onSubmit(v: Values) {
    setFormError(null)
    try {
      const isLegacy = v.type === 'INCOME' && v.source === legacy
      const categoryId = v.type === 'EXPENSE' ? Number(v.category) : isLegacy ? (editing?.categoryId ?? undefined) : undefined
      const input: TransactionInput = {
        type: v.type,
        amount: Number(v.amount),
        txnDate: v.txnDate,
        description: v.description.trim() || undefined,
        categoryId,
        source: v.type === 'INCOME' && !isLegacy ? v.source : undefined,
        paidBy: shared && v.type === 'EXPENSE' && v.paidBy !== POOL ? Number(v.paidBy) : undefined,
        paidWithId: v.type === 'EXPENSE' && v.paidWith !== CASH ? Number(v.paidWith) : undefined,
        spendType: v.type === 'EXPENSE' && v.spendType !== 'NONE' ? v.spendType : undefined,
        badChoice: v.type === 'EXPENSE' && v.badChoice,
      }
      if (editing) await edit.mutateAsync({ id: editing.id, input })
      else await add.mutateAsync(input)
      onDone()
    } catch (error) {
      setFormError(applyApiError(error, setError))
    }
  }

  async function onUndo() {
    if (!editing) return
    try {
      await undo.mutateAsync(editing.id)
      onDone()
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Could not reach the server.')
    }
  }

  async function onDelete() {
    if (!editing) return
    try {
      await remove.mutateAsync(editing.id)
      onDone()
    } catch (error) {
      setConfirming(false)
      setFormError(error instanceof ApiError ? error.message : 'Could not reach the server.')
    }
  }

  const busy = add.isPending || edit.isPending

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="error">{formError}</Alert>}
      {income ? (
        <FormSection title="What it is">
          <FormField label="Type" error={errors.type?.message}>
            <FormSelect control={control} name="type" options={TYPE_OPTIONS} />
          </FormField>
          <FormField
            label="Money in from"
            required
            error={errors.source?.message}
            hint="Money in is not budgeted. It shows in the budget under this source."
          >
            <FormSelect control={control} name="source" options={sourceOptions} placeholder="Choose a source" />
          </FormField>
          <FormField label="Note" optional error={errors.description?.message}>
            <Input autoComplete="off" {...register('description')} />
          </FormField>
        </FormSection>
      ) : (
        <FormSection title="What it is">
          <FormField label="What was it?" required hint="For example Lunch or Jeepney." error={errors.description?.message}>
            <Input autoComplete="off" {...register('description')} />
          </FormField>
          <FormField label="Type" error={errors.type?.message}>
            <FormSelect control={control} name="type" options={TYPE_OPTIONS} />
          </FormField>
          <FormField label="Budget item" required hint="The items come from the budget this tracker belongs to." error={errors.category?.message}>
            <FormSelect control={control} name="category" options={items} placeholder="Choose a budget item" />
          </FormField>
          {categories.isSuccess && items.length === 0 && (
            <Alert>This budget has no spending items yet. Add some to the budget, save it, and they will show up here.</Alert>
          )}
        </FormSection>
      )}
      <FormSection title={income ? 'Amount and date' : 'Amount and how it was paid'}>
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <FormField label="Amount (PHP)" required error={errors.amount?.message}>
            <Input inputMode="decimal" autoComplete="off" placeholder="0.00" {...register('amount')} />
          </FormField>
          <FormField label="Date" required error={errors.txnDate?.message}>
            <FormDatePicker control={control} name="txnDate" min={allowed.min} max={allowed.max} />
          </FormField>
        </div>
        <p className="text-xs text-muted-foreground">
          Any day of this cutoff, past or up to {DAYS_AHEAD} days ahead. To log another cutoff, switch to it above.
        </p>
        {!income && (
          // A shared tracker goes by who paid. Paid with is for a personal one.
          <div className="grid grid-cols-1 items-start gap-3">
            {!shared && (
              <FormField label="Paid with" hint="Cash, or one of the cards on the budget.">
                <FormSelect control={control} name="paidWith" options={paidWithOptions} />
              </FormField>
            )}
            {shared && (
              <FormField
                label="Paid by"
                hint={paidBack ? 'Already paid back, so who paid cannot change.' : 'A member who paid from their own pocket is owed it back.'}
              >
                <FormSelect control={control} name="paidBy" options={payerOptions} disabled={paidBack} />
              </FormField>
            )}
          </div>
        )}
      </FormSection>
      {!income && (
        <FormSection title="About the spending">
          <FormField label="Need or want?" error={errors.spendType?.message}>
            <FormSelect control={control} name="spendType" options={SPEND_OPTIONS} />
          </FormField>
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
            <input type="checkbox" className="size-5 accent-primary" {...register('badChoice')} />
            This was a bad choice
          </label>
        </FormSection>
      )}
      {paidBack && editing && (
        <Alert>
          {editing.reimbursementStatus === 'REIMBURSED' ? 'Reimbursed' : 'Partly reimbursed'} to {editing.paidByName ?? 'the member'}. To change the
          amount or who paid, undo the reimbursement first. That also undoes the other items paid in the same payout.
          <Button variant="outline" className="mt-2" disabled={undo.isPending} onClick={() => setConfirmingUndo(true)}>
            {undo.isPending ? 'Undoing…' : 'Undo reimbursement'}
          </Button>
        </Alert>
      )}
      <FormActions>
        {editing && !paidBack && (
          <Button variant="danger" className="mr-auto" onClick={() => setConfirming(true)}>
            Delete
          </Button>
        )}
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy || (!income && items.length === 0)}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Add'}
        </Button>
      </FormActions>
      <ConfirmModal
        open={confirmingUndo}
        onOpenChange={setConfirmingUndo}
        title="Undo this reimbursement?"
        description="The payout is cancelled, so the items paid in it are owed to the member again."
        confirmLabel="Undo reimbursement"
        busy={undo.isPending}
        onConfirm={async () => {
          await onUndo()
          setConfirmingUndo(false)
        }}
      />
      <ConfirmModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this entry?"
        description="It disappears from the log and the totals."
        confirmLabel="Delete"
        busy={remove.isPending}
        onConfirm={onDelete}
      />
    </form>
  )
}

interface TransactionModalProps {
  trackerId: number
  open: boolean
  editing: Transaction | null
  range?: { from: string; to: string }
  itemIds?: number[]
  budgetId?: number | null
  shared?: boolean
  /** Whether the person can change entries. Everyone who can open one can read it. */
  canEdit?: boolean
  onOpenChange: (open: boolean) => void
}

const titleOf = (t: Transaction) => t.description ?? t.categoryName ?? (t.type === 'INCOME' ? 'Money in' : 'Expense')

/**
 * Add an entry, or open one. An existing entry opens as read-only details, so nothing is changed by accident; Edit opens the
 * form, and Delete lives only there.
 */
export function TransactionModal({
  trackerId,
  open,
  editing,
  range,
  itemIds,
  budgetId,
  shared = false,
  canEdit = true,
  onOpenChange,
}: TransactionModalProps) {
  // Which entry is being edited. Closing clears it, so the same entry opens as details the next time.
  const [editFor, setEditFor] = useState<number | null>(null)
  const editMode = editing !== null && editFor === editing.id
  const close = (next: boolean) => {
    if (!next) setEditFor(null)
    onOpenChange(next)
  }

  if (editing && !editMode) {
    return (
      <Modal
        open={open}
        onOpenChange={close}
        size="lg"
        title={titleOf(editing)}
        description={`${editing.type === 'INCOME' ? 'Money in' : 'Expense'} · ${prettyDate(editing.txnDate)}`}
      >
        <EntryDetails entry={editing} shared={shared} canEdit={canEdit} onEdit={() => setEditFor(editing.id)} onClose={() => close(false)} />
      </Modal>
    )
  }
  return (
    <Modal
      open={open}
      onOpenChange={close}
      size="wide"
      title={editing ? titleOf(editing) : 'Add an entry'}
      description={editing ? 'Editing this entry' : 'Log what you spent or received.'}
    >
      <TransactionForm
        trackerId={trackerId}
        editing={editing}
        range={range}
        itemIds={itemIds}
        budgetId={budgetId}
        shared={shared}
        onDone={() => close(false)}
        onCancel={() => (editing ? setEditFor(null) : close(false))}
      />
    </Modal>
  )
}
