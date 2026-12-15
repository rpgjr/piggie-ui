import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormActions, FormField, FormSection } from '@/components/common/form'
import { FormDatePicker, Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { useAuth } from '@/hooks/useAuth'
import { useAddPlan, useUpdatePlan } from '@/hooks/useInstallments'
import { useMembers } from '@/hooks/useTrackers'
import type { InstallmentPlan } from '@/types/installment'
import { cn } from '@/utils/cn'
import { toISODate, today } from '@/utils/dates'
import { applyApiError } from '@/utils/formErrors'
import { dateText, optionalAmountText } from '@/utils/validation'

/** What is paid in months: the total less the down payment. */
const financedOf = (total: string, down: string) => Math.max(0, (Number(total) || 0) - (Number(down) || 0))

const money = /^\d{1,12}(\.\d{1,2})?$/

const schema = z
  .object({
    name: z.string().trim().min(1, 'Enter what you bought').max(100, 'Use at most 100 characters'),
    boughtOn: dateText,
    firstDue: dateText,
    months: z
      .string()
      .regex(/^[1-9]\d{0,2}$/, 'Enter the number of months')
      .refine((v) => Number(v) <= 120, 'Use up to 120 months'),
    total: optionalAmountText,
    downPayment: optionalAmountText,
    monthly: z.string(),
    // The monthly payment follows the total and months until it is typed by hand.
    monthlyTyped: z.boolean(),
    started: z.enum(['NEW', 'OLD']),
    paidMonths: z.string(),
  })
  .superRefine((v, ctx) => {
    const financed = financedOf(v.total, v.downPayment)
    if (v.total !== '' && Number(v.downPayment || 0) >= Number(v.total)) {
      ctx.addIssue({ code: 'custom', path: ['downPayment'], message: 'The down payment must be less than the total' })
    }
    if (!money.test(v.monthly) || Number(v.monthly) <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['monthly'],
        message: v.total === '' ? 'Enter the monthly payment or the total' : 'Enter the monthly payment',
      })
    } else if (
      v.total !== '' &&
      v.monthlyTyped &&
      /^[1-9]\d{0,2}$/.test(v.months) &&
      financed > 0 &&
      Math.ceil(financed / Number(v.monthly)) !== Number(v.months)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['monthly'],
        message: `${peso(Number(v.monthly))} a month pays ${peso(financed)} in ${Math.ceil(financed / Number(v.monthly))} months, not ${v.months}`,
      })
    }
    if (v.started === 'OLD' && (!/^\d{1,3}$/.test(v.paidMonths) || Number(v.paidMonths) > Number(v.months))) {
      ctx.addIssue({ code: 'custom', path: ['paidMonths'], message: 'Enter how many months are paid, up to the duration' })
    }
  })
type Values = z.infer<typeof schema>

const STARTED: { value: 'NEW' | 'OLD'; label: string }[] = [
  { value: 'NEW', label: 'New' },
  { value: 'OLD', label: 'Already started' },
]

const peso = (n: number) => n.toLocaleString('en-PH', { style: 'currency', currency: 'PHP' })

/** The same day of the next month, or its last day. */
function nextMonth(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  const last = new Date(y, m + 1, 0).getDate()
  return toISODate(new Date(y, m, Math.min(d, last)))
}

