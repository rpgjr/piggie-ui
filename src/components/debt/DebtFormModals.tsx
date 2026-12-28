import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormActions, FormField, FormSection } from '@/components/common/form'
import { FormDatePicker, Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { useAddDebt, usePayDebt, useUpdateDebt } from '@/hooks/useDebts'
import { useAuth } from '@/hooks/useAuth'
import { useMembers } from '@/hooks/useTrackers'
import { Select } from '@/components/common/select'
import { SplitOptions } from '@/components/debt/SplitOptions'
import type { DebtEntry } from '@/types/debt'
import { isCustom, splitResult, type SplitKey } from '@/utils/debtSplit'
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

export function AddDebtForm({
  trackerId,
  entry,
  onDone,
  onDelete,
}: {
  trackerId: number
  entry?: DebtEntry
  onDone: () => void
  onDelete?: () => void
}) {
  const add = useAddDebt(trackerId)
  const update = useUpdateDebt(trackerId)
  const { user } = useAuth()
  const members = useMembers(trackerId).data ?? []
  // In a shared tracker a debt is between two members: who lent it and who owes it.
  const shared = members.length > 1
  const [lenderId, setLenderId] = useState<string>(String(entry?.lenderId ?? user?.id ?? ''))
  const [borrowerId, setBorrowerId] = useState<string>(entry?.borrowerId ? String(entry.borrowerId) : '')
  const options = members.map((m) => ({ value: String(m.userId), label: m.userId === user?.id ? `${m.displayName} (you)` : m.displayName }))
  const borrower = borrowerId || String(members.find((m) => String(m.userId) !== lenderId)?.userId ?? '')
  // A new debt in a shared tracker is entered like Splitwise: say who paid and how it was split. More options sets who lent and who owes by hand.
  const others = members.filter((m) => m.userId !== user?.id)
  const [otherId, setOtherId] = useState('')
  const other = others.find((m) => String(m.userId) === otherId) ?? others[0]
  const [splitKey, setSplitKey] = useState<SplitKey>('ME_EQUAL')
  const [customShare, setCustomShare] = useState('')
  const [customError, setCustomError] = useState<string | undefined>()
  const splitting = shared && !entry
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DebtValues>({
    resolver: zodResolver(debtSchema),
    defaultValues: entry
      ? { title: entry.title, amount: String(entry.amount), entryDate: entry.entryDate, dueDate: entry.dueDate ?? '', note: entry.note ?? '' }
      : { title: '', amount: '', entryDate: today(), dueDate: '', note: '' },
  })
  const watchedEntry = useWatch({ control, name: 'entryDate' })
  const typedAmount = Number(useWatch({ control, name: 'amount' })) || 0

  async function onSubmit(v: DebtValues) {
    setFormError(null)
    if (shared && !splitting && lenderId === borrower) return setFormError('Choose two different people.')
    if (splitting && !other) return setFormError('There is nobody to split with yet.')
    const total = Number(v.amount)
    const split = splitResult(splitKey, total, Number(customShare) || 0)
    setCustomError(undefined)
    if (splitting && isCustom(splitKey) && !(split.owed > 0 && split.owed <= total)) {
      return setCustomError(`Enter an amount from 0.01 to ${total}.`)
    }
    try {
      const input = {
        ...(splitting && other
          ? { lenderId: split.iPaid ? user?.id : other.userId, borrowerId: split.iPaid ? other.userId : user?.id }
          : shared
            ? { lenderId: Number(lenderId), borrowerId: Number(borrower) }
            : {}),
        title: v.title.trim(),
        amount: splitting ? split.owed : Number(v.amount),
        // The whole bill stays on record, so a debt split in two still shows what was spent altogether.
        ...(splitting
          ? { totalAmount: total }
          : entry?.totalAmount && entry.totalAmount >= Number(v.amount)
            ? { totalAmount: entry.totalAmount }
            : {}),
        entryDate: v.entryDate,
        dueDate: v.dueDate || undefined,
        note: v.note.trim() || undefined,
      }
      if (entry) await update.mutateAsync({ entryId: entry.id, input })
      else await add.mutateAsync(input)
      onDone()
    } catch (e) {
      setFormError(applyApiError(e, setError))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="error">{formError}</Alert>}
      <FormSection title="The debt">
        <FormField label="What is it for?" error={errors.title?.message}>
          <Input autoComplete="off" placeholder="Borrowed for rent" {...register('title')} />
        </FormField>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label={splitting ? 'Total amount (PHP)' : 'Amount (PHP)'} error={errors.amount?.message}>
            <Input inputMode="decimal" autoComplete="off" placeholder="0.00" {...register('amount')} />
          </FormField>
          <FormField label="Date" error={errors.entryDate?.message}>
            <FormDatePicker control={control} name="entryDate" />
          </FormField>
        </div>
      </FormSection>
      {splitting && other && (
        <FormSection title="How was this split?">
          {others.length > 1 && (
            <FormField label="With">
              <Select
                value={String(other.userId)}
                onValueChange={setOtherId}
                options={others.map((m) => ({ value: String(m.userId), label: m.displayName }))}
              />
            </FormField>
          )}
          <SplitOptions
            total={typedAmount}
            otherName={other.displayName}
            value={splitKey}
            onChange={setSplitKey}
            custom={customShare}
            onCustomChange={setCustomShare}
            error={customError}
          />
        </FormSection>
      )}
      {shared && !splitting && (
        <FormSection title="Who">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Who lent it">
              <Select value={lenderId} onValueChange={setLenderId} options={options} />
            </FormField>
            <FormField label="Who owes it">
              <Select value={borrower} onValueChange={setBorrowerId} options={options.filter((o) => o.value !== lenderId)} />
            </FormField>
          </div>
        </FormSection>
      )}
      <FormSection title="Paying it back">
        <FormField label="Due date (optional)" error={errors.dueDate?.message}>
          <FormDatePicker control={control} name="dueDate" min={watchedEntry} clearable />
        </FormField>
        <FormField label="Note (optional)" error={errors.note?.message}>
          <Input autoComplete="off" {...register('note')} />
        </FormField>
      </FormSection>
      <FormActions>
        {onDelete && (
          <Button variant="danger" className="mr-auto" onClick={onDelete}>
            Delete
          </Button>
        )}
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={add.isPending || update.isPending}>
          {add.isPending || update.isPending ? 'Saving…' : entry ? 'Save changes' : 'Add debt'}
        </Button>
      </FormActions>
    </form>
  )
}

/** Adds a debt, or changes one when an entry is given. */
export function AddDebtModal({
  trackerId,
  entry,
  open,
  onOpenChange,
}: {
  trackerId: number
  entry?: DebtEntry
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} size="wide" title={entry ? 'Edit debt' : 'Add a debt'} description="Something borrowed or lent.">
      <AddDebtForm trackerId={trackerId} entry={entry} onDone={() => onOpenChange(false)} />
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
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="error">{formError}</Alert>}
      <p className="text-sm text-muted-foreground">
        {formatPeso(entry.remaining)} is left on {entry.title}.
      </p>
      <FormSection title="The payment">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
      </FormSection>
      <FormActions>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={pay.isPending}>
          {pay.isPending ? 'Saving…' : 'Record payment'}
        </Button>
      </FormActions>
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
