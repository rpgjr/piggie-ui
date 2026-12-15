import { Select } from '@/components/common/select'
import { splitResult, type SplitKey } from '@/utils/debtSplit'
import { cn } from '@/utils/cn'
import { formatPeso } from '@/utils/money'

interface SplitOptionsProps {
  /** What the expense cost altogether. */
  total: number
  otherName: string
  value: SplitKey
  onChange: (key: SplitKey) => void
}

/** How an expense was split, as a dropdown. Each choice says what it comes to: "You paid, split equally. Lulu owes you ₱50.00." */
export function SplitOptions({ total, otherName, value, onChange }: SplitOptionsProps) {
  const rows: { key: SplitKey; title: string }[] = [
    { key: 'ME_EQUAL', title: 'You paid, split equally' },
    { key: 'ME_FULL', title: 'You are owed the full amount' },
    { key: 'THEM_EQUAL', title: `${otherName} paid, split equally` },
    { key: 'THEM_FULL', title: `${otherName} is owed the full amount` },
  ]
  const text = (key: SplitKey) => {
    const { iPaid, owed } = splitResult(key, total)
    return iPaid ? `${otherName} owes you ${formatPeso(owed)}` : `You owe ${otherName} ${formatPeso(owed)}`
  }
  const { iPaid } = splitResult(value, total)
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
          hintClassName: splitResult(r.key, total).iPaid ? 'text-primary' : 'text-amber-500',
        }))}
      />
      <p className={cn('text-sm font-medium tabular-nums', iPaid ? 'text-primary' : 'text-amber-500')}>{text(value)}.</p>
    </div>
  )
}
