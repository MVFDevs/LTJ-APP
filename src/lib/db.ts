import Dexie, { type Table } from 'dexie'
import type { ReportFormValues } from '@/features/reports/types'

export const REPORT_DRAFT_KEY = 'nuevo-report'

export type ReportPayload = {
  client_id: string
  numero: number
  fecha: string
  origen: string
  destino: string
  monto_neto_clp: number
  obra_id: string
  camion_id: string
  conductor_id: string
}

export type ReportDraft = {
  key: string
  clientId: string
  values: ReportFormValues
  updatedAt: number
}

export type OutboxStatus = 'pending' | 'syncing' | 'error' | 'conflict'

export type OutboxItem = {
  id?: number
  clientId: string
  payload: ReportPayload
  status: OutboxStatus
  attempts: number
  lastError: string | null
  createdAt: number
}

class LtjDatabase extends Dexie {
  reportDrafts!: Table<ReportDraft, string>
  outbox!: Table<OutboxItem, number>

  constructor() {
    super('ltj-app')
    this.version(1).stores({
      reportDrafts: 'key, clientId, updatedAt',
      outbox: '++id, clientId, status, createdAt',
    })
  }
}

export const db = new LtjDatabase()
