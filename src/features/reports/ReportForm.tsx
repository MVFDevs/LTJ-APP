import { zodResolver } from '@hookform/resolvers/zod'
import {
  Buildings,
  CalendarBlank,
  Check,
  CurrencyCircleDollar,
  Hash,
  MapPin,
  Truck,
  User,
} from '@phosphor-icons/react'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Field, SelectField } from '@/components/ui/Field'
import { useCatalogs } from '@/features/catalogs/use-catalogs'
import type { ReportPayload } from '@/lib/db'
import { formatCLP, todayISO } from '@/lib/format'
import {
  clearReportDraft,
  enqueueReport,
  isNetworkError,
  loadReportDraft,
  saveReportDraft,
} from '@/lib/offline'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { mapReportError } from './errors'
import type { ReportFormValues } from './types'

const schema = z.object({
  numero: z.string().trim().regex(/^[1-9]\d*$/, 'Ingresa un N° de boleta válido'),
  fecha: z.string().min(1, 'Selecciona la fecha'),
  constructoraId: z.string().min(1, 'Selecciona una constructora'),
  obraId: z.string().min(1, 'Selecciona una obra'),
  origen: z.string().trim().min(1, 'Ingresa el origen'),
  destino: z.string().trim().min(1, 'Ingresa el destino'),
  camionId: z.string().min(1, 'Selecciona un camión'),
  conductorId: z.string().min(1, 'Selecciona un conductor'),
  montoNeto: z.string().trim().regex(/^[1-9]\d*$/, 'Ingresa un monto mayor a 0'),
})

type ReportFormProps = {
  mode: 'create' | 'edit'
  reportId?: string
  initial?: ReportFormValues
}

