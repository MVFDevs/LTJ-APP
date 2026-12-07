import {
  Clock,
  CurrencyCircleDollar,
  Receipt,
  WarningCircle,
} from '@phosphor-icons/react'
import type { IconProps } from '@phosphor-icons/react'
import type { ComponentType } from 'react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/Card'
import { Chip, type ChipTone } from '@/components/ui/Chip'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAlerts } from '@/features/alerts/use-alerts'
import type { AlertKind } from '@/features/alerts/types'
import { formatCLP } from '@/lib/format'
import { cn } from '@/lib/utils'

const meta: Record<
  AlertKind,
  { icon: ComponentType<IconProps>; tone: ChipTone; label: string; iconClass: string }
> = {
  vencido: {
    icon: WarningCircle,
    tone: 'danger',
    label: 'Vencido',
    iconClass: 'bg-danger-container text-danger',
  },
  hes_pendiente: {
    icon: Receipt,
    tone: 'warning',
    label: 'HES',
    iconClass: 'bg-warning-container text-warning',
  },
  por_vencer: {
    icon: Clock,
    tone: 'warning',
    label: 'Por vencer',
    iconClass: 'bg-warning-container text-warning',
  },
  parcial: {
    icon: CurrencyCircleDollar,
    tone: 'info',
    label: 'Saldo',
    iconClass: 'bg-info-container text-info',
  },
}

export function AlertsPage() {
  const { alerts, count, isLoading } = useAlerts()

  return (
    <>
      <PageHeader
        title="Alertas"
        subtitle="Vencimientos, HES y saldos pendientes"
        action={
          <Chip tone={count > 0 ? 'warning' : 'success'}>
            {isLoading ? 'Cargando…' : `${count} activas`}
          </Chip>
        }
      />

      {isLoading ? (
        <Card className="p-6 text-sm text-ink-secondary">Cargando alertas…</Card>
      ) : count === 0 ? (
        <Card className="flex flex-col items-center p-8 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-success-container text-success">
            <WarningCircle size={24} weight="fill" />
          </span>
          <p className="mt-4 text-sm font-medium text-ink">Sin alertas por ahora</p>
          <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
            Cuando un EDP esté por vencer, se atrase o falte una HES, aparecerá aquí.
          </p>
          <Link to="/pagos" className={cn(buttonVariants({ variant: 'outline' }), 'mt-5')}>
            Ir a Estados de Pago
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => {
            const config = meta[alert.kind]
            const Icon = config.icon
            return (
              <Card key={alert.id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
                        config.iconClass,
                      )}
                    >
                      <Icon size={20} />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-ink">{alert.title}</p>
                        <Chip tone={config.tone}>{config.label}</Chip>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">{alert.detail}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                    {alert.amount > 0 ? (
                      <p className="text-sm font-medium text-gold">{formatCLP(alert.amount)}</p>
                    ) : null}
                    <Link
                      to={`/pagos?period=${alert.edp.periodo.slice(0, 7)}`}
                      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                    >
                      Ver EDP
                    </Link>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
