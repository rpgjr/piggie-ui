import { compactPeso, formatPeso } from '@/utils/money'
import { shortDay } from '@/utils/dates'

interface DailyBarsProps {
  data: { date: string; amount: number }[]
  width: number
  height: number
}

const PAD = { top: 12, right: 8, bottom: 22, left: 40 }

/** One bar per day, with the daily average as a dashed line. The biggest day is marked with its amount. */
export function DailyBars({ data, width, height }: DailyBarsProps) {
  if (width < 80 || height < 80) return null
  const plotW = width - PAD.left - PAD.right
  const plotH = height - PAD.top - PAD.bottom
  const max = Math.max(1, ...data.map((d) => d.amount))
  const top = niceCeil(max)
  const avg = data.reduce((t, d) => t + d.amount, 0) / Math.max(1, data.length)
  const step = plotW / data.length
  const barW = Math.max(4, Math.min(28, step * 0.62))
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH
  const peak = data.reduce((best, d, i) => (d.amount > data[best].amount ? i : best), 0)
  const labelEvery = step < 30 ? 3 : step < 44 ? 2 : 1

  return (
    <svg width={width} height={height} role="img" aria-label={`Spending per day for the last ${data.length} days. Average ${formatPeso(avg)} a day.`}>
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={PAD.left} x2={width - PAD.right} y1={y(top * f)} y2={y(top * f)} className="stroke-border" strokeWidth={1} />
          <text x={PAD.left - 6} y={y(top * f) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">
            {compactPeso(top * f)}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const x = PAD.left + step * i + (step - barW) / 2
        const h = (d.amount / top) * plotH
        return (
          <g key={d.date}>
            <rect x={x} y={PAD.top + plotH - h} width={barW} height={Math.max(h, d.amount > 0 ? 2 : 0)} rx={3} className={i === peak && d.amount > 0 ? 'fill-primary' : 'fill-primary/55'}>
              <title>{`${shortDay(d.date)}: ${formatPeso(d.amount)}`}</title>
            </rect>
            {i % labelEvery === 0 && (
              <text x={x + barW / 2} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                {shortDay(d.date).replace(/^[A-Za-z]+ /, '')}
              </text>
            )}
          </g>
        )
      })}
      {avg > 0 && (
        <g>
          <line x1={PAD.left} x2={width - PAD.right} y1={y(avg)} y2={y(avg)} className="stroke-foreground/70" strokeWidth={1.5} strokeDasharray="5 4" />
          <text x={width - PAD.right} y={y(avg) - 5} textAnchor="end" className="fill-foreground text-[11px] font-medium">
            avg {compactPeso(avg)}
          </text>
        </g>
      )}
    </svg>
  )
}

/** A round top for the axis: 1, 2, 2.5, 5 times a power of ten. */
function niceCeil(v: number) {
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}
