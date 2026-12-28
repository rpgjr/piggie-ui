import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { Input } from '@/components/common/input'
import type { SectionChange } from '@/components/settings/sectionHandle'
import { ROUTES } from '@/constants/routes'
import { TRACKER_ROLE_LABEL, TRACKER_TYPE_LABEL } from '@/constants/tracker'
import { useUpdateTracker } from '@/hooks/useTrackers'
import type { Tracker } from '@/types/tracker'
import { applyApiError } from '@/utils/formErrors'

const day = z.string().regex(/^([1-9]|[12]\d|3[01])$/, 'Use a day from 1 to 31')

const schema = z
  .object({
    name: z.string().trim().min(1, 'Enter a name').max(100, 'Use at most 100 characters'),
    description: z.string().max(255, 'Use at most 255 characters'),
    cutoffDay1: z.string(),
    cutoffDay2: z.string(),
    counterpartyName: z.string().max(80, 'Use at most 80 characters'),
  })
  .superRefine((v, ctx) => {
    // The cutoff days only matter for a budget, so they are checked by the form that shows them.
    if (v.cutoffDay1 === '' && v.cutoffDay2 === '') return
    for (const key of ['cutoffDay1', 'cutoffDay2'] as const) {
      if (!day.safeParse(v[key]).success) ctx.addIssue({ code: 'custom', path: [key], message: 'Use a day from 1 to 31' })
    }
    if (day.safeParse(v.cutoffDay1).success && day.safeParse(v.cutoffDay2).success && Number(v.cutoffDay1) >= Number(v.cutoffDay2)) {
      ctx.addIssue({ code: 'custom', path: ['cutoffDay2'], message: 'Must come after the first cutoff' })
    }
  })
type Values = z.infer<typeof schema>

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

/** The name, the note and the few settings that belong to this kind of tracker. Only the owner can change them. */
export function GeneralSettings({ tracker, onChange }: { tracker: Tracker; onChange?: SectionChange }) {
  const update = useUpdateTracker()
  const isOwner = tracker.myRole === 'OWNER'
  const editable = isOwner && !tracker.archived
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    trigger,
    reset,
    setError,
    getValues,
    formState: { errors, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: tracker.name,
      description: tracker.description ?? '',
      cutoffDay1: tracker.cutoffDay1 ? String(tracker.cutoffDay1) : '',
      cutoffDay2: tracker.cutoffDay2 ? String(tracker.cutoffDay2) : '',
      counterpartyName: tracker.counterpartyName ?? '',
    },
  })

  const latest = useRef({ validate: () => trigger(), save: () => onSubmit(getValues()) })
  useEffect(() => {
    latest.current = { validate: () => trigger(), save: () => onSubmit(getValues()) }
  })
  useEffect(() => onChange?.({ dirty: isDirty, validate: () => latest.current.validate(), save: () => latest.current.save() }), [isDirty, onChange])

  async function onSubmit(v: Values): Promise<boolean> {
    setFormError(null)
    try {
      const saved = await update.mutateAsync({
        id: tracker.id,
        input: {
          name: v.name.trim(),
          description: v.description.trim(),
          ...(tracker.type === 'BUDGET' && tracker.cadence !== 'MONTHLY' && v.cutoffDay1
            ? { cutoffDay1: Number(v.cutoffDay1), cutoffDay2: Number(v.cutoffDay2) }
            : {}),
          ...(tracker.type === 'DEBT' ? { counterpartyName: v.counterpartyName.trim() } : {}),
        },
      })
      reset({
        name: saved.name,
        description: saved.description ?? '',
        cutoffDay1: saved.cutoffDay1 ? String(saved.cutoffDay1) : '',
        cutoffDay2: saved.cutoffDay2 ? String(saved.cutoffDay2) : '',
        counterpartyName: saved.counterpartyName ?? '',
      })
      return true
    } catch (e) {
      setFormError(applyApiError(e, setError))
      return false
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {!isOwner && <Alert>Only the owner can change these. You can see them here.</Alert>}
      {tracker.archived && isOwner && <Alert>This tracker is archived. Restore it below to change its settings.</Alert>}
      <form onSubmit={(e) => e.preventDefault()} noValidate className="flex flex-col gap-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField label="Name" error={errors.name?.message}>
          <Input autoComplete="off" disabled={!editable} {...register('name')} />
        </FormField>
        <FormField label="Note" hint="Optional. Shown under the name." error={errors.description?.message}>
          <Input autoComplete="off" disabled={!editable} {...register('description')} />
        </FormField>

        {tracker.type === 'BUDGET' && tracker.cadence === 'MONTHLY' && (
          <p className="text-sm text-muted-foreground">
            This budget is made once a month, so it has no cutoff days. Its expense tracker can still be viewed by cutoff.
          </p>
        )}

        {tracker.type === 'BUDGET' && tracker.cadence !== 'MONTHLY' && (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="First cutoff day" error={errors.cutoffDay1?.message}>
                <Input inputMode="numeric" disabled={!editable} {...register('cutoffDay1')} />
              </FormField>
              <FormField label="Second cutoff day" error={errors.cutoffDay2?.message}>
                <Input inputMode="numeric" disabled={!editable} {...register('cutoffDay2')} />
              </FormField>
            </div>
            <p className="text-xs text-muted-foreground">
              The 1st cutoff runs from the 1st to the first day. The 2nd runs on to the end of the month. A change applies to cutoffs made from now
              on.
            </p>
          </div>
        )}

        {tracker.type === 'DEBT' && tracker.scope === 'PERSONAL' && (
          <FormField label={tracker.debtDirection === 'I_OWE' ? 'Who you owe' : 'Who owes you'} error={errors.counterpartyName?.message}>
            <Input autoComplete="off" disabled={!editable} {...register('counterpartyName')} />
          </FormField>
        )}
      </form>

      <dl className="flex flex-col divide-y divide-border border-t border-border pt-2">
        <Fact label="Type">{TRACKER_TYPE_LABEL[tracker.type]}</Fact>
        {tracker.type === 'DEBT' && <Fact label="Direction">{tracker.debtDirection === 'I_OWE' ? 'I owe them' : 'They owe me'}</Fact>}
        <Fact label="Shared">{tracker.scope === 'SHARED' ? 'Yes, with other people' : 'No, only you'}</Fact>
        <Fact label="Your role">{TRACKER_ROLE_LABEL[tracker.myRole]}</Fact>
        <Fact label="Created">{new Date(tracker.createdAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })}</Fact>
        {tracker.parentTrackerId && (
          <Fact label="Budget">
            <Link to={ROUTES.tracker(tracker.parentTrackerId)} className="font-semibold text-primary underline">
              Open the budget
            </Link>
          </Fact>
        )}
      </dl>
    </div>
  )
}
