import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { mockInsert } = vi.hoisted(() => ({ mockInsert: vi.fn() }))

vi.mock('./supabase', () => ({
  supabase: { from: () => ({ insert: mockInsert }) },
}))

import type { ReportPayload } from './db'
import { db } from './db'
import { enqueueReport, syncOutbox } from './offline'

const payload: ReportPayload = {
  client_id: '00000000-0000-0000-0000-000000000001',
  numero: 101,
  fecha: '2026-11-15',
  origen: 'Origen',
  destino: 'Destino',
  monto_neto_clp: 10000,
  obra_id: '00000000-0000-0000-0000-000000000002',
  camion_id: '00000000-0000-0000-0000-000000000003',
  conductor_id: '00000000-0000-0000-0000-000000000004',
}

describe('syncOutbox', () => {
  beforeEach(async () => {
    vi.stubGlobal('navigator', { onLine: true })
    mockInsert.mockReset()
    await db.outbox.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('deletes the item after a successful insert', async () => {
    mockInsert.mockResolvedValue({ error: null })
    await enqueueReport(payload)

    const result = await syncOutbox()

    expect(result).toMatchObject({ synced: 1, conflicts: 0, errors: 0, offline: false })
    expect(await db.outbox.count()).toBe(0)
  })

  it('treats a repeated client_id as an already synced report', async () => {
    mockInsert.mockResolvedValue({
      error: {
        code: '23505',
        message: 'duplicate key value violates unique constraint "reports_client_id_key"',
      },
    })
    await enqueueReport(payload)

    const result = await syncOutbox()

    expect(result.synced).toBe(1)
    expect(await db.outbox.count()).toBe(0)
  })

  it('keeps the item in conflict when the boleta number exists', async () => {
    mockInsert.mockResolvedValue({
      error: {
        code: '23505',
        message: 'duplicate key value violates unique constraint "reports_numero_key"',
      },
    })
    await enqueueReport(payload)

    const result = await syncOutbox()

    const [item] = await db.outbox.toArray()
    expect(result.conflicts).toBe(1)
    expect(item.status).toBe('conflict')
    expect(item.id).toBeDefined()
  })

  it('leaves the item pending on a network error', async () => {
    mockInsert.mockResolvedValue({ error: { code: '', message: 'Failed to fetch' } })
    await enqueueReport(payload)

    const result = await syncOutbox()

    const [item] = await db.outbox.toArray()
    expect(result.offline).toBe(true)
    expect(item.status).toBe('pending')
  })
})
