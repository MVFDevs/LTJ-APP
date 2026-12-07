import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { PageHeader } from '@/components/ui/PageHeader'
import { ReportForm } from '@/features/reports/ReportForm'
import type { ReportEditData, ReportFormValues } from '@/features/reports/types'
import { formatDateCL } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { cn, firstRelation } from '@/lib/utils'

async function fetchReport(id: string): Promise<ReportEditData> {
  if (!supabase) throw new Error('Supabase no está configurado.')

  const { data, error } = await supabase
    .from('reports')
    .select(
      'id, numero, fecha, origen, destino, monto_neto_clp, obra_id, camion_id, conductor_id, obra:obras(constructora_id)',
    )
    .eq('id', id)
    .single()

  if (error) throw error

  const row = data as unknown as ReportEditData & {
    obra: ReportEditData['obra'] | Array<NonNullable<ReportEditData['obra']>> | null
  }

  return {
    ...row,
    obra: firstRelation(row.obra),
  } as ReportEditData
}

export function EditReportPage() {
  const { id } = useParams()
  const { data, isLoading, error } = useQuery({
    queryKey: ['report', id],
    queryFn: () => fetchReport(id!),
    enabled: Boolean(id),
  })

  if (!id) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-ink">Report no encontrado</p>
        <Link to="/reports" className={cn(buttonVariants({ variant: 'outline' }), 'mt-4')}>
          Volver a reports
        </Link>
      </Card>
    )
  }

  if (isLoading) {
    return <Card className="p-6 text-sm text-ink-secondary">Cargando report…</Card>
  }

  if (error || !data) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-ink">No se pudo cargar el report</p>
        <p className="mt-1 text-xs text-danger">
          {error instanceof Error ? error.message : 'El report no existe o no tienes acceso.'}
        </p>
        <Link to="/reports" className={cn(buttonVariants({ variant: 'outline' }), 'mt-4')}>
          Volver a reports
        </Link>
      </Card>
    )
  }

  const initial: ReportFormValues = {
    numero: String(data.numero),
    fecha: data.fecha,
    constructoraId: data.obra?.constructora_id ?? '',
    obraId: data.obra_id,
    origen: data.origen,
    destino: data.destino,
    camionId: data.camion_id,
    conductorId: data.conductor_id,
    montoNeto: String(data.monto_neto_clp),
  }

  return (
    <>
      <PageHeader
        title="Editar report"
        subtitle={`Report #${data.numero} · ${formatDateCL(data.fecha)}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="neutral">Talonario físico</Chip>
            <Link
              to={`/auditoria?entidad=reports&id=${data.id}`}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
            >
              Historial
            </Link>
          </div>
        }
      />
      <ReportForm key={data.id} mode="edit" reportId={data.id} initial={initial} />
    </>
  )
}
