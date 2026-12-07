export type ReportFormValues = {
  numero: string
  fecha: string
  constructoraId: string
  obraId: string
  origen: string
  destino: string
  camionId: string
  conductorId: string
  montoNeto: string
}

export type ReportListRow = {
  id: string
  numero: number
  fecha: string
  origen: string
  destino: string
  monto_neto_clp: number
  anulado: boolean
  enEdp: boolean
  obra: {
    nombre: string
    constructora: { nombre: string } | null
  } | null
  camion: { patente: string } | null
  conductor: { nombre: string } | null
}

export type ReportEditData = {
  id: string
  numero: number
  fecha: string
  origen: string
  destino: string
  monto_neto_clp: number
  obra_id: string
  camion_id: string
  conductor_id: string
  obra: { constructora_id: string } | null
}
