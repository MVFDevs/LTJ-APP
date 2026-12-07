export type AuditRow = {
  id: number
  user_id: string | null
  user_email: string | null
  user_nombre: string | null
  accion: string
  entidad: string
  entidad_id: string | null
  antes: Record<string, unknown> | null
  despues: Record<string, unknown> | null
  metadata: Record<string, unknown> | null
  created_at: string
}

export type AuditFilters = {
  entity: string
  entityId: string
  action: string
  from: string
  to: string
}
