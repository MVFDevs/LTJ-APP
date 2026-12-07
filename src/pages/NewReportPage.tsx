import { Hash } from '@phosphor-icons/react'
import { Chip } from '@/components/ui/Chip'
import { PageHeader } from '@/components/ui/PageHeader'
import { ReportForm } from '@/features/reports/ReportForm'

export function NewReportPage() {
  return (
    <>
      <PageHeader
        title="Nuevo Report"
        subtitle="Registro rápido en terreno"
        action={
          <Chip tone="gold" icon={<Hash size={13} />}>
            Talonario físico
          </Chip>
        }
      />
      <ReportForm mode="create" />
    </>
  )
}
