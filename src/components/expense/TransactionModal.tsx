import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { FormDatePicker, Input } from '@/components/common/input'
import { ConfirmModal, Modal } from '@/components/common/modal'
import { FormSelect, type SelectOption } from '@/components/common/select'
import {
  useAddTransaction,
  useCategories,
  useDeleteTransaction,
  useEditTransaction,
} from '@/hooks/useTransactions'
import { ApiError } from '@/services/api'
import type { Transaction, TransactionInput } from '@/types/transaction'
import { addDays, today } from '@/utils/dates'
import { applyApiError } from '@/utils/formErrors'

/** The Budget item choice that adds a new income item to the budget, named after what the money was. */
const NEW_ITEM = 'new'

const schema = z
  .object({
    type: z.enum(['EXPENSE', 'INCOME']),
    amount: z
      .string()
      .trim()
      .regex(/^\d{1,12}(\.\d{1,2})?$/, 'Enter an amount like 150 or 150.50')
      .refine((v) => Number(v) > 0, 'Enter an amount above zero'),
    txnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
    description: z.string().trim().min(1, 'Enter what this was').max(255, 'Use at most 255 characters'),
    category: z.string(),
    spendType: z.enum(['NONE', 'NEED', 'WANT']),
    badChoice: z.boolean(),
  })
  // Money out needs a budget item. Money in may start a new one.
  .refine((v) => v.type === 'INCOME' || (v.category !== '' && v.category !== NEW_ITEM), {
    path: ['category'],
    message: 'Choose a budget item',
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
  onDone: () => void
}

function TransactionForm({ trackerId, editing, range, itemIds, onDone }: FormProps) {
  const categories = useCategories(trackerId)
  const add = useAddTransaction(trackerId)
  const edit = useEditTransaction(trackerId)
  const remove = useDeleteTransaction(trackerId)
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
      type: editing?.type ?? 'EXPENSE',
      amount: editing ? String(editing.amount) : '',
      txnDate: editing?.txnDate ?? clamp(today(), allowedDays(range)),
      description: editing?.description ?? '',
      category: editing?.categoryId ? String(editing.categoryId) : editing?.type === 'INCOME' ? NEW_ITEM : '',
      spendType: editing?.spendType ?? 'NONE',
      badChoice: editing?.badChoice ?? false,
    },
  })
  const type = useWatch({ control, name: 'type' })

  const income = type === 'INCOME'
  const items: SelectOption[] = (categories.data ?? [])
    .filter((c) => income === (c.group === 'INCOME'))
    // Only the items of the budget for the cutoff being shown.
    .filter((c) => !itemIds || (c.sourceId !== null && itemIds.includes(c.sourceId)))
    .map((c) => ({ value: String(c.id), label: c.name }))
  // Money in picks an existing income item or adds a new one. With none yet, it always adds one, so nothing is asked.
  const options: SelectOption[] = income ? [{ value: NEW_ITEM, label: 'New item', hint: 'Added to the budget as what you typed above' }, ...items] : items
  const showItem = income ? items.length > 0 : true
  const allowed = allowedDays(range)

  // A category from the other kind no longer applies when the type flips.
  useEffect(() => {
    const current = getValues('category')
    if (!options.some((o) => o.value === current)) setValue('category', income ? NEW_ITEM : '')
  })

  async function onSubmit(v: Values) {
    setFormError(null)
    try {
      const categoryId = v.category === NEW_ITEM || v.category === '' ? undefined : Number(v.category)
      const input: TransactionInput = {
        type: v.type,
        amount: Number(v.amount),
        txnDate: v.txnDate,
        description: v.description.trim(),
        categoryId,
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
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {formError && <Alert tone="error">{formError}</Alert>}
      <FormField label="Type" error={errors.type?.message}>
        <FormSelect control={control} name="type" options={TYPE_OPTIONS} />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Amount (PHP)" required error={errors.amount?.message}>
          <Input inputMode="decimal" autoComplete="off" placeholder="0.00" {...register('amount')} />
        </FormField>
        <FormField label="Date" required error={errors.txnDate?.message}>
          <FormDatePicker control={control} name="txnDate" min={allowed.min} max={allowed.max} />
        </FormField>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">Any day of this cutoff, past or up to {DAYS_AHEAD} days ahead. To log another cutoff, switch to it above.</p>
      <FormField
        label="What was it?"
        required
        hint={income ? 'For example Salary or Bonus. A new one is added to the budget under this name.' : 'For example Lunch or Jeepney.'}
        error={errors.description?.message}
      >
        <Input autoComplete="off" {...register('description')} />
      </FormField>
      {showItem && (
        <FormField
          label="Budget item"
          required={!income}
          optional={income}
          hint={income ? 'Pick one to add to it, or New item to add one to the budget.' : 'The items come from the budget this tracker belongs to.'}
          error={errors.category?.message}
        >
          <FormSelect control={control} name="category" options={options} placeholder="Choose a budget item" />
        </FormField>
      )}
      {categories.isSuccess && !income && items.length === 0 && (
        <Alert>This budget has no spending items yet. Add some to the budget, save it, and they will show up here.</Alert>
      )}
      {type === 'EXPENSE' && (
        <>
          <FormField label="Need or want?" error={errors.spendType?.message}>
            <FormSelect control={control} name="spendType" options={SPEND_OPTIONS} />
          </FormField>
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
            <input type="checkbox" className="size-5 accent-primary" {...register('badChoice')} />
            This was a bad choice
          </label>
        </>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {editing && (
          <Button variant="outline" className="mr-auto text-destructive" onClick={() => setConfirming(true)}>
            Delete
          </Button>
        )}
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy || (!income && items.length === 0)}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Add'}
        </Button>
      </div>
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
  onOpenChange: (open: boolean) => void
}

/** Add an entry, or edit one when `editing` is set. The form mounts fresh each time, so it never shows stale values. */
export function TransactionModal({ trackerId, open, editing, range, itemIds, onOpenChange }: TransactionModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? 'Edit entry' : 'Add an entry'}
      description="Log what you spent or received."
    >
      <TransactionForm trackerId={trackerId} editing={editing} range={range} itemIds={itemIds} onDone={() => onOpenChange(false)} />
    </Modal>
  )
}
