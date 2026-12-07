import { ClockCounterClockwise, DownloadSimple, Plus, Receipt } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/Card'
import { Chip, type ChipTone } from '@/components/ui/Chip'
import { formatCLP, formatDateCL } from '@/lib/format'
import { HesForm } from './HesForm'
import { PaymentForm } from './PaymentForm'
import { periodLabel } from './period'
import type { EdpEstadoRow } from './types'

const plazoTone: Record<EdpEstadoRow['estado_plazo'], ChipTone> = {
  'Sin enviar': 'neutral',
  'Al día': 'info',
  'Por vencer': 'warning',
  Vencido: 'danger',
  Pagado: 'success',
}

const cobroTone: Record<EdpEstadoRow['estado_cobro'], ChipTone> = {
  'Sin pago': 'neutral',
  Parcial: 'warning',
  Pagado: 'success',
}

type EdpCardProps = {
  edp: EdpEstadoRow
  canManage: boolean
  activeForm: 'hes' | 'pago' | null
  onOpenForm: (form: 'hes' | 'pago' | null) => void
  onSaved: () => void
  onDownload: () => void
  downloading: boolean
}

export function EdpCard({
  edp,
  canManage,
  activeForm,
  onOpenForm,
  onSaved,
  onDownload,
  downloading,
}: EdpCardProps) {
  const total = edp.total_clp
  const pagado = edp.pagado_clp
  const pct = total > 0 ? Math.min(100, Math.max(0, Math.round((pagado / total) * 100))) : 0
  const saldoLabel =
    edp.saldo_clp < 0
      ? `Saldo a favor ${formatCLP(Math.abs(edp.saldo_clp))}`
      : `Saldo ${formatCLP(edp.saldo_clp)}`

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-medium text-ink">{edp.obra_nombre}</h2>
            <Chip tone={plazoTone[edp.estado_plazo]}>{edp.estado_plazo}</Chip>
            <Chip tone={cobroTone[edp.estado_cobro]}>{edp.estado_cobro}</Chip>
          </div>
          <p className="mt-1 text-xs text-ink-secondary">
            {edp.constructora_nombre} · {periodLabel(edp.periodo)}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-2xl font-medium tracking-tight text-ink">{formatCLP(total)}</p>
          <p className="text-[11px] text-ink-muted">Total con IVA</p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-canvas/40 p-3">
          <p className="text-[10px] font-medium tracking-[0.08em] text-ink-muted uppercase">
            Enviado
          </p>
          <p className="mt-1 text-sm text-ink">
            {edp.fecha_envio ? formatDateCL(edp.fecha_envio) : 'Sin enviar'}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-canvas/40 p-3">
          <p className="text-[10px] font-medium tracking-[0.08em] text-ink-muted uppercase">
            Vence
          </p>
          <p className="mt-1 text-sm text-ink">
            {edp.fecha_vencimiento ? formatDateCL(edp.fecha_vencimiento) : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-canvas/40 p-3">
          <p className="text-[10px] font-medium tracking-[0.08em] text-ink-muted uppercase">
            HES
          </p>
          <p className="mt-1 text-sm text-ink">
            {edp.hes_fecha
              ? `${edp.hes_numero ?? 'HES'} · ${formatDateCL(edp.hes_fecha)}`
              : `Pendiente${edp.dias_desde_envio !== null ? ` · ${edp.dias_desde_envio} días` : ''}`}
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-line p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-ink">Pagos</p>
          <p className="text-xs text-ink-secondary">
            {formatCLP(pagado)} pagados de {formatCLP(total)}
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-elevated">
          <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-ink-muted">{pct}% pagado</span>
          <span className={edp.saldo_clp > 0 ? 'font-medium text-gold' : 'font-medium text-success'}>
            {saldoLabel}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!canManage}
          onClick={() => onOpenForm(activeForm === 'hes' ? null : 'hes')}
        >
          <Receipt size={16} />
          {edp.hes_fecha ? 'Editar HES' : 'Registrar HES'}
        </Button>
        <Button
          size="sm"
          disabled={!canManage}
          onClick={() => onOpenForm(activeForm === 'pago' ? null : 'pago')}
        >
          <Plus size={16} weight="bold" />
          Registrar pago
        </Button>
        <Button variant="outline" size="sm" onClick={onDownload} disabled={downloading}>
          <DownloadSimple size={16} />
          {downloading ? 'Generando…' : 'PDF'}
        </Button>
        <Link
          to={`/auditoria?entidad=edp&id=${edp.id}`}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <ClockCounterClockwise size={16} />
          Historial
        </Link>
      </div>

      {activeForm === 'hes' ? (
        <HesForm edp={edp} onSaved={onSaved} onCancel={() => onOpenForm(null)} />
      ) : null}
      {activeForm === 'pago' ? (
        <PaymentForm edp={edp} onSaved={onSaved} onCancel={() => onOpenForm(null)} />
      ) : null}
    </Card>
  )
}
