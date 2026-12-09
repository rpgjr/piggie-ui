import { useEffect, useState } from 'react'
import { FiSearch, FiX } from 'react-icons/fi'
import { Button } from '@/components/common/button'
import { Alert, Spinner, toast } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { Input } from '@/components/common/input'
import { Select, type SelectOption } from '@/components/common/select'
import { useAddMembers, useInvitable } from '@/hooks/useTrackers'
import { ApiError } from '@/services/api'
import type { Invitable, TrackerRole } from '@/types/tracker'
import { cn } from '@/utils/cn'

type InvitableRole = Exclude<TrackerRole, 'OWNER'>

const ROLE_OPTIONS: SelectOption<InvitableRole>[] = [
  { value: 'CONTRIBUTOR', label: 'Contributor' },
  { value: 'VIEWER', label: 'Viewer' },
]

/** Pick one or more people who have an account and are not on the tracker yet, choose their role, and add them. */
export function InvitePicker({ trackerId }: { trackerId: number }) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const people = useInvitable(trackerId, query)
  const add = useAddMembers()
  // Everyone ticked so far, kept across searches so several people can be found one by one.
  const [picked, setPicked] = useState<Map<number, Invitable>>(new Map())
  const [role, setRole] = useState<InvitableRole>('CONTRIBUTOR')
  const [error, setError] = useState<string | null>(null)

  // Ask the server a moment after typing stops.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 250)
    return () => clearTimeout(t)
  }, [search])

  const toggle = (person: Invitable) =>
    setPicked((prev) => {
      const next = new Map(prev)
      if (next.has(person.userId)) next.delete(person.userId)
      else next.set(person.userId, person)
      return next
    })

  async function invite() {
    setError(null)
    const chosen = [...picked.values()]
    try {
      const failed = await add.mutateAsync({ id: trackerId, usernames: chosen.map((p) => p.username), role })
      setPicked(new Map(chosen.filter((p) => failed.includes(p.username)).map((p) => [p.userId, p])))
      if (failed.length > 0) toast.error(`Could not add ${failed.map((u) => '@' + u).join(', ')}.`)
      else setSearch('')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server.')
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <h3 className="font-semibold">Invite people</h3>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="relative">
        <FiSearch aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search people"
          placeholder="Search by name or username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {query === '' && picked.size === 0 && <p className="text-sm text-muted-foreground">Type a name or username to find someone. They need a Piggie account, so ask the admin to create one first if they do not have it.</p>}
      {query !== '' && (
        <>
          {people.isPending && <Spinner label="Searching" />}
          {people.isError && <Alert tone="error">Could not search.</Alert>}
          {people.data && people.data.length === 0 && (
            <p className="text-sm text-muted-foreground">Nobody to invite matches that. They may already be on this tracker, or have no account yet.</p>
          )}
          {people.data && people.data.length > 0 && (
            <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-lg border border-border" aria-label="People you can invite">
              {people.data.map((p) => (
                <li key={p.userId}>
                  <label className={cn('flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-muted/60', picked.has(p.userId) && 'bg-primary/5')}>
                    <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={picked.has(p.userId)} onChange={() => toggle(p)} />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">{p.displayName}</span>
                      <span className="truncate text-sm text-muted-foreground">@{p.username}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {picked.size > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Chosen to invite">
          {[...picked.values()].map((p) => (
            <li key={p.userId}>
              <button
                type="button"
                onClick={() => toggle(p)}
                aria-label={`Remove ${p.displayName} from the invite`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary/15 px-3 text-sm font-medium text-primary hover:bg-primary/25 focus-visible:outline-2 focus-visible:outline-ring"
              >
                {p.displayName}
                <FiX aria-hidden size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {picked.size > 0 && (
        <div className="flex flex-wrap items-end gap-3">
          <FormField label="Role for the people you pick">
            <Select aria-label="Role" className="w-44" value={role} options={ROLE_OPTIONS} onValueChange={setRole} />
          </FormField>
          <Button disabled={add.isPending} onClick={invite}>
            {add.isPending ? 'Inviting…' : `Invite ${picked.size} ${picked.size === 1 ? 'person' : 'people'}`}
          </Button>
        </div>
      )}
    </div>
  )
}
