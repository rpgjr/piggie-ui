import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

const badgeVariants = cva('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', {
  variants: {
    tone: {
      primary: 'bg-primary/15 text-primary',
      neutral: 'bg-muted text-muted-foreground',
      warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
      info: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
    },
  },
  defaultVariants: { tone: 'neutral' },
})

type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />
}
