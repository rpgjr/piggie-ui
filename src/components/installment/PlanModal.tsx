import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { FormDatePicker, Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { useAddPlan } from '@/hooks/useInstallments'
import { today } from '@/utils/dates'
import { applyApiError } from '@/utils/formErrors'
import { amountText, dateText, optionalAmountText } from '@/utils/validation'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter what you bought').max(100, 'Use at most 100 characters'),
  merchant: z.string().max(100, 'Use at most 100 characters'),
  totalAmount: amountText,
  downPayment: optionalAmountText,
  termMonths: z.string().regex(/^[1-9]\d{0,2}$/, 'Enter a number of months').refine((v) => Number(v) <= 120, 'Use up to 120 months'),
  startDate: dateText,
})
type Values = z.infer<typeof schema>

function PlanForm({ trackerId, onDone }: { trackerId: number; onDone: () => void }) {
  const add = useAddPlan(trackerId)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', merchant: '', totalAmount: '', downPayment: '', termMonths: '12', startDate: today() },
  })
  const [totalText, downText, monthsText] = useWatch({ control, name: ['totalAmount', 'downPayment', 'termMonths'] })
  const [total, down, months] = [Number(totalText) || 0, Number(downText) || 0, Number(monthsText) || 0]
  const monthly = months > 0 && total > down ? (total - down) / months : 0

  async function onSubmit(v: Values) {
    setFormError(null)
    try {
      await add.mutateAsync({
        name: v.name.trim(),
        merchant: v.merchant.trim() || undefined,
        totalAmount: Number(v.totalAmount),
        downPayment: v.downPayment ? Number(v.downPayment) : undefined,
        termMonths: Number(v.termMonths),
        startDate: v.startDate,
      })
      onDone()
    } catch (e) {
      setFormError(applyApiError(e, setError))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {formError && <Alert tone="error">{formError}</Alert>}
      <FormField label="What did you buy?" error={errors.name?.message}>
        <Input autoComplete="off" placeholder="Washing machine" {...register('name')} />
      </FormField>
      <FormField label="Store or lender (optional)" error={errors.merchant?.message}>
        <Input autoComplete="off" {...register('merchant')} />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Total price (PHP)" error={errors.totalAmount?.message}>
          <Input inputMode="decimal" autoComplete="off" {...register('totalAmount')} />
        </FormField>
        <FormField label="Down payment (optional)" error={errors.downPayment?.message}>
          <Input inputMode="decimal" autoComplete="off" {...register('downPayment')} />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Months to pay" error={errors.termMonths?.message}>
          <Input inputMode="numeric" autoComplete="off" {...register('termMonths')} />
        </FormField>
        <FormField label="First payment due" hint="Later months use the same day." error={errors.startDate?.message}>
          <FormDatePicker control={control} name="startDate" />
        </FormField>
      </div>
      {monthly > 0 && (
        <p className="rounded-lg bg-muted px-3 py-2 text-sm" role="status">
          About <span className="font-semibold">{monthly.toLocaleString('en-PH', { style: 'currency', currency: 'PHP' })}</span> a month.
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={add.isPending}>
          {add.isPending ? 'Saving…' : 'Add plan'}
        </Button>
      </div>
    </form>
  )
}

export function PlanModal({ trackerId, open, onOpenChange }: { trackerId: number; open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Add an installment plan" description="The full payment schedule is made for you.">
      <PlanForm trackerId={trackerId} onDone={() => onOpenChange(false)} />
    </Modal>
  )
}
