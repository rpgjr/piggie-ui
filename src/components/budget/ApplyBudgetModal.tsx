import { FormActions, FormSection } from '@/components/common/form'
import { useState } from 'react'
import { Button } from '@/components/common/button'
import { Alert, toast } from '@/components/common/feedback'
import { Modal } from '@/components/common/modal'
import { MultiSelect } from '@/components/common/select'
import { useApplyBudget, useApplyPreview } from '@/hooks/useBudget'
import { ApiError } from '@/services/api'
import { cn } from '@/utils/cn'
import { monthKey, monthLabel, shortMonthLabel } from '@/utils/dates'

type Mode = 'CHOOSE' | 'ALL' | 'FIRST' | 'SECOND'

/** The most months that can be picked by hand. */
const PICKABLE = 24

interface ApplyBudgetFormProps {
  trackerId: number
  year: number
  month0: number
  slot: 1 | 2
  /** A monthly budget copies whole months, so there are no cutoffs to pick. */
  monthly: boolean
  onClose: () => void
}

const checkbox = 'size-5 shrink-0 accent-primary'

function monthsFrom(year: number, month0: number, start: number, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(year, month0 + start + i, 1)
    return { value: monthKey(d.getFullYear(), d.getMonth()), label: shortMonthLabel(d.getFullYear(), d.getMonth()) }
  })
}

