import type { EdpEstadoRow } from '@/features/edp/types'

export type AlertKind = 'vencido' | 'hes_pendiente' | 'por_vencer' | 'parcial'

export type EdpAlert = {
  id: string
  kind: AlertKind
  title: string
  detail: string
  amount: number
  days: number
  edp: EdpEstadoRow
}
