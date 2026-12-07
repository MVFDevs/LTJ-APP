import { CloudArrowUp, MagnifyingGlass, NotePencil, Plus } from '@phosphor-icons/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/Card'
import { Chip, type ChipTone } from '@/components/ui/Chip'
import { Field } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { useCatalogs } from '@/features/catalogs/use-catalogs'
import {
  currentMonthValue,
  isMonthValue,
  nextPeriodStart,
  periodLabel,
  periodStartFromMonth,
} from '@/features/edp/period'
import { mapReportError } from '@/features/reports/errors'
import type { ReportListRow } from '@/features/reports/types'
import { confirmDialog } from '@/lib/confirm'
import { db, type OutboxItem } from '@/lib/db'
import { formatCLP, formatDateCL } from '@/lib/format'
import { removeOutboxItem, retryOutboxWithNumero, syncOutbox } from '@/lib/offline'
import { supabase } from '@/lib/supabase'
import { cn, firstRelation } from '@/lib/utils'

const outboxMeta: Record<string, { label: string; tone: ChipTone }> = {
  pending: { label: 'Pendiente', tone: 'info' },
  syncing: { label: 'Sincronizando', tone: 'info' },
  error: { label: 'Error', tone: 'danger' },
  conflict: { label: 'Conflicto', tone: 'warning' },
}

type RawReportRow = {
  id: string
  numero: number
  fecha: string
  origen: string
  destino: string
  monto_neto_clp: number
  anulado: boolean
  edp_item: { id: string } | { id: string }[] | null
  obra:
    | { nombre: string; constructora: { nombre: string } | { nombre: string }[] | null }
    | Array<{ nombre: string; constructora: { nombre: string } | { nombre: string }[] | null }>
    | null
  camion: { patente: string } | { patente: string }[] | null
  conductor: { nombre: string } | { nombre: string }[] | null
}

async function fetchReports(month: string): Promise<ReportListRow[]> {
  if (!supabase) throw new Error('Supabase no está configurado.')

  const periodStart = periodStartFromMonth(month)
  const nextStart = nextPeriodStart(periodStart)

  const { data, error } = await supabase
    .from('reports')
    .select(
      `
        id, numero, fecha, origen, destino, monto_neto_clp, anulado,
        edp_item:edp_items ( id ),
        obra:obras ( nombre, constructora:constructoras ( nombre ) ),
        camion:camiones ( patente ),
        conductor:conductores ( nombre )
      `,
    )
    .gte('fecha', periodStart)
    .lt('fecha', nextStart)
    .order('fecha', { ascending: false })
    .order('numero', { ascending: false })
    // shortcut: 1000 filas por mes; paginar si un mes puede superarlo.
    .limit(1000)

  if (error) throw error

  const rows = (data ?? []) as unknown as RawReportRow[]

  return rows.map((row) => {
    const obra = firstRelation(row.obra)
    const constructora = obra ? firstRelation(obra.constructora) : null
    return {
      id: row.id,
      numero: row.numero,
      fecha: row.fecha,
      origen: row.origen,
      destino: row.destino,
      monto_neto_clp: row.monto_neto_clp,
      anulado: row.anulado,
      enEdp: Boolean(firstRelation(row.edp_item)),
      obra: obra ? { nombre: obra.nombre, constructora } : null,
      camion: firstRelation(row.camion),
      conductor: firstRelation(row.conductor),
    } satisfies ReportListRow
  })
}

