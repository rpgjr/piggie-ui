import { useState } from 'react'
import { Button } from '@/components/common/button'
import { FormField } from '@/components/common/form'
import { Input } from '@/components/common/input'
import { Select, type SelectOption } from '@/components/common/select'
import type { CategoryGroup } from '@/types/transaction'

const KINDS: SelectOption<CategoryGroup>[] = [
  { value: 'INCOME', label: 'Money in', hint: 'Salary, side income' },
  { value: 'SAVINGS', label: 'Savings', hint: 'Set aside, not spent' },
  { value: 'EXPENSE', label: 'Expenses', hint: 'Bills and spending' },
  { value: 'ALLOWANCE', label: 'Allowance', hint: 'Spending money for a person or purpose' },
  { value: 'CUSTOM', label: 'Other', hint: 'Anything else going out' },
]

/** A section needs a name and a kind. The kind decides how it counts toward the excess. */
export function AddSectionForm({ onAdd, busy }: { onAdd: (name: string, kind: CategoryGroup) => Promise<void>; busy: boolean }) {
  const [name, setName] = useState('')
  const [kind, setKind] = useState<CategoryGroup>('EXPENSE')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Enter a name')
    setError(null)
    try {
      await onAdd(name.trim(), kind)
      setName('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the section')
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 rounded-xl border border-dashed border-border p-4">
      <h3 className="font-semibold">Add a section</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Name" error={error ?? undefined}>
          <Input autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField label="Kind">
          <Select value={kind} onValueChange={setKind} options={KINDS} />
        </FormField>
      </div>
      <div>
        <Button type="submit" disabled={busy}>
          Add section
        </Button>
      </div>
    </form>
  )
}
