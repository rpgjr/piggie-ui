import { Fragment, useEffect, useState } from 'react'
import { FiExternalLink, FiPlus } from 'react-icons/fi'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AddSectionForm } from '@/components/budget/AddSectionForm'
import { BudgetSectionCard } from '@/components/budget/BudgetSectionCard'
import { BudgetTiles } from '@/components/budget/BudgetTiles'
import { CardsCard } from '@/components/budget/CardsCard'
import { BudgetSummary, type SaveState } from '@/components/budget/BudgetSummary'
import { CutoffBar, type Cutoff } from '@/components/budget/CutoffBar'
import { Button } from '@/components/common/button'
import { Alert, Spinner, toast } from '@/components/common/feedback'
import { ConfirmModal } from '@/components/common/modal'
import { ROUTES } from '@/constants/routes'
import { useCards } from '@/hooks/useCards'
import {
  useAddDefaults,
  useAddSection,
  useBudgetPeriod,
  useBudgetSetup,
  useCreateExpense,
  useRemoveSection,
  useSaveBudget,
  useStopRepeat,
} from '@/hooks/useBudget'
import { ApiError } from '@/services/api'
import type { BudgetPeriod } from '@/types/budget'
import type { Tracker } from '@/types/tracker'
import { draftFrom, draftTotals, isDirty, newKey, toSaveItems, type DraftItem } from '@/utils/budgetDraft'
import { parseAmount } from '@/utils/budgetTotals'
import { cn } from '@/utils/cn'
import { cutoffQuery, readCutoff } from '@/utils/cutoffParams'
import { monthKey, monthLabel } from '@/utils/dates'
import { formatPeso } from '@/utils/money'

const message = (e: unknown) => (e instanceof ApiError ? e.message : 'Could not reach the server.')

interface EditorProps {
  tracker: Tracker
  cutoff: Cutoff
  period: BudgetPeriod
  /** Tells the page whether there are unsaved changes, so it can ask before they are thrown away. */
  onDirtyChange: (dirty: boolean) => void
}

/**
 * The budget of one cutoff. Everything typed here, new items and removed ones included, stays on this screen until
 * Save budget is clicked. Then it is saved in one step, and the budget's expense tracker (if it has one) is updated.
 */
