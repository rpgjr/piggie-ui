import { useEffect, useState } from 'react'
import { FiSearch, FiX } from 'react-icons/fi'
import { Alert, Spinner } from '@/components/common/feedback'
import { Input } from '@/components/common/input'
import { usePeople } from '@/hooks/useTrackers'
import type { Invitable } from '@/types/tracker'
import { cn } from '@/utils/cn'

interface PersonPickerProps {
  value: Invitable | null
  onChange: (person: Invitable | null) => void
}

/** Search accounts by name or username and pick exactly one. The name and @username are shown so two people with the same name can be told apart. */
export function PersonPicker({ value, onChange }: PersonPickerProps) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const people = usePeople(query)

  // Ask the server a moment after typing stops.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 250)
    return () => clearTimeout(t)
  }, [search])

  if (value) {
    return (
      <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-primary/5 px-3 py-2">
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{value.displayName}</span>
          <span className="truncate text-sm text-muted-foreground">@{value.username}</span>
        </span>
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label={`Choose someone other than ${value.displayName}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <FiX aria-hidden size={18} />
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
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
      {query !== '' && (
        <>
          {people.isPending && <Spinner label="Searching" />}
          {people.isError && <Alert tone="error">Could not search.</Alert>}
          {people.data && people.data.length === 0 && (
            <p className="text-sm text-muted-foreground">Nobody matches that. They need a Piggie account, so ask the admin to create one first.</p>
          )}
          {people.data && people.data.length > 0 && (
            <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-lg border border-border" aria-label="People">
              {people.data.map((p) => (
                <li key={p.userId}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(p)
                      setSearch('')
                    }}
                    className={cn(
                      'flex min-h-11 w-full flex-col items-start px-3 py-2 text-left hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                    )}
                  >
                    <span className="max-w-full truncate font-medium">{p.displayName}</span>
                    <span className="max-w-full truncate text-sm text-muted-foreground">@{p.username}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
