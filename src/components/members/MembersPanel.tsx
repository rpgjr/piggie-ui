import { useState } from 'react'
import { FiTrash2 } from 'react-icons/fi'
import { Badge } from '@/components/common/badge'
import { Alert, Spinner } from '@/components/common/feedback'
import { ConfirmModal } from '@/components/common/modal'
import { Select, type SelectOption } from '@/components/common/select'
import { TRACKER_ROLE_LABEL } from '@/constants/tracker'
import { useAuth } from '@/hooks/useAuth'
import { InvitePicker } from '@/components/members/InvitePicker'
import { useChangeRole, useMembers, useRemoveMember } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import type { Member, Tracker, TrackerRole } from '@/types/tracker'

type Invitable = Exclude<TrackerRole, 'OWNER'>

const ROLE_OPTIONS: SelectOption<Invitable>[] = [
  { value: 'CONTRIBUTOR', label: 'Contributor' },
  { value: 'VIEWER', label: 'Viewer' },
]

const message = (error: unknown) => (error instanceof ApiError ? error.message : 'Could not reach the server.')

/** Who can open this tracker and what they can do. Lives on the Settings page. */
export function MembersPanel({ tracker }: { tracker: Tracker }) {
  const { user } = useAuth()
  const linked = tracker.parentTrackerId !== null
  const isOwner = tracker.myRole === 'OWNER' && !linked
  const members = useMembers(tracker.id)
  const changeRole = useChangeRole()
  const remove = useRemoveMember()
  const [leaving, setLeaving] = useState<Member | null>(null)
  const [rolePick, setRolePick] = useState<{ member: Member; role: Invitable } | null>(null)
  const [rowError, setRowError] = useState<string | null>(null)
  async function run(action: () => Promise<unknown>) {
    setRowError(null)
    try {
      await action()
    } catch (error) {
      setRowError(message(error))
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {linked && <Alert>The members of an expense tracker follow its budget. Change them on the budget.</Alert>}
      {rowError && <Alert tone="error">{rowError}</Alert>}
      {members.isPending && <Spinner label="Loading members" />}
      {members.isError && <Alert tone="error">{message(members.error)}</Alert>}
      <ul className="flex flex-col divide-y divide-border">
        {members.data?.map((m) => {
          const isMe = m.userId === user?.id
          const canRemove = !linked && m.role !== 'OWNER' && (isOwner || isMe)
          return (
            <li key={m.userId} className="flex flex-wrap items-center gap-2 py-2">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">
                  {m.displayName}
                  {isMe && <span className="text-muted-foreground"> (you)</span>}
                </span>
                <span className="truncate text-sm text-muted-foreground">@{m.username}</span>
              </div>
              {isOwner && m.role !== 'OWNER' ? (
                <Select
                  aria-label={`Role of ${m.displayName}`}
                  className="w-40"
                  value={m.role as Invitable}
                  options={ROLE_OPTIONS}
                  onValueChange={(role) => role !== m.role && setRolePick({ member: m, role })}
                />
              ) : (
                <Badge tone={m.role === 'OWNER' ? 'primary' : 'neutral'}>{TRACKER_ROLE_LABEL[m.role]}</Badge>
              )}
              {canRemove && (
                <button
                  type="button"
                  aria-label={isMe ? 'Leave tracker' : `Remove ${m.displayName}`}
                  title={isMe ? 'Leave tracker' : 'Remove'}
                  onClick={() => setLeaving(m)}
                  className="flex size-11 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <FiTrash2 aria-hidden size={18} />
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {isOwner && <InvitePicker trackerId={tracker.id} />}
      <ConfirmModal
        open={rolePick !== null}
        onOpenChange={(o) => !o && setRolePick(null)}
        title="Change this role?"
        description={`${rolePick?.member.displayName ?? 'This person'} will become ${rolePick ? TRACKER_ROLE_LABEL[rolePick.role].toLowerCase() : ''}.`}
        confirmLabel="Save role"
        busy={changeRole.isPending}
        onConfirm={async () => {
          if (!rolePick) return
          await run(() => changeRole.mutateAsync({ id: tracker.id, userId: rolePick.member.userId, role: rolePick.role }))
          setRolePick(null)
        }}
      />
      <ConfirmModal
        open={leaving !== null}
        onOpenChange={(o) => !o && setLeaving(null)}
        title={leaving?.userId === user?.id ? 'Leave this tracker?' : `Remove ${leaving?.displayName ?? 'this person'}?`}
        description={
          leaving?.userId === user?.id
            ? 'You lose access until the owner invites you again.'
            : 'They lose access to this tracker. Their past entries stay.'
        }
        confirmLabel={leaving?.userId === user?.id ? 'Leave' : 'Remove'}
        busy={remove.isPending}
        onConfirm={async () => {
          if (!leaving) return
          await run(() => remove.mutateAsync({ id: tracker.id, userId: leaving.userId }))
          setLeaving(null)
        }}
      />
    </div>
  )
}