function BudgetEditor({ tracker, cutoff, period, onDirtyChange }: EditorProps) {
  const monthly = tracker.cadence === 'MONTHLY'
  const month = monthKey(cutoff.year, cutoff.month0)
  const canEdit = tracker.canEdit && !tracker.archived
  const navigate = useNavigate()
  const cards = useCards(tracker.id)
  const [draft, setDraft] = useState<DraftItem[]>(() => draftFrom(period))
  // The budget changed on the server (for example money in added an income item). Show it now, unless there are unsaved edits.
  const [base, setBase] = useState(period)
  if (period !== base) {
    if (!isDirty(draft, base)) setDraft(draftFrom(period))
    setBase(period)
  }
  const [removingSection, setRemovingSection] = useState<{ id: number; name: string } | null>(null)
  const [addingSection, setAddingSection] = useState(false)
  const [stopping, setStopping] = useState(false)

  const save = useSaveBudget(tracker.id, month, cutoff.slot)
  const createExpense = useCreateExpense(tracker.id, month, cutoff.slot)
  const addSection = useAddSection(tracker.id)
  const removeSection = useRemoveSection(tracker.id)
  const stopRepeat = useStopRepeat(tracker.id)

  const sectionIds = period.sections.map((s) => s.id)
  const visible = draft.filter((d) => sectionIds.includes(d.sectionId))
  const dirty = isDirty(draft, period)
  const invalid = visible.some((d) => parseAmount(d.amount) === null || d.name.trim() === '')
  const totals = draftTotals(period.sections, visible)
  const saved = period.stored && period.status === 'SAVED'
  const state: SaveState = !saved ? 'not-saved' : dirty ? 'unsaved-changes' : 'saved'
  const hasExpense = period.expenseTrackerId !== null
  const busy = save.isPending || createExpense.isPending
  // A budget with no items is worth saving: money in is not budgeted, so a new budget can start empty.
  const canSave = canEdit && !busy && (dirty || !saved)

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])
  useEffect(() => () => onDirtyChange(false), [onDirtyChange])
  // Closing the tab with unsaved changes asks first.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function saveBudget() {
    if (invalid) return void toast.warning('Check the names and amounts marked in red.')
    try {
      const result = await save.mutateAsync(toSaveItems(draft, sectionIds))
      setDraft(draftFrom(result))
      toast.success(hasExpense ? 'Budget saved. Its expense tracker was updated too.' : 'Budget saved.')
    } catch (e) {
      toast.error(message(e))
    }
  }

  async function makeExpense() {
    try {
      const result = await createExpense.mutateAsync()
      if (result.expenseTrackerId) navigate(`${ROUTES.tracker(result.expenseTrackerId)}${cutoffQuery(cutoff)}`)
    } catch (e) {
      toast.error(message(e))
    }
  }

  async function confirmRemoveSection() {
    if (!removingSection) return
    try {
      await removeSection.mutateAsync(removingSection.id)
      setRemovingSection(null)
    } catch (e) {
      setRemovingSection(null)
      toast.error(message(e))
    }
  }

  const saveButton = (
    <Button size="lg" onClick={saveBudget} disabled={!canSave} className="w-full">
      {save.isPending ? 'Saving…' : 'Save budget'}
    </Button>
  )

  return (
    <div className="flex flex-col gap-4 pb-28 lg:pb-0">
      {period.repeats && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
          <span>
            <span className="font-semibold">Repeats every month</span> from{' '}
            {monthLabel(Number(period.repeats.startMonth.slice(0, 4)), Number(period.repeats.startMonth.slice(5)) - 1)} on (
            {monthly
              ? 'every month'
              : period.repeats.slots === 'BOTH'
                ? 'both cutoffs'
                : period.repeats.slots === 'FIRST'
                  ? 'every 1st cutoff'
                  : 'every 2nd cutoff'}
            ), with no end.
          </span>
          {canEdit && (
            <Button variant="outline" size="sm" onClick={() => setStopping(true)}>
              Stop repeating
            </Button>
          )}
        </div>
      )}
      <BudgetTiles trackerId={tracker.id} totals={totals} />
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <aside className="flex flex-col gap-3 lg:sticky lg:top-20 lg:order-2">
          <BudgetSummary totals={totals} state={state} monthly={monthly} cards={(cards.data ?? []).filter((c) => c.includeInBudget)}>
            {canEdit && <div className="hidden lg:block">{saveButton}</div>}
            {canEdit && dirty && <p className="text-xs text-muted-foreground">Nothing is saved until you click Save budget.</p>}
            {hasExpense ? (
              <>
                <Link
                  to={`${ROUTES.tracker(period.expenseTrackerId!)}${cutoffQuery(cutoff)}`}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <FiExternalLink aria-hidden size={18} /> Open expense tracker
                </Link>
                <p className="text-xs text-muted-foreground">It is updated each time you save this budget.</p>
              </>
            ) : (
              canEdit && (
                <>
                  <Button variant="outline" className="w-full" disabled={!saved || dirty || busy} onClick={makeExpense}>
                    <FiPlus aria-hidden size={18} /> {createExpense.isPending ? 'Creating…' : 'Create expense tracker'}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    {!saved || dirty
                      ? 'Save the budget first.'
                      : monthly
                        ? 'A budget has one expense tracker, for all its months.'
                        : 'A budget has one expense tracker, for all its cutoffs.'}
                  </p>
                </>
              )
            )}
          </BudgetSummary>
        </aside>

        <div className="flex flex-col gap-4 lg:order-1">
          {period.sections.map((section) => {
            const items = visible.filter((d) => d.sectionId === section.id)
            return (
              <Fragment key={section.id}>
                <BudgetSectionCard
                  monthly={monthly}
                  section={section}
                  items={items}
                  canEdit={canEdit}
                  total={section.kind === 'INCOME' ? section.total : items.reduce((t, d) => t + (parseAmount(d.amount) ?? 0), 0)}
                  onAmount={(key, text) => setDraft((prev) => prev.map((d) => (d.key === key ? { ...d, amount: text } : d)))}
                  onName={(key, text) => setDraft((prev) => prev.map((d) => (d.key === key ? { ...d, name: text } : d)))}
                  onAddItem={(sectionId, name, amount) => setDraft((prev) => [...prev, { key: newKey(), id: null, sectionId, name, amount }])}
                  onRemoveItem={(key) => setDraft((prev) => prev.filter((d) => d.key !== key))}
                  onRemoveSection={(id, name) => setRemovingSection({ id, name })}
                />
                {section.kind === 'INCOME' && <CardsCard trackerId={tracker.id} canEdit={canEdit} />}
              </Fragment>
            )
          })}
          {canEdit &&
            (addingSection ? (
              <AddSectionForm
                busy={addSection.isPending}
                onAdd={async (name, kind) => {
                  await addSection.mutateAsync({ name, kind })
                  setAddingSection(false)
                }}
              />
            ) : (
              <Button variant="outline" className="w-full border-dashed text-muted-foreground" onClick={() => setAddingSection(true)}>
                <FiPlus aria-hidden size={18} /> Add a section
              </Button>
            ))}
        </div>
      </div>

      {canEdit && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-5xl items-center gap-3">
            <div className="flex min-w-0 flex-col">
              <span className="text-xs text-muted-foreground">{dirty ? 'Excess · unsaved' : 'Excess'}</span>
              <span className={cn('truncate text-lg font-bold tabular-nums', totals.excess < 0 ? 'text-destructive' : 'text-primary')}>
                {formatPeso(totals.excess)}
              </span>
            </div>
            <div className="ml-auto w-44 shrink-0">{saveButton}</div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={stopping}
        onOpenChange={setStopping}
        title="Stop repeating this budget?"
        description="Cutoffs already made from it stay as they are. Later ones are no longer made automatically."
        confirmLabel="Stop repeating"
        busy={stopRepeat.isPending}
        onConfirm={async () => {
          if (period.repeats) {
            try {
              await stopRepeat.mutateAsync(period.repeats.seriesId)
            } catch (e) {
              toast.error(message(e))
            }
          }
          setStopping(false)
        }}
      />
      <ConfirmModal
        open={removingSection !== null}
        onOpenChange={(open) => !open && setRemovingSection(null)}
        title={removingSection ? `Remove ${removingSection.name}?` : 'Remove'}
        description="The section and its items leave the budget in every cutoff. This is saved right away. Expense trackers already created keep theirs."
        confirmLabel="Remove"
        busy={removeSection.isPending}
        onConfirm={confirmRemoveSection}
      />
    </div>
  )
}

