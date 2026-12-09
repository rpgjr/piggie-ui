import { FiArrowDownRight, FiArrowUpRight } from 'react-icons/fi'
import { ChartBox, Fact } from '@/components/dashboard/ChartBox'
import { DailyBars } from '@/components/dashboard/charts/DailyBars'
import type { Dashboard } from '@/types/dashboard'
import { formatPeso } from '@/utils/money'

/** How much was spent each day lately, where it goes, and how this month compares with the last. */
export function SpendingPanel({ data }: { data: Dashboard }) {
  const s = data.spending
  const diff = s.spent - s.lastMonthSpent
  const typed = s.need + s.want
  const top = s.top.slice(0, 3)
  const topMax = Math.max(1, ...top.map((t) => t.total))
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-6">
      <div className="flex min-h-0 flex-1 flex-col gap-1">
        <h2 className="text-sm font-semibold">Spent per day, last 14 days</h2>
        <ChartBox>{({ width, height }) => <DailyBars data={data.dailySpend} width={width} height={height} />}</ChartBox>
      </div>
      <div className="flex min-h-0 flex-col gap-3 overflow-hidden">
        <dl className="grid grid-cols-2 content-start gap-3 lg:grid-cols-1">
          <Fact
            label={`vs last month`}
            value={s.lastMonthSpent === 0 ? 'No data' : formatPeso(Math.abs(diff))}
            note={
              s.lastMonthSpent === 0 ? (
                'Nothing logged last month'
              ) : (
                <span className="inline-flex items-center gap-1">
                  {diff > 0 ? <FiArrowUpRight aria-hidden /> : <FiArrowDownRight aria-hidden />}
                  {diff > 0 ? 'more than' : 'less than'} {formatPeso(s.lastMonthSpent)}
                </span>
              )
            }
            tone={s.lastMonthSpent === 0 ? '' : diff > 0 ? 'text-destructive' : 'text-primary'}
          />
          <Fact label="Average a day" value={formatPeso(s.perDay)} note={`${s.monthLabel} so far`} />
        </dl>
        <div className="hidden min-h-0 flex-col gap-1.5 lg:flex">
          <h3 className="text-xs text-muted-foreground">Where it goes</h3>
          {top.length === 0 && <p className="text-sm text-muted-foreground">No spending yet.</p>}
          {top.map((t) => (
            <div key={t.name} className="flex flex-col gap-0.5">
              <div className="flex justify-between gap-2 text-sm">
                <span className="truncate">{t.name}</span>
                <span className="tabular-nums">{formatPeso(t.total)}</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(t.total / topMax) * 100}%` }} />
              </div>
            </div>
          ))}
          {typed > 0 && (
            <p className="text-xs text-muted-foreground">
              Needs {formatPeso(s.need)} · Wants {formatPeso(s.want)}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
