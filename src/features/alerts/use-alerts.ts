import { useQuery } from '@tanstack/react-query'
import { useCatalogs } from '@/features/catalogs/use-catalogs'
import type { Obra } from '@/features/catalogs/types'
import { fetchActiveEdps } from '@/features/edp/service'
import { periodLabel } from '@/features/edp/period'
import type { EdpEstadoRow } from '@/features/edp/types'
import { formatCLP, todayISO } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import type { AlertKind, EdpAlert } from './types'

const rank: Record<AlertKind, number> = {
  vencido: 0,
  hes_pendiente: 1,
  por_vencer: 2,
  parcial: 3,
}

function dateFromISO(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

function daysBetween(from: string, to: string) {
  return Math.round((dateFromISO(to).getTime() - dateFromISO(from).getTime()) / 86_400_000)
}

function deriveAlerts(edps: EdpEstadoRow[], obras: Obra[]) {
  const today = todayISO()
  const alerts: EdpAlert[] = []

  for (const edp of edps) {
    if (edp.saldo_clp > 0) {
      if (edp.estado_plazo === 'Vencido' && edp.fecha_vencimiento) {
        const days = Math.max(0, daysBetween(edp.fecha_vencimiento, today))
        alerts.push({
          id: `${edp.id}-vencido`,
          kind: 'vencido',
          title: `EDP vencido · ${edp.obra_nombre}`,
          detail: `${days} día${days === 1 ? '' : 's'} de atraso · ${periodLabel(edp.periodo)}`,
          amount: edp.saldo_clp,
          days,
          edp,
        })
      } else if (edp.estado_plazo === 'Por vencer' && edp.fecha_vencimiento) {
        const days = Math.max(0, daysBetween(today, edp.fecha_vencimiento))
        alerts.push({
          id: `${edp.id}-por-vencer`,
          kind: 'por_vencer',
          title: `Vence en ${days} día${days === 1 ? '' : 's'} · ${edp.obra_nombre}`,
          detail: `${formatCLP(edp.saldo_clp)} por cobrar · ${periodLabel(edp.periodo)}`,
          amount: edp.saldo_clp,
          days,
          edp,
        })
      } else if (edp.estado_cobro === 'Parcial') {
        alerts.push({
          id: `${edp.id}-parcial`,
          kind: 'parcial',
          title: `Saldo pendiente · ${edp.obra_nombre}`,
          detail: `${formatCLP(edp.saldo_clp)} pendientes · ${periodLabel(edp.periodo)}`,
          amount: edp.saldo_clp,
          days: edp.dias_desde_envio ?? 0,
          edp,
        })
      }
    }

    if (edp.fecha_envio && !edp.hes_fecha) {
      const obra = obras.find((item) => item.id === edp.obra_id)
      const limit = obra?.dias_alerta_hes ?? 10
      const days = edp.dias_desde_envio ?? daysBetween(edp.fecha_envio, today)

      if (days >= limit) {
        alerts.push({
          id: `${edp.id}-hes`,
          kind: 'hes_pendiente',
          title: `HES pendiente · ${edp.obra_nombre}`,
          detail: `${days} días desde el envío · ${periodLabel(edp.periodo)}`,
          amount: edp.saldo_clp,
          days,
          edp,
        })
      }
    }
  }

  return alerts.sort((a, b) => rank[a.kind] - rank[b.kind] || b.days - a.days)
}

export function useAlerts() {
  const catalogs = useCatalogs()
  const edpsQuery = useQuery({
    queryKey: ['active-edps'],
    queryFn: fetchActiveEdps,
    enabled: Boolean(supabase),
    staleTime: 60_000,
  })

  const alerts = deriveAlerts(edpsQuery.data ?? [], catalogs.data?.obras ?? [])
  const totalSaldo = (edpsQuery.data ?? []).reduce(
    (sum, edp) => sum + Math.max(0, edp.saldo_clp),
    0,
  )
  const hesPendientes = alerts.filter((alert) => alert.kind === 'hes_pendiente').length

  return {
    alerts,
    count: alerts.length,
    totalSaldo,
    hesPendientes,
    isLoading: edpsQuery.isLoading || catalogs.isLoading,
  }
}