export function ReportsPage() {
  const queryClient = useQueryClient()
  const { data: catalogs } = useCatalogs()
  const outbox = useLiveQuery(() => db.outbox.orderBy('createdAt').toArray(), []) ?? []
  const [searchParams, setSearchParams] = useSearchParams()
  const queryPeriod = searchParams.get('period')
  const [month, setMonth] = useState(
    isMonthValue(queryPeriod) ? queryPeriod : currentMonthValue(),
  )
  const [search, setSearch] = useState('')
  const [syncing, setSyncing] = useState(false)
  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', month],
    queryFn: () => fetchReports(month),
    enabled: Boolean(supabase),
    staleTime: 0,
    refetchOnMount: 'always',
  })

  const reports = data ?? []
  const normalizedSearch = search.trim().toLowerCase()
  const filtered = reports.filter((report) => {
    if (!normalizedSearch) return true
    return [
      String(report.numero),
      report.obra?.nombre,
      report.obra?.constructora?.nombre,
      report.origen,
      report.destino,
      report.camion?.patente,
      report.conductor?.nombre,
    ].some((value) => Boolean(value?.toLowerCase().includes(normalizedSearch)))
  })
  const totalNeto = filtered
    .filter((report) => !report.anulado)
    .reduce((sum, report) => sum + report.monto_neto_clp, 0)

  const annul = useMutation({
    mutationFn: async (id: string) => {
      if (!supabase) throw new Error('Supabase no está configurado.')
      const { error: updateError } = await supabase
        .from('reports')
        .update({ anulado: true })
        .eq('id', id)
      if (updateError) throw updateError
    },
    onSuccess: () => {
      toast.success('Report anulado')
      void queryClient.invalidateQueries({ queryKey: ['reports'] })
      void queryClient.invalidateQueries({ queryKey: ['reports-count'] })
    },
    onError: (mutationError) => {
      toast.error('No se pudo anular el report', {
        description: mapReportError(mutationError as { code?: string; message: string }),
      })
    },
  })

  async function handleAnnul(report: ReportListRow) {
    const confirmed = await confirmDialog({
      title: `¿Anular el report #${report.numero} de ${report.obra?.nombre ?? 'la obra'}?`,
      confirmLabel: 'Anular',
    })
    if (!confirmed) return
    annul.mutate(report.id)
  }

  async function handleFixNumero(item: OutboxItem) {
    if (!item.id) return

    const raw = window.prompt('Nuevo N° de boleta', String(item.payload.numero))
    if (raw === null) return

    const numero = Number(raw.trim())
    if (!Number.isInteger(numero) || numero <= 0) {
      toast.error('Ingresa un N° de boleta válido')
      return
    }

    await retryOutboxWithNumero(item.id, numero)
    toast.info('N° corregido. Reintentando…')
    void handleSync()
  }

  async function handleSync() {
    setSyncing(true)
    try {
      const result = await syncOutbox()

      if (result.synced > 0) {
        toast.success(
          `${result.synced} report${result.synced === 1 ? '' : 's'} sincronizado${result.synced === 1 ? '' : 's'}`,
        )
        void queryClient.invalidateQueries({ queryKey: ['reports'] })
        void queryClient.invalidateQueries({ queryKey: ['reports-count'] })
      }
      if (result.conflicts > 0) {
        toast.warning(
          `${result.conflicts} report${result.conflicts === 1 ? '' : 's'} con conflicto de N° de boleta`,
        )
      }
      if (result.errors > 0) {
        toast.error(
          `${result.errors} report${result.errors === 1 ? '' : 's'} con error de envío`,
        )
      }
      if (result.offline) {
        toast.info('Sin conexión', { description: 'Se reintentará al reconectar.' })
      }
    } finally {
      setSyncing(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Reports / Viajes"
        subtitle="Historial de viajes y boletas"
        action={
          <Link to="/reports/nuevo" className={cn(buttonVariants({ size: 'md' }))}>
            <Plus size={18} weight="bold" />
            Nuevo Report
          </Link>
        }
      />

      <Card className="mb-4 flex flex-col gap-2 p-4 sm:flex-row sm:items-end sm:justify-between">
        <Field
          id="reportsPeriodo"
          label="Período"
          type="month"
          value={month}
          onChange={(event) => {
            if (!isMonthValue(event.target.value)) return
            setMonth(event.target.value)
            setSearchParams({ period: event.target.value }, { replace: true })
          }}
          className="sm:max-w-52"
        />
        <p className="text-xs text-ink-muted">
          Mostrando reports de {periodLabel(periodStartFromMonth(month))}.
        </p>
      </Card>

      {outbox.length > 0 ? (
        <Card className="mb-4 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-4">
            <CloudArrowUp size={18} className="text-gold" />
            <h2 className="text-sm font-medium text-ink">Pendientes de envío</h2>
            <Chip tone="neutral">{outbox.length}</Chip>
            <Button
              variant="outline"
              size="sm"
              className="ml-auto"
              onClick={() => void handleSync()}
              disabled={syncing}
            >
              {syncing ? 'Sincronizando…' : 'Reintentar'}
            </Button>
          </div>
          <div className="divide-y divide-line">
            {outbox.map((item) => {
              const obra = catalogs?.obras.find((obra) => obra.id === item.payload.obra_id)
              const camion = catalogs?.camiones.find(
                (camion) => camion.id === item.payload.camion_id,
              )
              const conductor = catalogs?.conductores.find(
                (conductor) => conductor.id === item.payload.conductor_id,
              )
              const meta = outboxMeta[item.status] ?? outboxMeta.pending

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-ink">
                        #{item.payload.numero} · {obra?.nombre ?? 'Obra'}
                      </p>
                      <Chip tone={meta.tone}>{meta.label}</Chip>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {formatDateCL(item.payload.fecha)} ·{' '}
                      {formatCLP(item.payload.monto_neto_clp)} neto · {item.payload.origen} →{' '}
                      {item.payload.destino}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {camion?.patente ?? '—'} · {conductor?.nombre ?? '—'}
                    </p>
                    {item.lastError ? (
                      <p className="mt-1 text-xs text-danger">{item.lastError}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    {item.status === 'conflict' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleFixNumero(item)}
                      >
                        Corregir N°
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger hover:bg-danger-container hover:text-danger"
                      onClick={async () => {
                        const confirmed = await confirmDialog({
                          title: '¿Descartar este report pendiente?',
                          confirmLabel: 'Descartar',
                        })
                        if (!confirmed) return
                        if (item.id) void removeOutboxItem(item.id)
                      }}
                    >
                      Descartar
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      ) : null}

      {isLoading ? (
        <Card className="p-6 text-sm text-ink-secondary">Cargando reports…</Card>
      ) : error ? (
        <Card className="p-6">
          <p className="text-sm font-medium text-ink">No se pudieron cargar los reports</p>
          <p className="mt-1 text-xs text-danger">{error.message}</p>
        </Card>
      ) : reports.length === 0 ? (
        <Card className="flex flex-col items-center p-8 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-gold-container text-gold">
            <NotePencil size={24} />
          </span>
          <p className="mt-4 text-sm font-medium text-ink">Aún no hay reports</p>
          <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
            Registra el primer viaje del período. Después podrás consultarlo, editarlo o anularlo
            desde esta lista.
          </p>
          <Link
            to="/reports/nuevo"
            className={cn(buttonVariants({ size: 'md' }), 'mt-5')}
          >
            <Plus size={18} weight="bold" />
            Registrar report
          </Link>
        </Card>
      ) : (
        <>
          <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 rounded-xl border border-line bg-elevated px-3 sm:max-w-md sm:flex-1">
              <MagnifyingGlass size={16} className="shrink-0 text-ink-muted" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por N°, obra, destino…"
                aria-label="Buscar reports"
                className="h-10 w-full min-w-0 bg-transparent text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="neutral">{filtered.length} reports</Chip>
              <Chip tone="gold">{formatCLP(totalNeto)} neto</Chip>
            </div>
          </Card>

          {filtered.length === 0 ? (
            <Card className="mt-4 p-6 text-center">
              <p className="text-sm font-medium text-ink">No hay reports que coincidan</p>
              <p className="mt-1 text-xs text-ink-muted">Prueba con otro N°, obra o destino.</p>
              <Button variant="ghost" size="sm" className="mt-3" onClick={() => setSearch('')}>
                Limpiar búsqueda
              </Button>
            </Card>
          ) : (
            <Card className="mt-4 overflow-hidden">
              <div className="divide-y divide-line">
                {filtered.map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-ink">
                          #{report.numero} · {report.obra?.nombre ?? 'Sin obra'}
                        </p>
                        {report.anulado ? (
                          <Chip tone="danger">Anulado</Chip>
                        ) : (
                          <Chip tone="success">Activo</Chip>
                        )}
                        {report.enEdp ? <Chip tone="info">En EDP</Chip> : null}
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">
                        {formatDateCL(report.fecha)} · {report.origen} → {report.destino}
                      </p>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {report.obra?.constructora?.nombre ?? '—'} ·{' '}
                        {report.camion?.patente ?? '—'} · {report.conductor?.nombre ?? '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                      <p className="text-sm font-medium text-gold">
                        {formatCLP(report.monto_neto_clp)}
                      </p>
                      {!report.anulado && !report.enEdp ? (
                        <div className="flex items-center gap-1">
                          <Link
                            to={`/reports/${report.id}/editar`}
                            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                          >
                            Editar
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-danger hover:bg-danger-container hover:text-danger"
                            onClick={() => handleAnnul(report)}
                            disabled={annul.isPending}
                          >
                            Anular
                          </Button>
                        </div>
                      ) : null}
                      <Link
                        to={`/auditoria?entidad=reports&id=${report.id}`}
                        className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
                      >
                        Historial
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </>
  )
}
