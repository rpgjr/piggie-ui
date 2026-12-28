import { FormField } from '@/components/common/form'
import { Input } from '@/components/common/input'
import { Select } from '@/components/common/select'
import { isCustom, splitResult, type SplitKey } from '@/utils/debtSplit'
import { cn } from '@/utils/cn'
import { formatPeso } from '@/utils/money'

interface SplitOptionsProps {
  /** What the expense cost altogether. */
  total: number
  otherName: string
  value: SplitKey
  onChange: (key: SplitKey) => void
  /** The typed share for a custom split. */
  custom: string
  onCustomChange: (value: string) => void
  error?: string
}

/** How an expense was split, as a dropdown. Each choice says what it comes to: "You paid, split equally. Lulu owes you ₱50.00." */
export function SplitOptions({ total, otherName, value, onChange, custom, onCustomChange, error }: SplitOptionsProps) {
  const share = Number(custom) || 0
  const rows: { key: SplitKey; title: string }[] = [
    { key: 'ME_EQUAL', title: 'You paid, split equally' },
    { key: 'ME_FULL', title: 'You are owed the full amount' },
    { key: 'ME_CUSTOM', title: `You paid, ${otherName} owes a set amount` },
    { key: 'THEM_EQUAL', title: `${otherName} paid, split equally` },
    { key: 'THEM_FULL', title: `${otherName} is owed the full amount` },
    { key: 'THEM_CUSTOM', title: `${otherName} paid, you owe a set amount` },
  ]
  const text = (key: SplitKey) => {
    if (isCustom(key) && share <= 0)
      return key === 'ME_CUSTOM' ? `${otherName} owes you the amount you set` : `You owe ${otherName} the amount you set`
    const { iPaid, owed } = splitResult(key, total, share)
    return iPaid ? `${otherName} owes you ${formatPeso(owed)}` : `You owe ${otherName} ${formatPeso(owed)}`
  }
  const { iPaid } = splitResult(value, total, share)
  return (
    <div className="flex flex-col gap-2">
      <Select
        aria-label="How was this split?"
        value={value}
        onValueChange={onChange}
        options={rows.map((r) => ({
          value: r.key,
          label: r.title,
          hint: text(r.key),
          hintClassName: r.key.startsWith('ME_') ? 'text-primary' : 'text-amber-500',
        }))}
      />
      {isCustom(value) && (
        <FormField
          label={iPaid ? `What ${otherName} owes (PHP)` : 'What you owe (PHP)'}
          hint={total > 0 ? `Out of the ${formatPeso(total)} total.` : 'Enter the total above first.'}
          error={error}
        >
          <Input inputMode="decimal" autoComplete="off" placeholder="0.00" value={custom} onChange={(e) => onCustomChange(e.target.value)} />
        </FormField>
      )}
      <p className={cn('text-sm font-medium tabular-nums', iPaid ? 'text-primary' : 'text-amber-500')}>{text(value)}.</p>
    </div>
  )
}
