import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockInsert } = vi.hoisted(() => ({ mockInsert: vi.fn() }))

vi.mock('@/lib/supabase', () => ({
  supabase: { from: () => ({ insert: mockInsert }) },
}))

import { registrarPago } from './service'

describe('registrarPago', () => {
  beforeEach(() => {
    mockInsert.mockReset()
  })

  it('creates a payment with the provided client_id', async () => {
    mockInsert.mockResolvedValue({ error: null })

    const result = await registrarPago('edp-1', 500000, '2026-12-07', 'abono', 'client-1')

    expect(result).toBe('created')
    expect(mockInsert).toHaveBeenCalledWith({
      client_id: 'client-1',
      edp_id: 'edp-1',
      monto_clp: 500000,
      fecha_pago: '2026-12-07',
      nota: 'abono',
    })
  })

  it('returns duplicate when the same client_id was already recorded', async () => {
    mockInsert.mockResolvedValue({
      error: {
        code: '23505',
        message: 'duplicate key value violates unique constraint "edp_pagos_client_id_key"',
      },
    })

    await expect(
      registrarPago('edp-1', 500000, '2026-12-07', '', 'client-1'),
    ).resolves.toBe('duplicate')
  })

  it('throws other database errors', async () => {
    mockInsert.mockResolvedValue({
      error: { code: '42501', message: 'new row violates row-level security policy' },
    })

    await expect(
      registrarPago('edp-1', 500000, '2026-12-07', '', 'client-1'),
    ).rejects.toMatchObject({ code: '42501' })
  })
})
