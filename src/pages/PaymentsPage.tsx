import { FilePdf } from '@phosphor-icons/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, SelectField } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { useCatalogs } from '@/features/catalogs/use-catalogs'
import { EdpCard } from '@/features/edp/EdpCard'
import {
  isMonthValue,
  nextPeriodStart,
  periodLabel,
  periodStartFromMonth,
  previousMonthValue,
} from '@/features/edp/period'
import {
  downloadEdpPdf,
  fetchEdps,
  generateAndStorePdf,
  generarEdp,
} from '@/features/edp/service'
import type { EdpEstadoRow } from '@/features/edp/types'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/use-auth'

export function PaymentsPage() {
  const queryClient = useQueryClient()
  const { profile, user } = useAuth()
  const { data: catalogs } = useCatalogs()
  const [searchParams] = useSearchParams()
  const queryPeriod = searchParams.get('period')
  const [period, setPeriod] = useState(
    isMonthValue(queryPeriod) ? queryPeriod : previousMonthValue(),
  )
  const [obraId, setObraId] = useState('')
  const [generating, setGenerating] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [activeForm, setActiveForm] = useState<{ edpId: string; form: 'hes' | 'pago' } | null>(
    null,
  )
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const periodStart = periodStartFromMonth(period)
  const nextStart = nextPeriodStart(periodStart)
  const generatedBy = profile?.nombre ?? user?.email ?? 'LTJ APP'
  const canManage = profile?.rol_codigo === 'admin'
  const obras = catalogs?.obras ?? []
  const constructoras = catalogs?.constructoras ?? []

  const { data: edps = [], isLoading, error } = useQuery({
    queryKey: ['edps', period],
    queryFn: () => fetchEdps(periodStart, nextStart),
    enabled: Boolean(supabase),
  })

  const constructoraNombre = (id: string) =>
    constructoras.find((constructora) => constructora.id === id)?.nombre ?? ''

  async function handleGenerate() {
    if (!obraId) {
      setGenerateError('Selecciona una obra.')
      return
    }

    setGenerating(true)
    setGenerateError(null)

    try {
      const edpId = await generarEdp(obraId, periodStart)
      let pdfReady = true

      try {
        await generateAndStorePdf(edpId, generatedBy)
      } catch (pdfError) {
        pdfReady = false
        toast.warning('EDP creado, pero el PDF falló', {
          description:
            pdfError instanceof Error ? pdfError.message : 'Reintenta con el botón PDF.',
        })
      }

      await queryClient.invalidateQueries({ queryKey: ['edps', period] })
      await queryClient.invalidateQueries({ queryKey: ['reports'] })
      await queryClient.invalidateQueries({ queryKey: ['active-edps'] })
      toast.success(pdfReady ? 'EDP y PDF generados' : 'EDP generado')
    } catch (generateFailure) {
      const message =
        generateFailure instanceof Error ? generateFailure.message : 'No se pudo generar el EDP.'
      setGenerateError(message)
      toast.error('No se pudo generar el EDP', { description: message })
    } finally {
      setGenerating(false)
    }
  }

  async function handleDownload(edp: EdpEstadoRow) {
    const popup = window.open('', '_blank')
    setDownloadingId(edp.id)
    try {
      const url = await downloadEdpPdf(edp.id, generatedBy)
      if (popup) {
        popup.location.href = url
      } else {
        window.location.href = url
      }
    } catch (downloadError) {
      popup?.close()
      toast.error('No se pudo generar o descargar el PDF', {
        description:
          downloadError instanceof Error ? downloadError.message : 'Intenta nuevamente.',
      })
    } finally {
      setDownloadingId(null)
    }
  }

  function handleSaved() {
    setActiveForm(null)
    void queryClient.invalidateQueries({ queryKey: ['edps', period] })
    void queryClient.invalidateQueries({ queryKey: ['active-edps'] })
  }

  return (
    <>
      <PageHeader title="Estados de Pago" subtitle="Cierre de mes, HES y pagos parciales" />

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
          <Field
            id="periodo"
            label="Período"
            type="month"
            value={period}
            onChange={(event) => {
              if (isMonthValue(event.target.value)) setPeriod(event.target.value)
            }}
            hint={periodLabel(periodStart)}
          />
          <SelectField
            id="obraEdp"
            label="Obra"
            value={obraId}
            onChange={(event) => setObraId(event.target.value)}
            hint="Se incluyen los reports del período aún no emitidos."
          >
            <option value="">Seleccionar…</option>
            {obras.map((obra) => {
              const constructora = constructoraNombre(obra.constructora_id)
              return (
                <option key={obra.id} value={obra.id}>
                  {obra.nombre}
                  {constructora ? ` · ${constructora}` : ''}
                </option>
              )
            })}
          </SelectField>
          <Button
            onClick={() => void handleGenerate()}
            disabled={generating || !obraId}
            className="md:mb-0"
          >
            <FilePdf size={18} />
            {generating ? 'Generando EDP y PDF…' : 'Generar EDP'}
          </Button>
        </div>

        <p className="mt-3 text-xs leading-5 text-ink-muted">
          El EDP congela los reports del período en un snapshot, calcula IVA 19 % y genera el PDF
          que se guarda en Storage.
        </p>

        {generateError ? (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-danger/30 bg-danger-container px-3 py-2 text-xs leading-5 text-danger"
          >
            {generateError}
          </p>
        ) : null}
      </Card>

      <div className="mt-4">
        {isLoading ? (
          <Card className="p-6 text-sm text-ink-secondary">Cargando EDP…</Card>
        ) : error ? (
          <Card className="p-6">
            <p className="text-sm font-medium text-ink">No se pudieron cargar los EDP</p>
            <p className="mt-1 text-xs text-danger">{error.message}</p>
          </Card>
        ) : edps.length === 0 ? (
          <Card className="flex flex-col items-center p-8 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-gold-container text-gold">
              <FilePdf size={24} />
            </span>
            <p className="mt-4 text-sm font-medium text-ink">
              No hay EDP para {periodLabel(periodStart)}
            </p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
              Selecciona una obra y genera el primer Estado de Pago del período. Los reports
              incluidos quedan bloqueados para edición.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {edps.map((edp) => (
              <EdpCard
                key={edp.id}
                edp={edp}
                canManage={canManage}
                activeForm={activeForm?.edpId === edp.id ? activeForm.form : null}
                onOpenForm={(form) =>
                  setActiveForm(form ? { edpId: edp.id, form } : null)
                }
                onSaved={handleSaved}
                onDownload={() => void handleDownload(edp)}
                downloading={downloadingId === edp.id}
              />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
