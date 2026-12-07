import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type ChipTone = 'neutral' | 'gold' | 'success' | 'warning' | 'danger' | 'info'

const toneClasses: Record<ChipTone, string> = {
  neutral: 'border-line bg-elevated text-ink-secondary',
  gold: 'border-gold/25 bg-gold-container text-gold-soft',
  success: 'border-success/25 bg-success-container text-success',
  warning: 'border-warning/25 bg-warning-container text-warning',
  danger: 'border-danger/25 bg-danger-container text-danger',
  info: 'border-info/25 bg-info-container text-info',
}

export type ChipProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: ChipTone
  icon?: ReactNode
}

export function Chip({ tone = 'neutral', icon, className, children, ...props }: ChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium leading-none whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </span>
  )
}
