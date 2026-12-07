export type Constructora = {
  id: string
  nombre: string
}

export type Obra = {
  id: string
  nombre: string
  constructora_id: string
  plazo_pago_dias: number
  dias_alerta_hes: number
}

export type Camion = {
  id: string
  patente: string
  tonelaje: number
}

export type Conductor = {
  id: string
  nombre: string
}

export type Catalogs = {
  constructoras: Constructora[]
  obras: Obra[]
  camiones: Camion[]
  conductores: Conductor[]
}
