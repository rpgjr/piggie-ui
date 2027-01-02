/** An archived tracker is deleted for good after this many days. The server does it each night. */
export const ARCHIVE_RETENTION_DAYS = 30

const DAY = 24 * 60 * 60 * 1000

/** Whole days before an archived tracker is deleted. 0 means it goes tonight. */
export function archiveDaysLeft(archivedAt: string, now = new Date()): number {
  const deleteOn = new Date(archivedAt).getTime() + ARCHIVE_RETENTION_DAYS * DAY
  return Math.max(0, Math.ceil((deleteOn - now.getTime()) / DAY))
}

export function archiveCountdown(archivedAt: string): string {
  const days = archiveDaysLeft(archivedAt)
  return days === 0 ? 'Deleted tonight' : `Deleted in ${days} day${days === 1 ? '' : 's'}`
}
