import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { todayISO } from '@/lib/format'
import { registrarHes } from './service'
import type { EdpEstadoRow } from './types'

export function HesForm({
  edp,
  onSaved,
  onCancel,
}: {
  edp: EdpEstadoRow
  onSaved: () => void
  onCancel: () => void
}) {
  const [numero, setNumero] = useState(edp.hes_numero ?? '')
  const [fecha, setFecha] = useState(edp.hes_fecha ?? todayISO())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!numero.trim()) {
      setError('Ingresa el número de HES.')
      return
    }

    if (!fecha) {
      setError('Selecciona la fecha de recepción.')
      return
    }

    setSaving(true)
    setError(null)

    try {
      await registrarHes(edp.id, numero, fecha)
      toast.success('HES registrada')
      onSaved()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No se pudo registrar la HES.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-xl border border-line bg-canvas/40 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink">Registrar HES</p>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field
          id={`hesNumero-${edp.id}`}
          label="N° de HES"
          placeholder="Ej. 4812"
          value={numero}
          onChange={(event) => setNumero(event.target.value)}
          disabled={saving}
        />
        <Field
          id={`hesFecha-${edp.id}`}
          label="Fecha de recepción"
          type="date"
          value={fecha}
          onChange={(event) => setFecha(event.target.value)}
          disabled={saving}
        />
      </div>
      {error ? <p className="mt-3 text-xs text-danger">{error}</p> : null}
      <Button type="submit" size="sm" className="mt-3" disabled={saving}>
        {saving ? 'Guardando…' : 'Guardar HES'}
      </Button>
    </form>
  )
}
