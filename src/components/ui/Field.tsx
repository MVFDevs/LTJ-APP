import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'
import { cn } from '@/lib/utils'

type BaseFieldProps = {
  label: string
  hint?: string
  error?: string
  leading?: ReactNode
  trailing?: ReactNode
}

export type FieldProps = BaseFieldProps & InputHTMLAttributes<HTMLInputElement>

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, hint, error, leading, trailing, id, className, ...props },
  ref,
) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={id}
        className="block text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase"
      >
        {label}
      </label>
      <div
        className={cn(
          'flex min-h-11 items-center gap-2 rounded-xl border bg-elevated px-3 transition-colors focus-within:border-gold/60 focus-within:ring-2 focus-within:ring-gold/15',
          error ? 'border-danger/60' : 'border-line',
        )}
      >
        {leading ? <span className="shrink-0 text-ink-muted">{leading}</span> : null}
        <input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          className="h-11 w-full min-w-0 bg-transparent text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none"
          {...props}
        />
        {trailing ? <span className="shrink-0">{trailing}</span> : null}
      </div>
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  )
})

export type SelectFieldProps = BaseFieldProps & SelectHTMLAttributes<HTMLSelectElement>

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, hint, error, leading, id, className, children, ...props },
  ref,
) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={id}
        className="block text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase"
      >
        {label}
      </label>
      <div
        className={cn(
          'flex min-h-11 items-center gap-2 rounded-xl border bg-elevated px-3 transition-colors focus-within:border-gold/60 focus-within:ring-2 focus-within:ring-gold/15',
          error ? 'border-danger/60' : 'border-line',
        )}
      >
        {leading ? <span className="shrink-0 text-ink-muted">{leading}</span> : null}
        <select
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          className="h-11 w-full min-w-0 bg-transparent text-sm text-ink focus:outline-none"
          {...props}
        >
          {children}
        </select>
      </div>
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  )
})
