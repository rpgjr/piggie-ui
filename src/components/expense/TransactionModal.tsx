import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { Input } from '@/components/common/input'
import { ConfirmModal, Modal } from '@/components/common/modal'
import { FormSelect, type SelectOption } from '@/components/common/select'
import {
  useAddCategory,
  useAddTransaction,
  useCategories,
  useDeleteTransaction,
  useEditTransaction,
} from '@/hooks/useTransactions'
import { ApiError } from '@/services/api'
import type { Transaction, TransactionInput } from '@/types/transaction'
import { today } from '@/utils/dates'
import { applyApiError } from '@/utils/formErrors'

const schema = z
  .object({
    type: z.enum(['EXPENSE', 'INCOME']),
    amount: z
      .string()
      .trim()
      .regex(/^\d{1,12}(\.\d{1,2})?$/, 'Enter an amount like 150 or 150.50')
      .refine((v) => Number(v) > 0, 'Enter an amount above zero'),
    txnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
    description: z.string().max(255, 'Use at most 255 characters'),
    category: z.string(),
    newCategory: z.string().max(80, 'Use at most 80 characters'),
    spendType: z.enum(['NONE', 'NEED', 'WANT']),
    badChoice: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.category === 'new' && !v.newCategory.trim()) {
      ctx.addIssue({ code: 'custom', path: ['newCategory'], message: 'Enter a name for the new category' })
    }
  })
type Values = z.infer<typeof schema>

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
  onDone: () => void
}

function TransactionForm({ trackerId, editing, onDone }: FormProps) {
  const categories = useCategories(trackerId)
  const addCategory = useAddCategory(trackerId)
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
      txnDate: editing?.txnDate ?? today(),
      description: editing?.description ?? '',
      category: editing?.categoryId ? String(editing.categoryId) : 'none',
      newCategory: '',
      spendType: editing?.spendType ?? 'NONE',
      badChoice: editing?.badChoice ?? false,
    },
  })
  const type = useWatch({ control, name: 'type' })
  const category = useWatch({ control, name: 'category' })

  const options: SelectOption[] = [
    { value: 'none', label: 'No category' },
    ...(categories.data ?? []).filter((c) => c.group === type).map((c) => ({ value: String(c.id), label: c.name })),
    { value: 'new', label: 'New category…' },
  ]

  // A category from the other kind no longer applies when the type flips.
  useEffect(() => {
    const current = getValues('category')
    if (current !== 'none' && current !== 'new' && !options.some((o) => o.value === current)) setValue('category', 'none')
  })

  async function onSubmit(v: Values) {
    setFormError(null)
    try {
      let categoryId = v.category !== 'none' && v.category !== 'new' ? Number(v.category) : undefined
      if (v.category === 'new') {
        categoryId = (await addCategory.mutateAsync({ name: v.newCategory.trim(), group: v.type })).id
      }
      const input: TransactionInput = {
        type: v.type,
        amount: Number(v.amount),
        txnDate: v.txnDate,
        description: v.description.trim() || undefined,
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

  const busy = add.isPending || edit.isPending || addCategory.isPending

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {formError && <Alert tone="error">{formError}</Alert>}
      <FormField label="Type" error={errors.type?.message}>
        <FormSelect control={control} name="type" options={TYPE_OPTIONS} />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Amount (PHP)" error={errors.amount?.message}>
          <Input inputMode="decimal" autoComplete="off" placeholder="0.00" {...register('amount')} />
        </FormField>
        <FormField label="Date" error={errors.txnDate?.message}>
          <Input type="date" {...register('txnDate')} />
        </FormField>
      </div>
      <FormField label="What was it?" hint="Optional, for example Lunch or Jeepney." error={errors.description?.message}>
        <Input autoComplete="off" {...register('description')} />
      </FormField>
      <FormField label="Category" error={errors.category?.message}>
        <FormSelect control={control} name="category" options={options} />
      </FormField>
      {category === 'new' && (
        <FormField label="New category name" error={errors.newCategory?.message}>
          <Input autoComplete="off" {...register('newCategory')} />
        </FormField>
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
        <Button type="submit" disabled={busy}>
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
  onOpenChange: (open: boolean) => void
}

/** Add an entry, or edit one when `editing` is set. The form mounts fresh each time, so it never shows stale values. */
export function TransactionModal({ trackerId, open, editing, onOpenChange }: TransactionModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? 'Edit entry' : 'Add an entry'}
      description="Log what you spent or received."
    >
      <TransactionForm trackerId={trackerId} editing={editing} onDone={() => onOpenChange(false)} />
    </Modal>
  )
}
