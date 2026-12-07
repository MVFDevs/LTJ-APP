import { forwardRef } from 'react'
import { cn } from '@/lib/utils'
import { buttonVariants, type ButtonProps } from './button-variants'

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
})
