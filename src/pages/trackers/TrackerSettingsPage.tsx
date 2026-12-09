import { FiArrowLeft } from 'react-icons/fi'
import { Link, useParams } from 'react-router-dom'
import { Alert, Spinner } from '@/components/common/feedback'
import { MembersPanel } from '@/components/members/MembersPanel'
import { ArchiveSettings } from '@/components/settings/ArchiveSettings'
import { BudgetCopySettings } from '@/components/settings/BudgetCopySettings'
import { GeneralSettings } from '@/components/settings/GeneralSettings'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { ROUTES } from '@/constants/routes'
import { useTracker } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'

/** Everything about one tracker that is not its day-to-day content: name, note, members, copying, archiving. */
export function TrackerSettingsPage() {
  const id = Number(useParams().id)
  const tracker = useTracker(id)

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
  const isOwner = t.myRole === 'OWNER'

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <Link to={ROUTES.tracker(t.id)} className="inline-flex h-11 w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <FiArrowLeft aria-hidden /> {t.name}
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Everything about this tracker, in one place.</p>
      </div>

      <SettingsSection title="General" description="The name and note people see, and the settings of this kind of tracker.">
        <GeneralSettings tracker={t} />
      </SettingsSection>

      <SettingsSection title="Members" description="Contributors can add and edit. Viewers can only look.">
        <MembersPanel tracker={t} />
      </SettingsSection>

      {t.type === 'BUDGET' && t.canEdit && !t.archived && (
        <SettingsSection title="Use a budget for other months" description="Copy one cutoff's budget to other months, or make it repeat. Nothing is copied unless you choose it.">
          <BudgetCopySettings tracker={t} />
        </SettingsSection>
      )}

      {isOwner && (
        <SettingsSection title="Archive" description="Hide this tracker from your lists. Its data is kept." danger>
          <ArchiveSettings tracker={t} />
        </SettingsSection>
      )}
    </div>
  )
}
