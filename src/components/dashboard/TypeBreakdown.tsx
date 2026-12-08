import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/card'
import { TRACKER_TYPE_LABEL } from '@/constants/tracker'
import type { TypeCount } from '@/utils/trackerStats'

/** One bar per type, split into personal (solid) and shared (light). The numbers are written out too. */
export function TypeBreakdown({ rows, biggest }: { rows: TypeCount[]; biggest: number }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>By type</CardTitle>
        <CardDescription>How your trackers are spread across the five types.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-4">
          {rows.map((row) => (
            <li key={row.type} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{TRACKER_TYPE_LABEL[row.type]}</span>
                <span className="text-muted-foreground">
                  {row.total === 0 ? 'None yet' : `${row.personal} personal, ${row.shared} shared`}
                </span>
              </div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="bg-primary" style={{ width: `${(row.personal / biggest) * 100}%` }} />
                <div className="bg-primary/40" style={{ width: `${(row.shared / biggest) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-5 flex items-center gap-4 text-xs text-muted-foreground" aria-hidden>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary" /> Personal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary/40" /> Shared
          </span>
        </p>
      </CardContent>
    </Card>
  )
}
