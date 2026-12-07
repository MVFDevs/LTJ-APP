import { Bell, SignOut } from '@phosphor-icons/react'
import { NavLink, useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Logo } from '@/components/ui/Logo'
import { useAlerts } from '@/features/alerts/use-alerts'
import { navItems } from '@/lib/navigation'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/use-auth'

export function Sidebar() {
  const navigate = useNavigate()
  const { profile, user, signOut } = useAuth()
  const { count } = useAlerts()
  const displayName = profile?.nombre ?? user?.email ?? 'Usuario'
  const roleLabel = profile?.rol_codigo === 'admin' ? 'Administrador' : 'Operador'
  const initials = displayName.slice(0, 2).toUpperCase()

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface/60 px-4 py-6 lg:flex">
      <div className="flex items-center gap-3 px-2">
        <div className="rounded-2xl border border-gold/20 bg-gold-container/40 p-2">
          <Logo size={32} />
        </div>
        <div>
          <p className="text-sm font-medium tracking-[0.12em] text-ink uppercase">LTJ APP</p>
          <p className="text-[11px] text-ink-muted">León Tribu Judá</p>
        </div>
      </div>

      <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Navegación principal">
        {navItems
          .filter((item) => !item.adminOnly || profile?.rol_codigo === 'admin')
          .map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors',
                  isActive
                    ? 'border-gold/20 bg-gold-container text-gold-soft'
                    : 'border-transparent text-ink-secondary hover:bg-elevated hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={20} weight={isActive ? 'fill' : 'regular'} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          )
        })}
        <NavLink
          to="/alertas"
          className={({ isActive }) =>
            cn(
              'mt-1 flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors',
              isActive
                ? 'border-gold/20 bg-gold-container text-gold-soft'
                : 'border-transparent text-ink-secondary hover:bg-elevated hover:text-ink',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Bell size={20} weight={isActive ? 'fill' : 'regular'} />
              <span>Alertas</span>
              {count > 0 ? (
                <span className="ml-auto rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold text-gold-ink">
                  {count}
                </span>
              ) : null}
            </>
          )}
        </NavLink>
      </nav>

      <div className="mt-6 rounded-card border border-line bg-elevated/60 p-3">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gold-container text-xs font-medium text-gold-soft">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink" title={displayName}>
              {displayName}
            </p>
            <p className="text-[10px] text-ink-muted">{roleLabel}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Cerrar sesión"
            className="ml-auto h-8 w-8"
            onClick={() => {
              void signOut().then(() => navigate('/login'))
            }}
          >
            <SignOut size={16} />
          </Button>
        </div>
        <Chip tone="neutral" className="mt-3 w-full justify-center text-[10px]">
          v0.1 · diseño
        </Chip>
      </div>
    </aside>
  )
}
