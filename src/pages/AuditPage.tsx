import { ShieldCheck } from '@phosphor-icons/react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Chip, type ChipTone } from '@/components/ui/Chip'
import { Field, SelectField } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { AUDIT_PAGE_SIZE, fetchAuditPage } from '@/features/audit/service'
import type { AuditRow } from '@/features/audit/types'
import { formatDateTimeCL } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/use-auth'

const actionMeta: Record<string, { label: string; tone: ChipTone }> = {
  INSERT: { label: 'Alta', tone: 'success' },
  UPDATE: { label: 'Edición', tone: 'info' },
  DELETE: { label: 'Baja', tone: 'danger' },
  DOWNLOAD: { label: 'Descarga', tone: 'gold' },
}

const entityLabels: Record<string, string> = {
  reports: 'Report',
  edp: 'EDP',
  edp_items: 'Ítem de EDP',
  edp_pagos: 'Pago',
  edp_pdf: 'PDF',
  obras: 'Obra',
  constructoras: 'Constructora',
  camiones: 'Camión',
  conductores: 'Conductor',
  profiles: 'Perfil',
  obra_representantes: 'Representante',
}

const entities = [
  'reports',
  'edp',
  'edp_items',
  'edp_pagos',
  'edp_pdf',
  'obras',
  'constructoras',
  'camiones',
  'conductores',
  'profiles',
  'obra_representantes',
]

const actions = ['INSERT', 'UPDATE', 'DELETE', 'DOWNLOAD']

function formatAuditDate(value: string) {
  const date = new Date(value.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? value : formatDateTimeCL(date)
}

function AuditRowCard({ row }: { row: AuditRow }) {
  const meta = actionMeta[row.accion] ?? { label: row.accion, tone: 'neutral' as ChipTone }

  return (
    <div className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={meta.tone}>{meta.label}</Chip>
        <p className="text-sm font-medium text-ink">
          {entityLabels[row.entidad] ?? row.entidad}
        </p>
        <span className="text-[11px] text-ink-muted">#{row.id}</span>
      </div>
      <p className="mt-1 text-xs text-ink-secondary">
        {row.user_nombre ?? row.user_email ?? 'Sistema / SQL'} ·{' '}
        {formatAuditDate(row.created_at)}
      </p>
      {row.entidad_id ? (
        <p className="mt-1 font-mono text-[11px] break-all text-ink-muted">{row.entidad_id}</p>
      ) : null}
      <details className="mt-2">
        <summary className="cursor-pointer text-[11px] font-medium text-gold">
          Ver detalle
        </summary>
        <pre className="mt-2 max-h-72 overflow-auto rounded-lg border border-line bg-canvas/60 p-3 text-[11px] leading-5 text-ink-secondary">
          {JSON.stringify(
            { antes: row.antes, despues: row.despues, metadata: row.metadata },
            null,
            2,
          )}
        </pre>
      </details>
    </div>
  )
}

export function AuditPage() {
  const { profile } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialEntity = searchParams.get('entidad')
  const [entity, setEntity] = useState(
    initialEntity && entities.includes(initialEntity) ? initialEntity : 'all',
  )
  const [entityId, setEntityId] = useState(searchParams.get('id') ?? '')
  const [action, setAction] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const canRead = profile?.rol_codigo === 'admin'
  const query = useInfiniteQuery({
    queryKey: ['audit', entity, entityId, action, from, to],
    queryFn: ({ pageParam }) =>
      fetchAuditPage({ entity, entityId, action, from, to }, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === AUDIT_PAGE_SIZE ? allPages.length : undefined,
    enabled: Boolean(supabase) && canRead,
  })

  if (!profile) {
    return <Card className="p-6 text-sm text-ink-secondary">Verificando permisos…</Card>
  }

  if (!canRead) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-ink">Solo administradores</p>
        <p className="mt-1 text-xs text-ink-secondary">
          El historial de auditoría está reservado a usuarios admin.
        </p>
      </Card>
    )
  }

  const rows = query.data?.pages.flat() ?? []

  function clearFilters() {
    setEntity('all')
    setEntityId('')
    setAction('all')
    setFrom('')
    setTo('')
    setSearchParams({}, { replace: true })
  }

  return (
    <>
      <PageHeader
        title="Auditoría"
        subtitle="Altas, cambios, bajas y descargas"
        action={
          <Chip tone="neutral" icon={<ShieldCheck size={13} />}>
            Solo admin
          </Chip>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <SelectField
            id="auditEntidad"
            label="Entidad"
            value={entity}
            onChange={(event) => setEntity(event.target.value)}
          >
            <option value="all">Todas</option>
            {entities.map((value) => (
              <option key={value} value={value}>
                {entityLabels[value] ?? value}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="auditAccion"
            label="Acción"
            value={action}
            onChange={(event) => setAction(event.target.value)}
          >
            <option value="all">Todas</option>
            {actions.map((value) => (
              <option key={value} value={value}>
                {actionMeta[value]?.label ?? value}
              </option>
            ))}
          </SelectField>
          <Field
            id="auditDesde"
            label="Desde"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
          <Field
            id="auditHasta"
            label="Hasta"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field
            id="auditId"
            label="ID de registro"
            placeholder="UUID del report o EDP"
            value={entityId}
            onChange={(event) => setEntityId(event.target.value)}
            hint="Filtra por el registro exacto."
          />
          <Button variant="outline" onClick={clearFilters}>
            Limpiar
          </Button>
        </div>
      </Card>

      <div className="mt-4">
        {query.isLoading ? (
          <Card className="p-6 text-sm text-ink-secondary">Cargando auditoría…</Card>
        ) : query.error ? (
          <Card className="p-6">
            <p className="text-sm font-medium text-ink">No se pudo cargar la auditoría</p>
            <p className="mt-1 text-xs text-danger">{query.error.message}</p>
          </Card>
        ) : rows.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-sm font-medium text-ink">Sin movimientos</p>
            <p className="mt-1 text-xs text-ink-muted">
              No hay registros para los filtros seleccionados.
            </p>
          </Card>
        ) : (
          <>
            <Card className="overflow-hidden">
              <div className="divide-y divide-line">
                {rows.map((row) => (
                  <AuditRowCard key={row.id} row={row} />
                ))}
              </div>
            </Card>
            {query.hasNextPage ? (
              <div className="mt-4 flex justify-center">
                <Button
                  variant="outline"
                  onClick={() => void query.fetchNextPage()}
                  disabled={query.isFetchingNextPage}
                >
                  {query.isFetchingNextPage ? 'Cargando…' : 'Cargar más'}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </>
  )
}