function ApplyBudgetForm({ trackerId, year, month0, slot, monthly, onClose }: ApplyBudgetFormProps) {
  const apply = useApplyBudget(trackerId, monthKey(year, month0), slot)
  const pickable = monthsFrom(year, month0, 1, PICKABLE)
  const from = monthLabel(year, month0)
  const [mode, setMode] = useState<Mode>('CHOOSE')
  const [picked, setPicked] = useState<string[]>([])
  const [overwrite, setOverwrite] = useState(false)
  const [publish, setPublish] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cutoff = slot === 1 ? '1st' : '2nd'
  const unit = monthly ? 'month' : 'cutoff'
  const slots = monthly ? [1] : mode === 'ALL' ? [1, 2] : mode === 'FIRST' ? [1] : mode === 'SECOND' ? [2] : [slot]
  const repeat = mode !== 'CHOOSE'
  const months = repeat ? [] : picked
  const ready = repeat || picked.length > 0
  const preview = useApplyPreview(trackerId, monthKey(year, month0), slot, months, slots, repeat, ready)
  const existing = preview.data?.skipped.length ?? 0

  async function submit() {
    setError(null)
    try {
      const result = await apply.mutateAsync({ months, slots, repeat, overwrite, publish })
      const n = (count: number) => `${count} ${unit}${count === 1 ? '' : 's'}`
      toast.success(result.repeating ? `This budget now repeats from ${from} on, with no end date.` : `Copied to ${n(result.applied.length)}.`)
      if (result.skipped.length > 0) {
        toast.warning(
          `${n(result.skipped.length)} already had a budget and ${result.skipped.length === 1 ? 'was' : 'were'} left as ${result.skipped.length === 1 ? 'it is' : 'they are'}.`,
        )
      }
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server.')
    }
  }

  const options: { value: Mode; title: string; hint: string }[] = monthly
    ? [
        { value: 'CHOOSE', title: 'Months I choose', hint: 'The months you pick.' },
        { value: 'ALL', title: 'Every month from now', hint: `Every month from ${from} on, with no end.` },
      ]
    : [
        { value: 'CHOOSE', title: 'Months I choose', hint: `The ${cutoff} cutoff of the months you pick.` },
        { value: 'ALL', title: 'All cutoffs, every month from now', hint: `Both cutoffs of every month from ${from} on, with no end.` },
        { value: 'FIRST', title: 'All 1st cutoffs, every month from now', hint: `The 1st cutoff of every month from ${from} on, with no end.` },
        { value: 'SECOND', title: 'All 2nd cutoffs, every month from now', hint: `The 2nd cutoff of every month from ${from} on, with no end.` },
      ]

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">
        This copies the <span className="font-medium text-foreground">{monthly ? 'monthly' : `${cutoff} cutoff`}</span> budget of{' '}
        {monthLabel(year, month0)}. Every copy is separate, so you can change one without touching the others.
      </p>

      <FormSection title="Apply it to">
        <div role="radiogroup" aria-label="Apply it to" className="flex flex-col gap-2">
          {options.map((o) => (
            <label
              key={o.value}
              className={cn(
                'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3',
                mode === o.value ? 'border-primary bg-primary/5' : 'border-border',
              )}
            >
              <input type="radio" name="mode" className={cn(checkbox, 'mt-0.5')} checked={mode === o.value} onChange={() => setMode(o.value)} />
              <span className="flex flex-col">
                <span className="text-sm font-medium">{o.title}</span>
                <span className="text-xs text-muted-foreground">{o.hint}</span>
              </span>
            </label>
          ))}
        </div>

        {mode === 'CHOOSE' && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="apply-months" className="text-sm font-semibold">
              Months
            </label>
            <MultiSelect
              id="apply-months"
              aria-label="Months to copy the budget to"
              options={pickable}
              value={picked}
              onValueChange={setPicked}
              placeholder="Pick one or more months"
            />
          </div>
        )}
      </FormSection>

      <FormSection title="Options">
        <div className="flex flex-col gap-1">
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" className={cn(checkbox, 'mt-0.5')} checked={publish} onChange={(e) => setPublish(e.target.checked)} />
            <span>
              Also create their expense trackers
              <span className="block text-xs text-muted-foreground">
                {repeat
                  ? `Made on the first day of each ${unit}, so it is ready to log spending in.`
                  : `So each ${unit} is ready to log spending in.`}
              </span>
            </span>
          </label>
          <label
            className={cn(
              'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm',
              overwrite ? 'border-destructive/50 bg-destructive/5' : 'border-border',
            )}
          >
            <input type="checkbox" className={cn(checkbox, 'mt-0.5')} checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} />
            <span>
              <span className="font-medium">Override months that already have a budget</span>
              <span className="block text-xs text-muted-foreground" aria-live="polite">
                {!ready
                  ? 'Off: months that already have a budget are left as they are.'
                  : preview.isPending
                    ? 'Checking which months already have a budget…'
                    : existing === 0
                      ? `None of these ${unit}s has a budget yet, so there is nothing to override.`
                      : overwrite
                        ? `On: the ${existing} ${unit}${existing === 1 ? '' : 's'} that already ${existing === 1 ? 'has' : 'have'} a budget will get this one instead. Spending already logged stays.`
                        : `Off: the ${existing} ${unit}${existing === 1 ? '' : 's'} that already ${existing === 1 ? 'has' : 'have'} a budget ${existing === 1 ? 'stays' : 'stay'} as ${existing === 1 ? 'it is' : 'they are'}.`}
              </span>
            </span>
          </label>
        </div>
      </FormSection>

      {error && <Alert tone="error">{error}</Alert>}
      <FormActions>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={apply.isPending || !ready}>
          {apply.isPending
            ? 'Saving…'
            : !ready
              ? 'Pick a month'
              : repeat
                ? `Repeat from ${from}`
                : `Copy to ${picked.length} cutoff${picked.length === 1 ? '' : 's'}`}
        </Button>
      </FormActions>
    </div>
  )
}

export function ApplyBudgetModal({
  trackerId,
  year,
  month0,
  slot,
  monthly,
  open,
  onOpenChange,
}: Omit<ApplyBudgetFormProps, 'onClose'> & { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Use this budget for other months"
      description="Nothing is copied unless you choose it here."
    >
      <ApplyBudgetForm trackerId={trackerId} year={year} month0={month0} slot={slot} monthly={monthly} onClose={() => onOpenChange(false)} />
    </Modal>
  )
}
