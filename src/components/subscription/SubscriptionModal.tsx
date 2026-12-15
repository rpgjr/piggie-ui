import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormActions, FormField, FormSection } from '@/components/common/form'
import { FormDatePicker, Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { FormSelect, type SelectOption } from '@/components/common/select'
import { useAddSubscription, useUpdateSubscription } from '@/hooks/useSubscriptions'
import type { Subscription } from '@/types/subscription'
import { today } from '@/utils/dates'
import { applyApiError } from '@/utils/formErrors'
import { amountText, dateText } from '@/utils/validation'

const CYCLES: SelectOption[] = [
  { value: 'MONTHLY', label: 'Every month' },
  { value: 'YEARLY', label: 'Every year' },
  { value: 'WEEKLY', label: 'Every week' },
]

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(100, 'Use at most 100 characters'),
  amount: amountText,
  billingCycle: z.enum(['WEEKLY', 'MONTHLY', 'YEARLY']),
  nextDueDate: dateText,
})
type Values = z.infer<typeof schema>

/** Adds a subscription, or with `sub` edits it. Only an edit can offer Cancel subscription. */
export function SubscriptionForm({
  trackerId,
  sub,
  onDone,
  onCancelSub,
}: {
  trackerId: number
  sub?: Subscription
  onDone: () => void
  onCancelSub?: () => void
}) {
  const add = useAddSubscription(trackerId)
  const update = useUpdateSubscription(trackerId)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: sub
      ? {
          name: sub.name,
          amount: String(sub.amount),
          billingCycle: sub.billingCycle,
          nextDueDate: sub.nextDueDate,
        }
      : { name: '', amount: '', billingCycle: 'MONTHLY', nextDueDate: today() },
  })
  const busy = add.isPending || update.isPending

  async function onSubmit(v: Values) {
    setFormError(null)
    const input = {
      name: v.name.trim(),
      amount: Number(v.amount),
      billingCycle: v.billingCycle,
      nextDueDate: v.nextDueDate,
    }
    try {
      if (sub) await update.mutateAsync({ subId: sub.id, input })
      else await add.mutateAsync(input)
      onDone()
    } catch (e) {
      setFormError(applyApiError(e, setError))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="error">{formError}</Alert>}
      <FormSection title="The subscription">
        <FormField label="Name" error={errors.name?.message}>
          <Input autoComplete="off" placeholder="Netflix" {...register('name')} />
        </FormField>
      </FormSection>
      <FormSection title="Billing">
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <FormField label="Amount (PHP)" error={errors.amount?.message}>
            <Input inputMode="decimal" autoComplete="off" {...register('amount')} />
          </FormField>
          <FormField label="Billed" error={errors.billingCycle?.message}>
            <FormSelect control={control} name="billingCycle" options={CYCLES} />
          </FormField>
        </div>
        <FormField label="Next payment date" error={errors.nextDueDate?.message}>
          <FormDatePicker control={control} name="nextDueDate" />
        </FormField>
      </FormSection>
      <FormActions>
        {onCancelSub && (
          <Button variant="danger" className="mr-auto whitespace-nowrap" onClick={onCancelSub}>
            Cancel subscription
          </Button>
        )}
        <Button variant="outline" className="whitespace-nowrap" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" className="whitespace-nowrap" disabled={busy}>
          {busy ? 'Saving…' : sub ? 'Save changes' : 'Add subscription'}
        </Button>
      </FormActions>
    </form>
  )
}

export function SubscriptionModal({ trackerId, open, onOpenChange }: { trackerId: number; open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Add a subscription" description="Netflix, Spotify, a gym or any recurring bill.">
      <SubscriptionForm trackerId={trackerId} onDone={() => onOpenChange(false)} />
    </Modal>
  )
}
