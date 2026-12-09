import { FiArrowLeft, FiSettings } from 'react-icons/fi'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Badge } from '@/components/common/badge'
import { Alert, Spinner } from '@/components/common/feedback'
import { BudgetView } from '@/components/budget/BudgetView'
import { DebtView } from '@/components/debt/DebtView'
import { ExpenseView } from '@/components/expense/ExpenseView'
import { InstallmentView } from '@/components/installment/InstallmentView'
import { SubscriptionView } from '@/components/subscription/SubscriptionView'
import { ROUTES } from '@/constants/routes'
import { TRACKER_ROLE_LABEL, TRACKER_TYPE_LABEL } from '@/constants/tracker'
import { useTracker } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'

const headerButtonBase =
  'inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const headerButton = `${headerButtonBase} px-4`
/** A square icon-only button for a phone. */
const headerIconButton = `${headerButtonBase} w-11 shrink-0 justify-center`

export function TrackerPage() {
  const id = Number(useParams().id)
  // The cutoff being looked at (?month=&slot=) goes with the link, so the budget opens on the same one.
  const { search } = useLocation()
  const tracker = useTracker(id)

  if (tracker.isPending) return <Spinner label="Loading tracker" />
  if (tracker.isError || !tracker.data) {
    const notFound = tracker.error instanceof ApiError && tracker.error.status === 404
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="error">{notFound ? 'That tracker does not exist, or you are not a member.' : 'Could not load the tracker.'}</Alert>
        <div>
          <Link to={ROUTES.home} className="font-medium underline">
            Back to trackers
          </Link>
        </div>
      </div>
    )
  }

  const t = tracker.data
  // Back goes to the list the tracker lives in, not to the dashboard.
  const back = t.archived
    ? { to: ROUTES.archived, label: 'Archived' }
    : t.scope === 'SHARED'
      ? { to: ROUTES.shared, label: 'Shared' }
      : { to: ROUTES.personal, label: 'Personal' }

  // On a phone the actions sit on the same row as the back link and Settings is only an icon. From sm up they sit beside the title.
  const actions = (compact: boolean) => (
    <div className={compact ? 'flex items-center gap-2 sm:hidden' : 'hidden flex-wrap gap-2 sm:flex'}>
      {t.type === 'EXPENSE' && t.parentTrackerId && (
        <Link
          to={`${ROUTES.tracker(t.parentTrackerId)}${search}`}
          className={`${headerButton} border-primary/40 bg-primary/15 text-primary hover:bg-primary/25`}
        >
          <FiArrowLeft aria-hidden size={18} /> Budget
        </Link>
      )}
      <Link to={ROUTES.trackerSettings(t.id)} aria-label={compact ? 'Settings' : undefined} className={compact ? headerIconButton : headerButton}>
        <FiSettings aria-hidden size={compact ? 28 : 18} /> {!compact && 'Settings'}
      </Link>
    </div>
  )

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <Link to={back.to} className="inline-flex h-11 w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <FiArrowLeft aria-hidden /> {back.label}
        </Link>
        {actions(true)}
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="break-words text-2xl font-bold">{t.name}</h1>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="primary">{TRACKER_TYPE_LABEL[t.type]}</Badge>
            <Badge>{t.scope === 'SHARED' ? 'Shared' : 'Personal'}</Badge>
            <Badge>{TRACKER_ROLE_LABEL[t.myRole]}</Badge>
            {t.archived && <Badge tone="warning">Archived</Badge>}
          </div>
          {t.description && <p className="text-muted-foreground">{t.description}</p>}
        </div>
        {actions(false)}
      </div>
      {!t.canEdit && <Alert>You can view this tracker but not change it.</Alert>}
      {t.type === 'BUDGET' && <BudgetView tracker={t} />}
      {t.type === 'EXPENSE' && <ExpenseView tracker={t} />}
      {t.type === 'DEBT' && <DebtView tracker={t} />}
      {t.type === 'INSTALLMENT' && <InstallmentView tracker={t} />}
      {t.type === 'SUBSCRIPTION' && <SubscriptionView tracker={t} />}
    </section>
  )
}
