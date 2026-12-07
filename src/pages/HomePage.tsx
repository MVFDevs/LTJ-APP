import {
  ArrowRight,
  Bell,
  Buildings,
  CheckCircle,
  Clock,
  CurrencyCircleDollar,
  NotePencil,
  Plus,
  Receipt,
  WarningCircle,
} from '@phosphor-icons/react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAlerts } from '@/features/alerts/use-alerts'
import { useCatalogs } from '@/features/catalogs/use-catalogs'
import { formatCLP } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'

const quickLinks = [
  {
    to: '/reports/nuevo',
    label: 'Registrar un report',
    detail: 'Carga rápida en terreno',
    icon: NotePencil,
  },
  {
    to: '/pagos',
    label: 'Revisar Estados de Pago',
    detail: 'Plazos, HES y pagos parciales',
    icon: Receipt,
  },
  {
    to: '/gestion',
    label: 'Gestionar obras y flota',
    detail: 'Constructoras, camiones y choferes',
    icon: Buildings,
  },
]

const initialMonth = new Date()
const MONTH_START = `${initialMonth.getFullYear()}-${String(initialMonth.getMonth() + 1).padStart(2, '0')}-01`
const nextMonth = new Date(initialMonth.getFullYear(), initialMonth.getMonth() + 1, 1)
const NEXT_MONTH_START = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}-01`

export function HomePage() {
  const { data: catalogs } = useCatalogs()
  const { alerts, count, totalSaldo, hesPendientes, isLoading: alertsLoading } = useAlerts()

  const { data: reportCount, isLoading: reportCountLoading } = useQuery({
    queryKey: ['reports-count', MONTH_START],
    queryFn: async () => {
      if (!supabase) throw new Error('Supabase no está configurado.')
      const { count, error } = await supabase
        .from('reports')
        .select('id', { count: 'exact', head: true })
        .gte('fecha', MONTH_START)
        .lt('fecha', NEXT_MONTH_START)
      if (error) throw error
      return count ?? 0
    },
    enabled: Boolean(supabase),
  })

  const kpis = [
    {
      label: 'Por cobrar',
      value: totalSaldo > 0 ? formatCLP(totalSaldo) : '—',
      hint: totalSaldo > 0 ? 'Saldos pendientes' : 'Sin EDP pendientes',
    },
    {
      label: 'Obras activas',
      value: catalogs ? String(catalogs.obras.length) : '—',
      hint: catalogs ? 'Obras en catálogo' : 'Cargando catálogo',
    },
    {
      label: 'Reports del mes',
      value: reportCountLoading ? '—' : String(reportCount ?? 0),
      hint: (reportCount ?? 0) > 0 ? 'Viajes registrados' : 'Sin registros este mes',
    },
    {
      label: 'HES pendientes',
      value: alertsLoading ? '—' : String(hesPendientes),
      hint: hesPendientes > 0 ? 'Por recibir' : 'Sin HES pendientes',
    },
  ]

  return (
    <>
      <PageHeader
        title="Inicio"
        subtitle="Panel operativo · Socios"
        action={
          <Link to="/reports/nuevo" className={cn(buttonVariants({ size: 'md' }))}>
            <Plus size={18} weight="bold" />
            Nuevo Report
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <p className="text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase">
              {kpi.label}
            </p>
            <p className="mt-2 text-3xl font-medium tracking-tight text-ink">{kpi.value}</p>
            <p className="mt-1 text-xs text-ink-muted">{kpi.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-medium text-ink">Alertas de cobranza y HES</h2>
              <p className="mt-1 text-xs text-ink-secondary">
                Vencimientos, HES pendientes y saldos por cobrar.
              </p>
            </div>
            <Chip
              tone={count > 0 ? 'warning' : 'neutral'}
              icon={<Bell size={13} />}
              className="shrink-0"
            >
              {alertsLoading ? '…' : `${count} activas`}
            </Chip>
          </div>

          {alertsLoading ? (
            <div className="mt-6 flex min-h-44 items-center justify-center rounded-xl border border-dashed border-line bg-canvas/40 px-6 py-8 text-sm text-ink-secondary">
              Cargando alertas…
            </div>
          ) : count === 0 ? (
            <div className="mt-6 flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-canvas/40 px-6 py-8 text-center">
              <div className="grid h-11 w-11 place-items-center rounded-full bg-elevated text-ink-muted">
                <WarningCircle size={22} />
              </div>
              <p className="mt-3 text-sm font-medium text-ink">Sin alertas por ahora</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
                Cuando un EDP esté por vencer, falte una HES o quede saldo pendiente, aparecerá
                aquí.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-2">
              {alerts.slice(0, 3).map((alert) => {
                const Icon =
                  alert.kind === 'vencido'
                    ? WarningCircle
                    : alert.kind === 'por_vencer'
                      ? Clock
                      : alert.kind === 'hes_pendiente'
                        ? Receipt
                        : CurrencyCircleDollar
                const iconClass =
                  alert.kind === 'vencido'
                    ? 'bg-danger-container text-danger'
                    : alert.kind === 'hes_pendiente' || alert.kind === 'por_vencer'
                      ? 'bg-warning-container text-warning'
                      : 'bg-info-container text-info'

                return (
                  <Link
                    key={alert.id}
                    to={`/pagos?period=${alert.edp.periodo.slice(0, 7)}`}
                    className="flex items-center gap-3 rounded-xl border border-line bg-canvas/40 px-3 py-3 transition-colors hover:bg-elevated/60"
                  >
                    <span
                      className={cn(
                        'grid h-8 w-8 shrink-0 place-items-center rounded-lg',
                        iconClass,
                      )}
                    >
                      <Icon size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">
                        {alert.title}
                      </span>
                      <span className="block truncate text-xs text-ink-muted">
                        {alert.detail}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-gold">
                      {formatCLP(alert.amount)}
                    </span>
                  </Link>
                )
              })}
            </div>
          )}

          <Link
            to={count > 0 ? '/alertas' : '/pagos'}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-gold transition-colors hover:text-gold-soft"
          >
            {count > 0 ? 'Ver todas las alertas' : 'Ver Estados de Pago'}
            <ArrowRight size={14} />
          </Link>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-medium text-ink">Accesos rápidos</h2>
            <p className="mt-1 text-xs text-ink-secondary">Lo que más se usa en el día a día.</p>
          </div>
          <div className="divide-y divide-line">
            {quickLinks.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-elevated/60"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-elevated text-gold">
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-ink">{item.label}</span>
                    <span className="block text-xs text-ink-muted">{item.detail}</span>
                  </span>
                  <ArrowRight size={16} className="text-ink-muted" />
                </Link>
              )
            })}
          </div>
        </Card>
      </div>

      <Card className="mt-4 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-success-container text-success">
            <CheckCircle size={18} weight="fill" />
          </span>
          <div>
            <p className="text-sm font-medium text-ink">Datos conectados</p>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-ink-secondary">
              Supabase, Auth, catálogos, Reports, EDP/PDF, alertas y borrador offline ya están
              activos. El siguiente hito es la vista de auditoría y el backup diario.
            </p>
          </div>
        </div>
        <Chip tone="success" className="w-fit shrink-0">
          Supabase conectado
        </Chip>
      </Card>
    </>
  )
}