export function ReportForm({ mode, reportId, initial }: ReportFormProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: catalogs, isLoading, error: catalogsError } = useCatalogs()
  const [clientId, setClientId] = useState<string>(() => crypto.randomUUID())
  const [draftLoaded, setDraftLoaded] = useState(mode !== 'create')
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReportFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      numero: initial?.numero ?? '',
      fecha: initial?.fecha ?? todayISO(),
      constructoraId: initial?.constructoraId ?? '',
      obraId: initial?.obraId ?? '',
      origen: initial?.origen ?? '',
      destino: initial?.destino ?? '',
      camionId: initial?.camionId ?? '',
      conductorId: initial?.conductorId ?? '',
      montoNeto: initial?.montoNeto ?? '',
    },
  })

  const constructoraId = useWatch({ control, name: 'constructoraId' })
  const obraId = useWatch({ control, name: 'obraId' })
  const montoRaw = useWatch({ control, name: 'montoNeto' })
  const allValues = useWatch({ control })
  const montoNeto = Number(montoRaw || 0)
  const iva = Math.round(montoNeto * 0.19)
  const total = montoNeto + iva
  const constructoraField = register('constructoraId')

  useEffect(() => {
    if (mode !== 'create') return

    let active = true

    void loadReportDraft().then((draft) => {
      if (!active) return

      if (draft) {
        setClientId(draft.clientId)
        reset(draft.values)
        toast.info('Borrador recuperado', {
          description: 'Se restauraron los datos guardados en este dispositivo.',
        })
      }

      setDraftLoaded(true)
    })

    return () => {
      active = false
    }
  }, [mode, reset])

  useEffect(() => {
    if (mode !== 'create' || !draftLoaded) return

    const timer = window.setTimeout(() => {
      void saveReportDraft(clientId, allValues as ReportFormValues)
    }, 500)

    return () => window.clearTimeout(timer)
  }, [mode, draftLoaded, clientId, allValues])

  if (isLoading) {
    return <Card className="p-6 text-sm text-ink-secondary">Cargando catálogos…</Card>
  }

  if (!catalogs && catalogsError) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-ink">No se pudieron cargar los catálogos</p>
        <p className="mt-1 text-xs text-danger">{catalogsError.message}</p>
      </Card>
    )
  }

  if (!catalogs) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-ink">Catálogos no disponibles</p>
        <p className="mt-1 text-xs text-ink-secondary">
          Revisa la conexión con Supabase o vuelve a intentar.
        </p>
      </Card>
    )
  }

  const catalogsReady =
    catalogs.constructoras.length > 0 &&
    catalogs.obras.length > 0 &&
    catalogs.camiones.length > 0 &&
    catalogs.conductores.length > 0

  if (!catalogsReady) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-ink">Faltan catálogos para registrar reports</p>
        <p className="mt-1 text-xs leading-5 text-ink-secondary">
          Necesitas al menos una constructora, una obra, un camión y un conductor activos.
        </p>
        <Link to="/gestion" className={cn(buttonVariants({ variant: 'outline' }), 'mt-4')}>
          Ir a Gestión
        </Link>
      </Card>
    )
  }

  const obrasFiltradas = catalogs.obras.filter(
    (obra) => obra.constructora_id === constructoraId,
  )
  const selectedObra = catalogs.obras.find((obra) => obra.id === obraId)

  async function queueOffline(payload: ReportPayload) {
    await enqueueReport(payload)
    await clearReportDraft()
    queryClient.removeQueries({ queryKey: ['reports'] })
    queryClient.removeQueries({ queryKey: ['reports-count'] })
    toast.success('Report guardado sin conexión', {
      description: 'Se enviará automáticamente cuando vuelva la conexión.',
    })
    navigate(`/reports?period=${payload.fecha.slice(0, 7)}`)
  }

  async function onSubmit(values: ReportFormValues) {
    if (!supabase) {
      setSubmitError('Supabase no está configurado.')
      return
    }

    if (mode === 'edit' && !reportId) {
      setSubmitError('Falta el identificador del report.')
      return
    }

    setSubmitError(null)

    const basePayload = {
      numero: Number(values.numero),
      fecha: values.fecha,
      origen: values.origen.trim(),
      destino: values.destino.trim(),
      monto_neto_clp: Number(values.montoNeto),
      obra_id: values.obraId,
      camion_id: values.camionId,
      conductor_id: values.conductorId,
    }

    if (mode === 'create') {
      const payload: ReportPayload = { ...basePayload, client_id: clientId }

      if (!navigator.onLine) {
        await queueOffline(payload)
        return
      }

      try {
        const { error } = await supabase.from('reports').insert(payload)

        if (error) {
          if (isNetworkError(error)) {
            await queueOffline(payload)
            return
          }

          const message = mapReportError(error)
          setSubmitError(message)
          toast.error('No se pudo guardar el report', { description: message })
          return
        }

        await clearReportDraft()
      } catch (error) {
        if (isNetworkError(error)) {
          await queueOffline(payload)
          return
        }

        const message = error instanceof Error ? error.message : 'No se pudo guardar el report.'
        setSubmitError(message)
        toast.error('No se pudo guardar el report', { description: message })
        return
      }
    } else {
      if (!navigator.onLine) {
        setSubmitError('Necesitas conexión para editar un report existente.')
        return
      }

      try {
        const { error } = await supabase
          .from('reports')
          .update(basePayload)
          .eq('id', reportId!)

        if (error) {
          const message = mapReportError(error)
          setSubmitError(message)
          toast.error('No se pudo guardar el report', { description: message })
          return
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'No se pudo guardar el report.'
        setSubmitError(message)
        toast.error('No se pudo guardar el report', { description: message })
        return
      }
    }

    queryClient.removeQueries({ queryKey: ['reports'] })
    queryClient.removeQueries({ queryKey: ['reports-count'] })
    if (reportId) {
      queryClient.removeQueries({ queryKey: ['report', reportId] })
    }
    toast.success(mode === 'create' ? 'Report creado' : 'Report actualizado')
    navigate(`/reports?period=${values.fecha.slice(0, 7)}`)
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      {mode === 'create' ? (
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-ink-secondary">
            Los cambios se guardan como borrador en este dispositivo hasta que el report se envíe.
          </p>
          <Chip tone={catalogsError ? 'warning' : 'neutral'} className="w-fit shrink-0">
            {catalogsError ? 'Sin conexión · catálogos guardados' : 'Borrador local'}
          </Chip>
        </div>
      ) : null}

      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-medium text-ink">Datos del viaje</h2>
            <p className="mt-1 text-xs text-ink-secondary">
              El N° de boleta viene del talonario y debe ser único.
            </p>
          </div>
          <Chip tone="neutral">Obligatorio</Chip>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Field
            id="numero"
            label="N° de boleta / report"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="Ej. 1011"
            leading={<Hash size={18} />}
            error={errors.numero?.message}
            {...register('numero')}
          />
          <Field
            id="fecha"
            label="Fecha del viaje"
            type="date"
            leading={<CalendarBlank size={18} />}
            error={errors.fecha?.message}
            {...register('fecha')}
          />
          <SelectField
            id="constructora"
            label="Constructora"
            leading={<Buildings size={18} />}
            error={errors.constructoraId?.message}
            {...constructoraField}
            onChange={(event) => {
              void constructoraField.onChange(event)
              setValue('obraId', '', { shouldValidate: true })
            }}
          >
            <option value="">Seleccionar…</option>
            {catalogs.constructoras.map((constructora) => (
              <option key={constructora.id} value={constructora.id}>
                {constructora.nombre}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="obra"
            label="Obra destino"
            leading={<MapPin size={18} />}
            disabled={!constructoraId}
            className={!constructoraId ? 'opacity-60' : undefined}
            hint={
              selectedObra
                ? `Plazo de pago: ${selectedObra.plazo_pago_dias} días`
                : constructoraId
                  ? 'Selecciona la obra.'
                  : 'Selecciona primero una constructora.'
            }
            error={errors.obraId?.message}
            {...register('obraId')}
          >
            <option value="">Seleccionar…</option>
            {obrasFiltradas.map((obra) => (
              <option key={obra.id} value={obra.id}>
                {obra.nombre}
              </option>
            ))}
          </SelectField>
          <Field
            id="origen"
            label="Inicio de ruta"
            placeholder="Ej. Cerrillos F2"
            leading={<MapPin size={18} />}
            error={errors.origen?.message}
            {...register('origen')}
          />
          <Field
            id="destino"
            label="Destino"
            placeholder="Ej. Los Militares"
            leading={<MapPin size={18} />}
            error={errors.destino?.message}
            {...register('destino')}
          />
          <SelectField
            id="camion"
            label="Camión"
            leading={<Truck size={18} />}
            error={errors.camionId?.message}
            {...register('camionId')}
          >
            <option value="">Seleccionar…</option>
            {catalogs.camiones.map((camion) => (
              <option key={camion.id} value={camion.id}>
                {camion.patente}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="conductor"
            label="Conductor"
            leading={<User size={18} />}
            error={errors.conductorId?.message}
            {...register('conductorId')}
          >
            <option value="">Seleccionar…</option>
            {catalogs.conductores.map((conductor) => (
              <option key={conductor.id} value={conductor.id}>
                {conductor.nombre}
              </option>
            ))}
          </SelectField>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="text-base font-medium text-ink">Valor del viaje</h2>
        <p className="mt-1 text-xs text-ink-secondary">
          El report se guarda neto. El IVA 19 % se agrega en el Estado de Pago.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Field
            id="montoNeto"
            label="Valor neto (CLP)"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="Ej. 70000"
            leading={<CurrencyCircleDollar size={18} />}
            hint={
              montoNeto > 0
                ? `IVA 19%: ${formatCLP(iva)} · Total con IVA: ${formatCLP(total)}`
                : 'Ingresa el monto neto del viaje.'
            }
            error={errors.montoNeto?.message}
            {...register('montoNeto')}
          />

          <div className="rounded-xl border border-line bg-canvas/40 p-4">
            <p className="text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase">
              Resumen
            </p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-secondary">Neto</span>
                <span className="font-medium text-ink">
                  {montoNeto > 0 ? formatCLP(montoNeto) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-secondary">IVA 19%</span>
                <span className="text-ink-secondary">
                  {montoNeto > 0 ? formatCLP(iva) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
                <span className="font-medium text-ink">Total</span>
                <span className="text-base font-medium text-gold">
                  {montoNeto > 0 ? formatCLP(total) : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {submitError ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger-container px-3 py-2 text-xs leading-5 text-danger"
        >
          {submitError}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-muted">
          Revisa la boleta física antes de guardar. El report quedará en la lista de viajes.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Link to="/reports" className={cn(buttonVariants({ variant: 'outline' }))}>
            Cancelar
          </Link>
          <Button type="submit" disabled={isSubmitting}>
            <Check size={18} weight="bold" />
            {isSubmitting ? 'Guardando…' : mode === 'create' ? 'Guardar Report' : 'Guardar cambios'}
          </Button>
        </div>
      </div>
    </form>
  )
}
