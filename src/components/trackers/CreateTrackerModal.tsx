import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { FormSelect, type SelectOption } from '@/components/common/select'
import { ROUTES } from '@/constants/routes'
import { TRACKER_TYPE_HINT, TRACKER_TYPE_LABEL } from '@/constants/tracker'
import { useCreateTracker } from '@/hooks/useTrackers'
import type { CreateTrackerInput, TrackerType } from '@/types/tracker'
import { cn } from '@/utils/cn'
import { applyApiError } from '@/utils/formErrors'

/** An Expense tracker is made by saving a budget, so it is not offered here. */
const TYPES = (Object.keys(TRACKER_TYPE_LABEL) as TrackerType[]).filter((t) => t !== 'EXPENSE')
const TYPE_OPTIONS: SelectOption[] = TYPES.map((t) => ({ value: t, label: TRACKER_TYPE_LABEL[t] }))
const DIRECTION_OPTIONS: SelectOption[] = [
  { value: 'OWED_TO_ME', label: 'They owe me' },
  { value: 'I_OWE', label: 'I owe them' },
]
const CADENCES: { value: 'CUTOFF' | 'MONTHLY'; label: string }[] = [
  { value: 'CUTOFF', label: 'Per cutoff' },
  { value: 'MONTHLY', label: 'Monthly' },
]
const day = z.string().regex(/^(|[1-9]|[12]\d|3[01])$/, 'Use a day from 1 to 31')

const schema = z
  .object({
    name: z.string().trim().min(1, 'Enter a name').max(100, 'Use at most 100 characters'),
    type: z.enum(['BUDGET', 'DEBT', 'INSTALLMENT', 'SUBSCRIPTION']),
    description: z.string().max(255, 'Use at most 255 characters'),
    cadence: z.enum(['CUTOFF', 'MONTHLY']),
    cutoffDay1: day,
    cutoffDay2: day,
    debtDirection: z.enum(['I_OWE', 'OWED_TO_ME']),
    counterpartyName: z.string().max(80, 'Use at most 80 characters'),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'DEBT' && !v.counterpartyName.trim()) {
      ctx.addIssue({ code: 'custom', path: ['counterpartyName'], message: 'Enter who this debt is with' })
    }
    if (v.type === 'BUDGET' && v.cadence === 'CUTOFF' && v.cutoffDay1 && v.cutoffDay2 && Number(v.cutoffDay1) >= Number(v.cutoffDay2)) {
      ctx.addIssue({ code: 'custom', path: ['cutoffDay2'], message: 'Must come after the first cutoff' })
    }
  })
type Values = z.infer<typeof schema>

function toInput(v: Values): CreateTrackerInput {
  const input: CreateTrackerInput = { name: v.name.trim(), type: v.type }
  if (v.description.trim()) input.description = v.description.trim()
  if (v.type === 'BUDGET') {
    input.cadence = v.cadence
    if (v.cadence === 'CUTOFF') {
      if (v.cutoffDay1) input.cutoffDay1 = Number(v.cutoffDay1)
      if (v.cutoffDay2) input.cutoffDay2 = Number(v.cutoffDay2)
    }
  }
  if (v.type === 'DEBT') {
    input.debtDirection = v.debtDirection
    input.counterpartyName = v.counterpartyName.trim()
  }
  return input
}

export function CreateTrackerModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const create = useCreateTracker()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      type: 'BUDGET',
      description: '',
      cadence: 'CUTOFF',
      cutoffDay1: '',
      cutoffDay2: '',
      debtDirection: 'OWED_TO_ME',
      counterpartyName: '',
    },
  })
  const type = useWatch({ control, name: 'type' })
  const cadence = useWatch({ control, name: 'cadence' })

  function close(next: boolean) {
    if (!next) {
      reset()
      setFormError(null)
    }
    onOpenChange(next)
  }

  async function onSubmit(values: Values) {
    setFormError(null)
    try {
      const tracker = await create.mutateAsync(toInput(values))
      close(false)
      navigate(ROUTES.tracker(tracker.id))
    } catch (error) {
      setFormError(applyApiError(error, setError))
    }
  }

  return (
    <Modal open={open} onOpenChange={close} title="New tracker" description={TRACKER_TYPE_HINT[type]}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField label="Type" error={errors.type?.message}>
          <FormSelect control={control} name="type" options={TYPE_OPTIONS} />
        </FormField>
        <FormField label="Name" error={errors.name?.message}>
          <Input autoComplete="off" {...register('name')} />
        </FormField>
        {type === 'BUDGET' && (
          <>
            <FormField label="Made" hint={cadence === 'MONTHLY' ? 'One budget for each whole month.' : 'A budget for each cutoff, two a month.'}>
              <div role="group" aria-label="How often the budget is made" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
                {CADENCES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={cadence === c.value}
                    onClick={() => setValue('cadence', c.value)}
                    className={cn(
                      'min-h-11 rounded-lg px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring',
                      cadence === c.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </FormField>
            {cadence === 'CUTOFF' && (
              <div className="grid grid-cols-2 gap-3">
                <FormField label="First cutoff day" hint="Default 15." error={errors.cutoffDay1?.message}>
                  <Input inputMode="numeric" placeholder="15" {...register('cutoffDay1')} />
                </FormField>
                <FormField label="Second cutoff day" hint="Default 30." error={errors.cutoffDay2?.message}>
                  <Input inputMode="numeric" placeholder="30" {...register('cutoffDay2')} />
                </FormField>
              </div>
            )}
          </>
        )}
        {type === 'DEBT' && (
          <>
            <FormField label="Direction" error={errors.debtDirection?.message}>
              <FormSelect control={control} name="debtDirection" options={DIRECTION_OPTIONS} />
            </FormField>
            <FormField label="Who is it with?" error={errors.counterpartyName?.message}>
              <Input autoComplete="off" {...register('counterpartyName')} />
            </FormField>
          </>
        )}
        <FormField label="Note (optional)" error={errors.description?.message}>
          <Input autoComplete="off" {...register('description')} />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create tracker'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
