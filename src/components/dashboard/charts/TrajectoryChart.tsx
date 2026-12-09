import { shortMonthLabel } from '@/utils/dates'
import { compactPeso, formatPeso } from '@/utils/money'
import type { SavingsPoint } from '@/utils/savings'

interface TrajectoryChartProps {
  points: SavingsPoint[]
  width: number
  height: number
}

const PAD = { top: 16, right: 56, bottom: 24, left: 44 }

/** Savings over time: a solid line for what is set aside so far, a dashed one for where it goes if it carries on. */
export function TrajectoryChart({ points, width, height }: TrajectoryChartProps) {
  if (width < 120 || height < 90 || points.length < 2) return null
  const plotW = width - PAD.left - PAD.right
  const plotH = height - PAD.top - PAD.bottom
  const top = Math.max(1, ...points.map((p) => p.value)) * 1.08
  const x = (i: number) => PAD.left + (plotW * i) / (points.length - 1)
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH
  const firstProjected = points.findIndex((p) => p.projected)
  const nowIndex = firstProjected === -1 ? points.length - 1 : Math.max(0, firstProjected - 1)
  const path = (from: number, to: number) => points.slice(from, to + 1).map((p, k) => `${k === 0 ? 'M' : 'L'}${x(from + k)},${y(p.value)}`).join(' ')
  const area = `${path(0, points.length - 1)} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`
  const last = points[points.length - 1]
  const labelEvery = plotW / points.length < 34 ? 3 : 2
  const label = (m: string) => shortMonthLabel(Number(m.slice(0, 4)), Number(m.slice(5)) - 1)

  return (
    <svg width={width} height={height} role="img" aria-label={`Savings from ${label(points[0].month)} to ${label(last.month)}, ending at ${formatPeso(last.value)} if you keep saving as you do now.`}>
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={PAD.left} x2={width - PAD.right} y1={y(top * f)} y2={y(top * f)} className="stroke-border" strokeWidth={1} />
          <text x={PAD.left - 6} y={y(top * f) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">
            {compactPeso(top * f)}
          </text>
        </g>
      ))}
      <path d={area} className="fill-primary/10" />
      <path d={path(0, nowIndex)} className="stroke-primary" fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {nowIndex < points.length - 1 && (
        <path d={path(nowIndex, points.length - 1)} className="stroke-primary" fill="none" strokeWidth={2.5} strokeDasharray="6 5" strokeLinecap="round" />
      )}
      <line x1={x(nowIndex)} x2={x(nowIndex)} y1={PAD.top} y2={PAD.top + plotH} className="stroke-muted-foreground/60" strokeDasharray="2 4" />
      <text x={x(nowIndex)} y={PAD.top - 4} textAnchor="middle" className="fill-muted-foreground text-[11px]">
        now
      </text>
      {points.map((p, i) => (
        <g key={p.month}>
          {(i === nowIndex || i === points.length - 1) && <circle cx={x(i)} cy={y(p.value)} r={4.5} className="fill-card stroke-primary" strokeWidth={2.5} />}
          {i % labelEvery === 0 && (
            <text x={x(i)} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-[11px]">
              {label(p.month)}
            </text>
          )}
          <circle cx={x(i)} cy={y(p.value)} r={10} fill="transparent">
            <title>{`${label(p.month)}: ${formatPeso(p.value)}${p.projected ? ' (projected)' : ''}`}</title>
          </circle>
        </g>
      ))}
      <text x={x(points.length - 1) + 8} y={y(last.value) + 4} className="fill-foreground text-[12px] font-semibold">
        {compactPeso(last.value)}
      </text>
    </svg>
  )
}
