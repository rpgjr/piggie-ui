import { FiArrowLeft } from 'react-icons/fi'
import { Link, useParams } from 'react-router-dom'
import { Alert, Spinner } from '@/components/common/feedback'
import { PlanDetails } from '@/components/installment/PlanDetails'
import { ROUTES } from '@/constants/routes'
import { useInstallments } from '@/hooks/useInstallments'
import { useTracker } from '@/hooks/useTrackers'

/** One installment plan on its own page: its totals and the month-by-month table. */
export function PlanPage() {
  const params = useParams()
  const trackerId = Number(params.id)
  const planId = Number(params.planId)
  const tracker = useTracker(trackerId)
  const plans = useInstallments(trackerId)

  if (tracker.isPending || plans.isPending) return <Spinner label="Loading plan" />
  const plan = plans.data?.find((p) => p.id === planId)
  if (tracker.isError || !tracker.data || !plan) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="error">That plan does not exist, or it was removed.</Alert>
        <div>
          <Link to={ROUTES.tracker(trackerId)} className="font-medium underline">
            Back to the tracker
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 pb-10">
      <Link
        to={ROUTES.tracker(trackerId)}
        className="inline-flex min-h-11 w-fit items-center gap-2 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <FiArrowLeft aria-hidden size={18} /> {tracker.data.name}
      </Link>
      <PlanDetails trackerId={trackerId} plan={plan} canEdit={tracker.data.canEdit && !tracker.data.archived} />
    </div>
  )
}