function PlanForm({ trackerId, onDone }: { trackerId: number; onDone: () => void }) {
  const add = useAddPlan(trackerId)
  const { user } = useAuth()
  const members = useMembers(trackerId).data ?? []
  // Only people who can add entries pay a part, so a viewer is left out.
  const payers = members.filter((m) => m.role !== 'VIEWER')
  const canSplit = payers.length > 1
  const [split, setSplit] = useState(false)
  const [left, setLeft] = useState<Set<number>>(new Set())
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      boughtOn: today(),
      firstDue: nextMonth(today()),
      months: '',
      total: '',
      downPayment: '',
      monthly: '',
      monthlyTyped: false,
      started: 'NEW',
      paidMonths: '',
    },
  })
  const [totalText, downText, monthsText, monthlyText, monthlyTyped, started] = useWatch({
    control,
    name: ['total', 'downPayment', 'months', 'monthly', 'monthlyTyped', 'started'],
  })

  // Until the monthly payment is typed, it is the total shared over the months.
  useEffect(() => {
    if (monthlyTyped) return
    const financed = financedOf(totalText, downText)
    const months = Number(monthsText)
    setValue('monthly', money.test(totalText) && financed > 0 && months > 0 ? String(Math.round((financed / months) * 100) / 100) : '')
  }, [totalText, downText, monthsText, monthlyTyped, setValue])

  // Everyone who can pay is in the split until a person is unticked.
  const picked = new Set(payers.filter((p) => !left.has(p.userId)).map((p) => p.userId))
  const monthly = Number(monthlyText) || 0
  const parts = split ? payers.filter((p) => picked.has(p.userId)) : []

  async function onSubmit(v: Values) {
    setFormError(null)
    if (split && parts.length < 2) return setFormError('Pick at least two people to split with.')
    try {
      await add.mutateAsync({
        name: v.name.trim(),
        // Without a total it is worked out from the payments: every month plus what was paid upfront.
        totalAmount: v.total !== '' ? Number(v.total) : Number(v.monthly) * Number(v.months) + Number(v.downPayment || 0),
        downPayment: v.downPayment ? Number(v.downPayment) : undefined,
        termMonths: Number(v.months),
        // A monthly payment that was typed fixes every month; the last one takes the rest.
        monthlyAmount: v.monthlyTyped || v.total === '' ? Number(v.monthly) : undefined,
        purchasedOn: v.boughtOn,
        startDate: v.firstDue,
        paidMonths: v.started === 'OLD' ? Number(v.paidMonths) : undefined,
        splitWith: split ? parts.map((p) => p.userId) : undefined,
      })
      onDone()
    } catch (e) {
      setFormError(applyApiError(e, setError))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="error">{formError}</Alert>}
      <FormSection title="The item">
        <FormField label="What is the item?" error={errors.name?.message}>
          <Input autoComplete="off" placeholder="Washing machine" {...register('name')} />
        </FormField>
      </FormSection>
      <FormSection title="The dates">
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <FormField label="When did you buy it?" error={errors.boughtOn?.message}>
            <FormDatePicker control={control} name="boughtOn" />
          </FormField>
          <FormField label="First payment date" hint="Later months fall on the same day." error={errors.firstDue?.message}>
            <FormDatePicker control={control} name="firstDue" />
          </FormField>
        </div>
      </FormSection>
      <FormSection title="The payments">
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <FormField label="How many months?" error={errors.months?.message}>
            <Input inputMode="numeric" autoComplete="off" placeholder="12" {...register('months')} />
          </FormField>
          <FormField label="Monthly payment (PHP)" error={errors.monthly?.message}>
            <Input inputMode="decimal" autoComplete="off" {...register('monthly', { onChange: () => setValue('monthlyTyped', true) })} />
          </FormField>
          <FormField label="Total (PHP)" error={errors.total?.message}>
            <Input inputMode="decimal" autoComplete="off" placeholder="Optional" {...register('total')} />
          </FormField>
          <FormField label="Down payment (PHP)" error={errors.downPayment?.message}>
            <Input inputMode="decimal" autoComplete="off" placeholder="Optional" {...register('downPayment')} />
          </FormField>
        </div>
      </FormSection>
      {canSplit && (
        <FormSection title="Sharing">
          <div className="flex flex-col gap-2">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-[var(--primary)]"
                checked={split}
                onChange={(e) => setSplit(e.target.checked)}
              />
              Split the monthly payment with others
            </label>
            {split && (
              <ul className="divide-y divide-border rounded-lg border border-border" aria-label="Who pays a part">
                {payers.map((p) => (
                  <li key={p.userId}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2">
                      <input
                        type="checkbox"
                        className="size-5 shrink-0 accent-[var(--primary)]"
                        checked={picked.has(p.userId)}
                        onChange={() => {
                          const next = new Set(left)
                          if (next.has(p.userId)) next.delete(p.userId)
                          else next.add(p.userId)
                          setLeft(next)
                        }}
                      />
                      <span className="min-w-0 flex-1 truncate">{p.userId === user?.id ? 'You' : p.displayName}</span>
                      {picked.has(p.userId) && monthly > 0 && parts.length > 0 && (
                        <span className="tabular-nums text-muted-foreground">{peso(monthly / parts.length)}</span>
                      )}
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </FormSection>
      )}
      <FormSection title="Progress">
        <FormField label="Is this plan new?">
          <div role="group" aria-label="New or already started" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {STARTED.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={started === o.value}
                onClick={() => setValue('started', o.value)}
                className={cn(
                  'min-h-11 rounded-lg px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring',
                  started === o.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </FormField>
        {started === 'OLD' && (
          <FormField label="Months already paid" hint="Counted from the first month." error={errors.paidMonths?.message}>
            <Input inputMode="numeric" autoComplete="off" placeholder="0" {...register('paidMonths')} />
          </FormField>
        )}
      </FormSection>
      <FormActions>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={add.isPending}>
          {add.isPending ? 'Saving…' : 'Add plan'}
        </Button>
      </FormActions>
    </form>
  )
}

export function PlanModal({ trackerId, open, onOpenChange }: { trackerId: number; open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="wide"
      title="Add an installment plan"
      description="The full payment schedule is made for you."
    >
      <PlanForm trackerId={trackerId} onDone={() => onOpenChange(false)} />
    </Modal>
  )
}

const editSchema = z.object({
  name: z.string().trim().min(1, 'Enter what you bought').max(100, 'Use at most 100 characters'),
  merchant: z.string().max(100, 'Use at most 100 characters'),
})
type EditValues = z.infer<typeof editSchema>

/** After the schedule is made only the name and store change, since the months were worked out from the amounts. */
export function PlanEditForm({
  trackerId,
  plan,
  onDone,
  onRemove,
}: {
  trackerId: number
  plan: InstallmentPlan
  onDone: () => void
  onRemove: () => void
}) {
  const update = useUpdatePlan(trackerId)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: plan.name, merchant: plan.merchant ?? '' },
  })

  async function onSubmit(v: EditValues) {
    setFormError(null)
    try {
      await update.mutateAsync({
        planId: plan.id,
        input: {
          name: v.name.trim(),
          merchant: v.merchant.trim() || undefined,
        },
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
        <Input autoComplete="off" {...register('name')} />
      </FormField>
      <FormField
        label="Store or lender (optional)"
        hint="The price and months cannot change. Remove the plan and add it again for that."
        error={errors.merchant?.message}
      >
        <Input autoComplete="off" {...register('merchant')} />
      </FormField>
      <FormActions>
        <Button variant="danger" className="mr-auto whitespace-nowrap" onClick={onRemove}>
          Remove plan
        </Button>
        <Button variant="outline" className="whitespace-nowrap" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" className="whitespace-nowrap" disabled={update.isPending}>
          {update.isPending ? 'Saving…' : 'Save changes'}
        </Button>
      </FormActions>
    </form>
  )
}
