import { useState } from 'react'
import { FiEdit2, FiKey, FiTrash2 } from 'react-icons/fi'
import { EditUserModal } from '@/components/admin/EditUserModal'
import { ResetPasswordModal } from '@/components/admin/ResetPasswordModal'
import { Badge } from '@/components/common/badge'
import { ConfirmModal } from '@/components/common/modal'
import { useRemoveUser } from '@/hooks/useAdminUsers'
import { ApiError } from '@/services/api'
import type { Role, User } from '@/types/user'

const ROLE_LABEL: Record<Role, string> = { ADMIN: 'Admin', CREATOR: 'Creator', VIEWER: 'Viewer' }

function RowButton({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex size-11 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-ring ${
        danger ? 'text-destructive hover:bg-destructive/10' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      {children}
    </button>
  )
}

export function UsersList({ users }: { users: User[] }) {
  const [editing, setEditing] = useState<User | null>(null)
  const [resetting, setResetting] = useState<User | null>(null)
  const [removing, setRemoving] = useState<User | null>(null)
  const remove = useRemoveUser()
  const [removeError, setRemoveError] = useState<string | null>(null)

  async function confirmRemove() {
    if (!removing) return
    setRemoveError(null)
    try {
      await remove.mutateAsync(removing.id)
      setRemoving(null)
    } catch (error) {
      setRemoveError(error instanceof ApiError ? error.message : 'Could not reach the server.')
    }
  }

  return (
    <>
      <ul className="divide-y divide-border">
        {users.map((user) => (
          <li key={user.id} className="flex items-center gap-3 py-3">
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary"
            >
              {user.displayName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{user.displayName}</p>
              <p className="truncate text-sm text-muted-foreground">@{user.username}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Badge tone={user.role === 'ADMIN' ? 'primary' : 'neutral'}>{ROLE_LABEL[user.role]}</Badge>
                {user.mustChangePassword && user.role !== 'ADMIN' && <Badge tone="warning">Must change password</Badge>}
              </div>
            </div>
            <div className="flex shrink-0">
              <RowButton label={`Edit ${user.displayName}`} onClick={() => setEditing(user)}>
                <FiEdit2 aria-hidden size={18} />
              </RowButton>
              {user.role !== 'ADMIN' && (
                <>
                  <RowButton label={`Reset password for ${user.displayName}`} onClick={() => setResetting(user)}>
                    <FiKey aria-hidden size={18} />
                  </RowButton>
                  <RowButton label={`Remove ${user.displayName}`} danger onClick={() => setRemoving(user)}>
                    <FiTrash2 aria-hidden size={18} />
                  </RowButton>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      {editing && <EditUserModal user={editing} onClose={() => setEditing(null)} />}
      {resetting && <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} />}
      <ConfirmModal
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRemoving(null)
            setRemoveError(null)
          }
        }}
        title={`Remove ${removing?.displayName ?? ''}?`}
        description="They can no longer log in. Their history stays and the username stays reserved."
        confirmLabel="Remove user"
        busy={remove.isPending}
        error={removeError}
        onConfirm={confirmRemove}
      />
    </>
  )
}