/** The Budget tracker: pick a month and cutoff, edit its items and amounts, then click Save budget. */
export function BudgetView({ tracker }: { tracker: Tracker }) {
  const cutoffDay1 = tracker.cutoffDay1 ?? 15
  const [params, setParams] = useSearchParams()
  const monthly = tracker.cadence === 'MONTHLY'
  const [cutoff, setCutoff] = useState<Cutoff>(() => readCutoff(params, cutoffDay1, monthly))
  // The address always names the cutoff on screen, so a link or a refresh lands on the same one.
  const go = (c: Cutoff) => {
    setCutoff(c)
    setParams({ month: monthKey(c.year, c.month0), slot: String(c.slot) }, { replace: true })
  }
  const [pending, setPending] = useState<Cutoff | null>(null)
  const [dirty, setDirty] = useState(false)
  const month = monthKey(cutoff.year, cutoff.month0)
  const setup = useBudgetSetup(tracker.id)
  const period = useBudgetPeriod(tracker.id, month, cutoff.slot)
  const addDefaults = useAddDefaults(tracker.id)
  const [setupError, setSetupError] = useState<string | null>(null)
  const canEdit = tracker.canEdit && !tracker.archived

  if (setup.isPending) return <Spinner label="Loading budget" />
  if (setup.isError) return <Alert tone="error">{message(setup.error)}</Alert>

  if (setup.data.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-bold">Set up your budget</h2>
          <p className="max-w-prose text-muted-foreground">
            A budget is made of sections, like Income, Savings, Expenses and Allowance.{' '}
            {monthly
              ? 'Each month then gets its own items and amounts, because what you earn and spend changes from one month to the next.'
              : 'Each cutoff then gets its own items and amounts, because what you earn and spend changes from one cutoff to the next.'}
          </p>
        </div>
        {setupError && <Alert tone="error">{setupError}</Alert>}
        {canEdit ? (
          <Button size="lg" disabled={addDefaults.isPending} onClick={() => addDefaults.mutateAsync().catch((e) => setSetupError(message(e)))}>
            Start with the usual sections
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">The owner has not set this budget up yet.</p>
        )}
      </div>
    )
  }

  // Moving to another cutoff with unsaved changes asks first, so nothing is lost by accident.
  const move = (next: Cutoff) => (dirty ? setPending(next) : go(next))

  return (
    <div className="flex flex-col gap-5">
      <CutoffBar value={cutoff} cutoffDay1={cutoffDay1} onChange={move} monthly={monthly} />
      {period.isError && <Alert tone="error">{message(period.error)}</Alert>}
      {period.isPending && <Spinner label={monthly ? 'Loading month' : 'Loading cutoff'} />}
      {period.data && (
        <BudgetEditor
          key={`${period.data.month}-${period.data.slot}`}
          tracker={tracker}
          cutoff={cutoff}
          period={period.data}
          onDirtyChange={setDirty}
        />
      )}
      <ConfirmModal
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title="Discard unsaved changes?"
        description={`You changed this ${monthly ? 'month' : 'cutoff'}'s budget but did not save it. Going to another ${monthly ? 'month' : 'cutoff'} throws those changes away.`}
        confirmLabel="Discard changes"
        onConfirm={() => {
          if (pending) go(pending)
          setPending(null)
        }}
      />
    </div>
  )
}
