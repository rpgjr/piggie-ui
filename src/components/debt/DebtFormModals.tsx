import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { FormDatePicker, Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { useAddDebt, usePayDebt } from '@/hooks/useDebts'
import type { DebtEntry } from '@/types/debt'
import { today } from '@/utils/dates'
import { applyApiError } from '@/utils/formErrors'
import { formatPeso } from '@/utils/money'
import { amountText, dateText, optionalDateText } from '@/utils/validation'

const debtSchema = z.object({
  title: z.string().trim().min(1, 'Enter what this is for').max(120, 'Use at most 120 characters'),
  amount: amountText,
  entryDate: dateText,
  dueDate: optionalDateText,
  note: z.string().max(2000, 'Use at most 2000 characters'),
})
type DebtValues = z.infer<typeof debtSchema>

function AddDebtForm({ trackerId, onDone }: { trackerId: number; onDone: () => void }) {
  const add = useAddDebt(trackerId)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DebtValues>({
    resolver: zodResolver(debtSchema),
    defaultValues: { title: '', amount: '', entryDate: today(), dueDate: '', note: '' },
  })
  const watchedEntry = useWatch({ control, name: 'entryDate' })

  async function onSubmit(v: DebtValues) {
    setFormError(null)
    try {
      await add.mutateAsync({
        title: v.title.trim(),
        amount: Number(v.amount),
        entryDate: v.entryDate,
        dueDate: v.dueDate || undefined,
        note: v.note.trim() || undefined,
      })
      onDone()
    } catch (e) {
      setFormError(applyApiError(e, setError))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {formError && <Alert tone="error">{formError}</Alert>}
      <FormField label="What is it for?" error={errors.title?.message}>
        <Input autoComplete="off" placeholder="Borrowed for rent" {...register('title')} />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Amount (PHP)" error={errors.amount?.message}>
          <Input inputMode="decimal" autoComplete="off" placeholder="0.00" {...register('amount')} />
        </FormField>
        <FormField label="Date" error={errors.entryDate?.message}>
          <FormDatePicker control={control} name="entryDate" />
        </FormField>
      </div>
      <FormField label="Due date (optional)" error={errors.dueDate?.message}>
        <FormDatePicker control={control} name="dueDate" min={watchedEntry} clearable />
      </FormField>
      <FormField label="Note (optional)" error={errors.note?.message}>
        <Input autoComplete="off" {...register('note')} />
      </FormField>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={add.isPending}>
          {add.isPending ? 'Saving…' : 'Add debt'}
        </Button>
      </div>
    </form>
  )
}

export function AddDebtModal({ trackerId, open, onOpenChange }: { trackerId: number; open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Add a debt" description="Something borrowed or lent.">
      <AddDebtForm trackerId={trackerId} onDone={() => onOpenChange(false)} />
    </Modal>
  )
}

const paySchema = z.object({ amount: amountText, paidOn: dateText, note: z.string().max(255, 'Use at most 255 characters') })
type PayValues = z.infer<typeof paySchema>

function PaymentForm({ trackerId, entry, onDone }: { trackerId: number; entry: DebtEntry; onDone: () => void }) {
  const pay = usePayDebt(trackerId)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PayValues>({
    resolver: zodResolver(paySchema),
    defaultValues: { amount: String(entry.remaining), paidOn: today(), note: '' },
  })

  async function onSubmit(v: PayValues) {
    setFormError(null)
    try {
      await pay.mutateAsync({ entryId: entry.id, input: { amount: Number(v.amount), paidOn: v.paidOn, note: v.note.trim() || undefined } })
      onDone()
    } catch (e) {
      setFormError(applyApiError(e, setError))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {formError && <Alert tone="error">{formError}</Alert>}
      <p className="text-sm text-muted-foreground">
        {formatPeso(entry.remaining)} is left on {entry.title}.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Amount paid (PHP)" error={errors.amount?.message}>
          <Input inputMode="decimal" autoComplete="off" {...register('amount')} />
        </FormField>
        <FormField label="Date" error={errors.paidOn?.message}>
          <FormDatePicker control={control} name="paidOn" />
        </FormField>
      </div>
      <FormField label="Note (optional)" error={errors.note?.message}>
        <Input autoComplete="off" {...register('note')} />
      </FormField>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={pay.isPending}>
          {pay.isPending ? 'Saving…' : 'Record payment'}
        </Button>
      </div>
    </form>
  )
}

export function PaymentModal({ trackerId, entry, onClose }: { trackerId: number; entry: DebtEntry | null; onClose: () => void }) {
  return (
    <Modal open={entry !== null} onOpenChange={(o) => !o && onClose()} title="Record a payment">
      {entry && <PaymentForm key={entry.id} trackerId={trackerId} entry={entry} onDone={onClose} />}
    </Modal>
  )
}
