import { Bell } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Logo } from '@/components/ui/Logo'
import { useAlerts } from '@/features/alerts/use-alerts'

export function TopBar() {
  const { count } = useAlerts()

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur lg:hidden">
      <div className="flex h-16 items-center gap-3 px-4">
        <Logo size={34} />
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-[0.14em] text-ink uppercase">LTJ APP</p>
          <p className="truncate text-[11px] text-ink-muted">León Tribu Judá</p>
        </div>
        <Link
          to="/alertas"
          aria-label={`Alertas (${count})`}
          className="relative ml-auto inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-elevated hover:text-ink"
        >
          <Bell size={20} />
          {count > 0 ? (
            <span className="absolute top-1.5 right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[9px] font-bold text-gold-ink">
              {count > 9 ? '9+' : count}
            </span>
          ) : null}
        </Link>
      </div>
    </header>
  )
}
