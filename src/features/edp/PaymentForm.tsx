import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { formatCLP, todayISO } from '@/lib/format'
import { registrarPago } from './service'
import type { EdpEstadoRow } from './types'

export function PaymentForm({
  edp,
  onSaved,
  onCancel,
}: {
  edp: EdpEstadoRow
  onSaved: () => void
  onCancel: () => void
}) {
  const [clientId] = useState(() => crypto.randomUUID())
  const [monto, setMonto] = useState(edp.saldo_clp > 0 ? String(edp.saldo_clp) : '')
  const [fecha, setFecha] = useState(todayISO())
  const [nota, setNota] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const value = Number(monto)
    if (!Number.isInteger(value) || value <= 0) {
      setError('Ingresa un monto entero mayor a 0.')
      return
    }

    if (!fecha) {
      setError('Selecciona la fecha de pago.')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const result = await registrarPago(edp.id, value, fecha, nota, clientId)
      toast.success(result === 'duplicate' ? 'El pago ya estaba registrado' : 'Pago registrado')
      onSaved()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No se pudo registrar el pago.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-xl border border-line bg-canvas/40 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink">Registrar pago</p>
          <p className="mt-1 text-xs text-ink-secondary">
            Saldo actual: {formatCLP(edp.saldo_clp)}
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field
          id={`pagoMonto-${edp.id}`}
          label="Monto recibido (CLP)"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="Ej. 500000"
          value={monto}
          onChange={(event) => setMonto(event.target.value)}
          disabled={saving}
          hint="Se permite abono parcial y sobrepago."
        />
        <Field
          id={`pagoFecha-${edp.id}`}
          label="Fecha de pago"
          type="date"
          value={fecha}
          onChange={(event) => setFecha(event.target.value)}
          disabled={saving}
        />
      </div>
      <Field
        id={`pagoNota-${edp.id}`}
        label="Nota"
        placeholder="Ej. abono parcial, retención, etc."
        value={nota}
        onChange={(event) => setNota(event.target.value)}
        disabled={saving}
        className="mt-3"
      />
      {error ? <p className="mt-3 text-xs text-danger">{error}</p> : null}
      <Button type="submit" size="sm" className="mt-3" disabled={saving}>
        {saving ? 'Registrando…' : 'Registrar pago'}
      </Button>
    </form>
  )
}
