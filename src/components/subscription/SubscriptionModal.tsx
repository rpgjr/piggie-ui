import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { FormDatePicker, Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { FormSelect, type SelectOption } from '@/components/common/select'
import { useAddSubscription } from '@/hooks/useSubscriptions'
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

function SubscriptionForm({ trackerId, onDone }: { trackerId: number; onDone: () => void }) {
  const add = useAddSubscription(trackerId)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', amount: '', billingCycle: 'MONTHLY', nextDueDate: today() },
  })

  async function onSubmit(v: Values) {
    setFormError(null)
    try {
      await add.mutateAsync({ name: v.name.trim(), amount: Number(v.amount), billingCycle: v.billingCycle, nextDueDate: v.nextDueDate })
      onDone()
    } catch (e) {
      setFormError(applyApiError(e, setError))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {formError && <Alert tone="error">{formError}</Alert>}
      <FormField label="Name" error={errors.name?.message}>
        <Input autoComplete="off" placeholder="Netflix" {...register('name')} />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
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
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={add.isPending}>
          {add.isPending ? 'Saving…' : 'Add subscription'}
        </Button>
      </div>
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
