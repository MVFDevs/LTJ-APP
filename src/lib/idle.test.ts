import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearActivity,
  IDLE_TIMEOUT_MS,
  isIdle,
  remainingIdleMs,
  touchActivity,
} from './idle'

let store: Map<string, string>

beforeEach(() => {
  store = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('idle', () => {
  it('does not consider a session idle without activity', () => {
    expect(isIdle()).toBe(false)
  })

  it('detects idle after the timeout', () => {
    const now = Date.now()
    touchActivity(now - IDLE_TIMEOUT_MS)

    expect(isIdle(now)).toBe(true)
    expect(remainingIdleMs(now)).toBe(0)
  })

  it('resets the idle timer with recent activity', () => {
    const now = Date.now()
    touchActivity(now - IDLE_TIMEOUT_MS + 1_000)

    expect(isIdle(now)).toBe(false)
    expect(remainingIdleMs(now)).toBe(1_000)

    clearActivity()
    expect(isIdle(now)).toBe(false)
  })
})
