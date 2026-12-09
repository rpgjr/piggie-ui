import { useMemo } from 'react'
import { ChartBox, Fact } from '@/components/dashboard/ChartBox'
import { TrajectoryChart } from '@/components/dashboard/charts/TrajectoryChart'
import type { Dashboard } from '@/types/dashboard'
import { formatPeso } from '@/utils/money'
import { savingsPlan } from '@/utils/savings'

/** What the saved budgets set aside, and where that goes in a year if the person keeps doing it. */
export function SavingsPanel({ data }: { data: Dashboard }) {
  const plan = useMemo(() => savingsPlan(data.savings.months), [data.savings.months])
  if (plan.perMonth === 0 && plan.savedSoFar === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No savings are planned yet. Add items to the Savings section of a budget and save it. This chart then shows how much you will have if you keep it up.
      </p>
    )
  }
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-6">
      <div className="flex min-h-0 flex-1 flex-col gap-1">
        <h2 className="text-sm font-semibold">
          Savings, if you carry on <span className="font-normal text-muted-foreground">(dashed is a projection)</span>
        </h2>
        <ChartBox>{({ width, height }) => <TrajectoryChart points={plan.points} width={width} height={height} />}</ChartBox>
      </div>
      <dl className="grid grid-cols-3 content-start gap-3 lg:grid-cols-1">
        <Fact label="Set aside each month" value={formatPeso(plan.perMonth)} note="Average of your last saved budgets" />
        <Fact label="In 6 months" value={formatPeso(plan.in6)} tone="text-primary" />
        <Fact label="In 12 months" value={formatPeso(plan.in12)} tone="text-primary" />
      </dl>
    </div>
  )
}
