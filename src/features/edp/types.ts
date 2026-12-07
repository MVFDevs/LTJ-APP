export type EdpEstadoRow = {
  id: string
  obra_id: string
  obra_nombre: string
  constructora_nombre: string
  periodo: string
  fecha_emision: string
  fecha_envio: string | null
  hes_fecha: string | null
  hes_numero: string | null
  total_neto_clp: number
  iva_clp: number
  total_clp: number
  pagado_clp: number
  saldo_clp: number
  ultimo_pago: string | null
  fecha_vencimiento: string | null
  dias_desde_envio: number | null
  dias_hasta_hes: number | null
  dias_desde_hes: number | null
  estado_plazo: 'Sin enviar' | 'Al día' | 'Por vencer' | 'Vencido' | 'Pagado'
  estado_cobro: 'Sin pago' | 'Parcial' | 'Pagado'
}

export type EdpItem = {
  id: string
  edp_id: string
  numero: number
  fecha: string
  origen: string
  destino: string
  monto_neto_clp: number
  camion: string | null
  conductor: string | null
}

export type EdpPdfRow = {
  id: string
  edp_id: string
  version: number
  path: string
  sha256: string
  template_version: string
  created_at: string
}

export type EdpPdfData = {
  obraNombre: string
  constructoraNombre: string
  periodoLabel: string
  fechaEmision: string
  items: Array<{
    numero: number
    fecha: string
    origen: string
    destino: string
    monto_neto_clp: number
  }>
  totalNeto: number
  iva: number
  total: number
  emisorNombre: string
  generadoPor: string
  generadoEn: string
}
