import { useCallback, useMemo, useRef, useState } from 'react'
import { FiArrowLeft } from 'react-icons/fi'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/common/button'
import { Alert, Spinner } from '@/components/common/feedback'
import { ConfirmModal, UnsavedChangesModal } from '@/components/common/modal'
import { MembersPanel } from '@/components/members/MembersPanel'
import { ArchiveSettings } from '@/components/settings/ArchiveSettings'
import { BudgetCopySettings } from '@/components/settings/BudgetCopySettings'
import { ExpenseViewSettings } from '@/components/settings/ExpenseViewSettings'
import { GeneralSettings } from '@/components/settings/GeneralSettings'
import type { SectionChange, SectionHandle } from '@/components/settings/sectionHandle'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { ROUTES } from '@/constants/routes'
import { useTracker } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'

/** Everything about one tracker that is not its day-to-day content: name, note, members, copying, archiving. */
export function TrackerSettingsPage() {
  const id = Number(useParams().id)
  const tracker = useTracker(id)
  // Each section reports whether it changed. One Save button at the bottom saves all of them after one confirmation.
  const sections = useRef<Record<string, SectionHandle>>({})
  const [dirty, setDirty] = useState<Record<string, boolean>>({})
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const report = useCallback(
    (key: string): SectionChange =>
      (handle) => {
        sections.current[key] = handle
        setDirty((d) => (d[key] === handle.dirty ? d : { ...d, [key]: handle.dirty }))
      },
    [],
  )
  const markGeneral = useMemo(() => report('general'), [report])
  const markViews = useMemo(() => report('views'), [report])
  const changed = Object.keys(dirty).filter((k) => dirty[k])

  if (tracker.isPending) return <Spinner label="Loading settings" />
  if (tracker.isError || !tracker.data) {
    const notFound = tracker.error instanceof ApiError && tracker.error.status === 404
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="error">{notFound ? 'That tracker does not exist, or you are not a member.' : 'Could not load the tracker.'}</Alert>
        <Link to={ROUTES.home} className="w-fit font-medium underline">
          Back to the dashboard
        </Link>
      </div>
    )
  }
  const t = tracker.data

  async function askToSave() {
    const checks = await Promise.all(changed.map((k) => sections.current[k].validate()))
    if (checks.every(Boolean)) setConfirming(true)
  }
  async function saveAll() {
    setSaving(true)
    let ok = true
    for (const k of changed) ok = (await sections.current[k].save()) && ok
    setSaving(false)
    setConfirming(false)
    return ok
  }
  const isOwner = t.myRole === 'OWNER'

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <UnsavedChangesModal dirty={changed.length > 0 && !saving} />
      <Link to={ROUTES.tracker(t.id)} className="inline-flex h-11 w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <FiArrowLeft aria-hidden /> {t.name}
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Everything about this tracker, in one place.</p>
      </div>

      <SettingsSection title="General" description="The name and note people see, and the settings of this kind of tracker.">
        <GeneralSettings tracker={t} onChange={markGeneral} />
      </SettingsSection>

      <SettingsSection title="Members" description="Contributors can add and edit. Viewers can only look.">
        <MembersPanel tracker={t} />
      </SettingsSection>

      {t.type === 'BUDGET' && t.canEdit && !t.archived && (
        <SettingsSection
          title="Use a budget for other months"
          description="Copy one cutoff's budget to other months, or make it repeat. Nothing is copied unless you choose it."
        >
          <BudgetCopySettings tracker={t} />
        </SettingsSection>
      )}

      {t.type === 'EXPENSE' && t.parentTrackerId !== null && (
        <SettingsSection title="Spending views" description="Choose which tabs show on this tracker. Both is the default.">
          <ExpenseViewSettings tracker={t} onChange={markViews} />
        </SettingsSection>
      )}

      {isOwner && (
        <SettingsSection title="Archive" description="Hide this tracker from your lists. Its data is kept for 30 days, then deleted for good." danger>
          <ArchiveSettings tracker={t} />
        </SettingsSection>
      )}

      {changed.length > 0 && (
        <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-lg">
          <span className="text-sm text-muted-foreground">You have unsaved changes.</span>
          <Button onClick={askToSave} disabled={saving}>
            Save changes
          </Button>
        </div>
      )}
      <ConfirmModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Save these changes?"
        description="Every change on this page is saved and applies right away."
        confirmLabel="Save changes"
        busy={saving}
        onConfirm={saveAll}
      />
    </div>
  )
}
