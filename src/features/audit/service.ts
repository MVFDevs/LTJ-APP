import { supabase } from '@/lib/supabase'
import type { AuditFilters, AuditRow } from './types'

export const AUDIT_PAGE_SIZE = 50

function requireClient() {
  if (!supabase) throw new Error('Supabase no está configurado.')
  return supabase
}

export async function fetchAuditPage(filters: AuditFilters, page: number) {
  const client = requireClient()
  const start = page * AUDIT_PAGE_SIZE
  const end = start + AUDIT_PAGE_SIZE - 1

  let query = client
    .from('audit_log')
    .select('*')
    .order('created_at', { ascending: false })
    .range(start, end)

  if (filters.entity !== 'all') query = query.eq('entidad', filters.entity)
  if (filters.entityId.trim()) query = query.eq('entidad_id', filters.entityId.trim())
  if (filters.action !== 'all') query = query.eq('accion', filters.action)
  if (filters.from) query = query.gte('created_at', new Date(`${filters.from}T00:00:00`).toISOString())
  if (filters.to) {
    query = query.lte('created_at', new Date(`${filters.to}T23:59:59.999`).toISOString())
  }

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as AuditRow[]
}
