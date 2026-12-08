import { cva, type VariantProps } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { FiAlertCircle, FiInfo } from 'react-icons/fi'
import { cn } from '@/utils/cn'

const alertVariants = cva('flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm', {
  variants: {
    tone: {
      error: 'border-destructive/40 bg-destructive/10 text-destructive',
      info: 'border-border bg-muted text-foreground',
    },
  },
  defaultVariants: { tone: 'info' },
})

type AlertProps = VariantProps<typeof alertVariants> & { children: ReactNode; className?: string }

export function Alert({ tone, className, children }: AlertProps) {
  const Icon = tone === 'error' ? FiAlertCircle : FiInfo
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn(alertVariants({ tone }), className)}>
      <Icon aria-hidden size={18} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  )
}
