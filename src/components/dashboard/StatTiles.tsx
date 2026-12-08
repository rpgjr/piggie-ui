import { Card } from '@/components/common/card'

interface Stat {
  label: string
  value: number
  note: string
}

export function StatTiles({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s) => (
        <Card key={s.label} className="flex min-w-0 flex-col gap-1 p-4">
          <dt className="text-sm font-medium text-muted-foreground">{s.label}</dt>
          <dd className="text-3xl font-bold tabular-nums">{s.value}</dd>
          <dd className="text-xs text-muted-foreground">{s.note}</dd>
        </Card>
      ))}
    </dl>
  )
}
