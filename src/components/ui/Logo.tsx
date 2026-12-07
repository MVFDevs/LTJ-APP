import { cn } from '@/lib/utils'

export function Logo({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <img
      src="/brand/ltj-lion.svg"
      alt="León Tribu Judá"
      width={size}
      height={size}
      draggable={false}
      className={cn('select-none object-contain', className)}
    />
  )
}
