import { Buildings, House, NotePencil, Receipt, ShieldCheck } from '@phosphor-icons/react'
import type { IconProps } from '@phosphor-icons/react'
import type { ComponentType } from 'react'

export type NavItem = {
  to: string
  label: string
  icon: ComponentType<IconProps>
  end?: boolean
  adminOnly?: boolean
}

export const navItems: NavItem[] = [
  { to: '/', label: 'Inicio', icon: House, end: true },
  { to: '/reports', label: 'Report', icon: NotePencil },
  { to: '/pagos', label: 'Pagos', icon: Receipt },
  { to: '/gestion', label: 'Gestión', icon: Buildings },
  { to: '/auditoria', label: 'Auditoría', icon: ShieldCheck, adminOnly: true },
]
