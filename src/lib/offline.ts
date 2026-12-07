import type { ReportFormValues } from '@/features/reports/types'
import { db, REPORT_DRAFT_KEY, type ReportPayload } from './db'
import { supabase } from './supabase'

export function isNetworkError(error: unknown) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true

  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error)

  return /failed to fetch|networkerror|load failed|network request failed|fetch/i.test(message)
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error && 'message' in error) {
    return String((error as { message: unknown }).message)
  }
  return 'Error desconocido'
}

export async function loadReportDraft() {
  return db.reportDrafts.get(REPORT_DRAFT_KEY)
}

export async function saveReportDraft(clientId: string, values: ReportFormValues) {
  await db.reportDrafts.put({
    key: REPORT_DRAFT_KEY,
    clientId,
    values,
    updatedAt: Date.now(),
  })
}

export async function clearReportDraft() {
  await db.reportDrafts.delete(REPORT_DRAFT_KEY)
}

export async function enqueueReport(payload: ReportPayload) {
  const existing = await db.outbox.where('clientId').equals(payload.client_id).first()
  if (existing?.id) return existing.id

  return db.outbox.add({
    clientId: payload.client_id,
    payload,
    status: 'pending',
    attempts: 0,
    lastError: null,
    createdAt: Date.now(),
  })
}

export async function removeOutboxItem(id: number) {
  await db.outbox.delete(id)
}

export async function retryOutboxWithNumero(id: number, numero: number) {
  const item = await db.outbox.get(id)
  if (!item) return

  await db.outbox.update(id, {
    payload: { ...item.payload, numero },
    status: 'pending',
    lastError: null,
    attempts: 0,
  })
}

export type SyncResult = {
  synced: number
  conflicts: number
  errors: number
  offline: boolean
}

async function runSyncOutbox(): Promise<SyncResult> {
  const result: SyncResult = { synced: 0, conflicts: 0, errors: 0, offline: false }

  if (!supabase) return result
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ...result, offline: true }
  }

  const items = await db.outbox
    .where('status')
    .anyOf('pending', 'error', 'syncing')
    .toArray()

  for (const item of items) {
    if (!item.id) continue

    await db.outbox.update(item.id, { status: 'syncing' })

    try {
      const { error } = await supabase.from('reports').insert(item.payload)

      if (error) {
        if (error.code === '23505' && error.message.includes('reports_client_id_key')) {
          await db.outbox.delete(item.id)
          result.synced += 1
          continue
        }

        if (error.code === '23505' && error.message.includes('reports_numero_key')) {
          await db.outbox.update(item.id, {
            status: 'conflict',
            lastError: 'El N° de boleta ya está registrado.',
            attempts: item.attempts + 1,
          })
          result.conflicts += 1
          continue
        }

        if (isNetworkError(error)) {
          await db.outbox.update(item.id, {
            status: 'pending',
            lastError: errorMessage(error),
            attempts: item.attempts + 1,
          })
          result.offline = true
          return result
        }

        await db.outbox.update(item.id, {
          status: 'error',
          lastError: errorMessage(error),
          attempts: item.attempts + 1,
        })
        result.errors += 1
        continue
      }

      await db.outbox.delete(item.id)
      result.synced += 1
    } catch (error) {
      if (isNetworkError(error)) {
        await db.outbox.update(item.id, {
          status: 'pending',
          lastError: errorMessage(error),
          attempts: item.attempts + 1,
        })
        result.offline = true
        return result
      }

      await db.outbox.update(item.id, {
        status: 'error',
        lastError: errorMessage(error),
        attempts: item.attempts + 1,
      })
      result.errors += 1
    }
  }

  return result
}

let syncInFlight: Promise<SyncResult> | null = null

export function syncOutbox(): Promise<SyncResult> {
  if (syncInFlight) return syncInFlight

  syncInFlight = runSyncOutbox().finally(() => {
    syncInFlight = null
  })

  return syncInFlight
}
