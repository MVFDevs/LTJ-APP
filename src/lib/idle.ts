export const IDLE_TIMEOUT_MS = 15 * 60_000

const ACTIVITY_KEY = 'ltj-last-activity'

export function touchActivity(now = Date.now()) {
  try {
    localStorage.setItem(ACTIVITY_KEY, String(now))
  } catch {
    // Sin localStorage el timer sigue funcionando en memoria.
  }
}

export function getLastActivity(): number | null {
  try {
    const value = Number(localStorage.getItem(ACTIVITY_KEY))
    return Number.isFinite(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

export function clearActivity() {
  try {
    localStorage.removeItem(ACTIVITY_KEY)
  } catch {
    // Nada que limpiar.
  }
}

export function isIdle(now = Date.now()) {
  const last = getLastActivity()
  return last !== null && now - last >= IDLE_TIMEOUT_MS
}

export function remainingIdleMs(now = Date.now()) {
  const last = getLastActivity()
  return last === null ? IDLE_TIMEOUT_MS : Math.max(0, IDLE_TIMEOUT_MS - (now - last))
}
