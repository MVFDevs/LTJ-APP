import { NavLink } from 'react-router'
import { navItems } from '@/lib/navigation'
import { cn } from '@/lib/utils'

export function BottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
      aria-label="Navegación principal"
    >
      <div className="safe-bottom mx-auto grid max-w-lg grid-cols-4 px-2">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium transition-colors',
                  isActive ? 'text-gold' : 'text-ink-muted hover:text-ink-secondary',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'grid h-8 w-12 place-items-center rounded-full transition-colors',
                      isActive ? 'bg-gold-container' : 'bg-transparent',
                    )}
                  >
                    <Icon size={20} weight={isActive ? 'fill' : 'regular'} />
                  </span>
                  {item.label}
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
