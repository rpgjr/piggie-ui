import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FiTrash2 } from 'react-icons/fi'
import { z } from 'zod'
import { Badge } from '@/components/common/badge'
import { Button } from '@/components/common/button'
import { Alert, Spinner } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { Select } from '@/components/common/select'
import { TRACKER_ROLE_LABEL } from '@/constants/tracker'
import { useAuth } from '@/hooks/useAuth'
import { useAddMember, useChangeRole, useMembers, useRemoveMember } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import type { Tracker, TrackerRole } from '@/types/tracker'
import { applyApiError } from '@/utils/formErrors'

const schema = z.object({
  username: z.string().trim().min(1, 'Enter a username'),
  role: z.enum(['CONTRIBUTOR', 'VIEWER']),
})
type Values = z.infer<typeof schema>
type Invitable = Exclude<TrackerRole, 'OWNER'>

const message = (error: unknown) => (error instanceof ApiError ? error.message : 'Could not reach the server.')

interface MembersModalProps {
  tracker: Tracker
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MembersModal({ tracker, open, onOpenChange }: MembersModalProps) {
  const { user } = useAuth()
  const isOwner = tracker.myRole === 'OWNER'
  const members = useMembers(tracker.id)
  const add = useAddMember()
  const changeRole = useChangeRole()
  const remove = useRemoveMember()
  const [formError, setFormError] = useState<string | null>(null)
  const [rowError, setRowError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { username: '', role: 'CONTRIBUTOR' } })

  async function onInvite(values: Values) {
    setFormError(null)
    try {
      await add.mutateAsync({ id: tracker.id, input: values })
      reset({ username: '', role: values.role })
    } catch (error) {
      setFormError(applyApiError(error, setError))
    }
  }

  async function run(action: () => Promise<unknown>) {
    setRowError(null)
    try {
      await action()
    } catch (error) {
      setRowError(message(error))
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Members"
      description="Contributors can add and edit. Viewers can only look."
    >
      <div className="flex flex-col gap-5">
        {rowError && <Alert tone="error">{rowError}</Alert>}
        {members.isPending && <Spinner label="Loading members" />}
        {members.isError && <Alert tone="error">{message(members.error)}</Alert>}
        <ul className="flex flex-col divide-y divide-border">
          {members.data?.map((m) => {
            const isMe = m.userId === user?.id
            const canRemove = m.role !== 'OWNER' && (isOwner || isMe)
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
                    className="w-36"
                    value={m.role}
                    onChange={(e) =>
                      run(() => changeRole.mutateAsync({ id: tracker.id, userId: m.userId, role: e.target.value as Invitable }))
                    }
                  >
                    <option value="CONTRIBUTOR">Contributor</option>
                    <option value="VIEWER">Viewer</option>
                  </Select>
                ) : (
                  <Badge tone={m.role === 'OWNER' ? 'primary' : 'neutral'}>{TRACKER_ROLE_LABEL[m.role]}</Badge>
                )}
                {canRemove && (
                  <button
                    type="button"
                    aria-label={isMe ? 'Leave tracker' : `Remove ${m.displayName}`}
                    title={isMe ? 'Leave tracker' : 'Remove'}
                    onClick={() => run(() => remove.mutateAsync({ id: tracker.id, userId: m.userId }))}
                    className="flex size-11 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <FiTrash2 aria-hidden size={18} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        {isOwner && (
          <form onSubmit={handleSubmit(onInvite)} noValidate className="flex flex-col gap-3 border-t border-border pt-4">
            <h3 className="font-semibold">Invite someone</h3>
            <p className="text-sm text-muted-foreground">
              They need a Piggie account. Ask the admin to create one first.
            </p>
            {formError && <Alert tone="error">{formError}</Alert>}
            <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
              <FormField label="Username" error={errors.username?.message}>
                <Input autoComplete="off" autoCapitalize="none" spellCheck={false} {...register('username')} />
              </FormField>
              <FormField label="Role" error={errors.role?.message}>
                <Select {...register('role')}>
                  <option value="CONTRIBUTOR">Contributor</option>
                  <option value="VIEWER">Viewer</option>
                </Select>
              </FormField>
            </div>
            <div>
              <Button type="submit" disabled={add.isPending}>
                {add.isPending ? 'Inviting…' : 'Invite'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  )
}
