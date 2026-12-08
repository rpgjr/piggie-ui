import { TRACKER_TYPES } from '@/constants/tracker'
import type { Tracker, TrackerType } from '@/types/tracker'

export interface TypeCount {
  type: TrackerType
  personal: number
  shared: number
  total: number
}

/** Everything the dashboard shows, worked out from the tracker list. */
export function trackerStats(trackers: Tracker[]) {
  const personal = trackers.filter((t) => t.scope === 'PERSONAL').length
  const byType: TypeCount[] = TRACKER_TYPES.map((type) => {
    const ofType = trackers.filter((t) => t.type === type)
    const sharedCount = ofType.filter((t) => t.scope === 'SHARED').length
    return { type, personal: ofType.length - sharedCount, shared: sharedCount, total: ofType.length }
  })
  return {
    total: trackers.length,
    personal,
    shared: trackers.length - personal,
    sharedWithMe: trackers.filter((t) => t.myRole !== 'OWNER').length,
    byType,
    biggestType: Math.max(1, ...byType.map((t) => t.total)),
    recent: [...trackers].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4),
  }
}
