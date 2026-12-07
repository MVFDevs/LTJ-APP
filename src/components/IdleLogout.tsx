import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import {
  clearActivity,
  getLastActivity,
  isIdle,
  remainingIdleMs,
  touchActivity,
} from '@/lib/idle'
import { useAuth } from '@/lib/use-auth'

const ACTIVITY_EVENTS = ['mousedown', 'mousemove', 'keydown', 'touchstart', 'scroll'] as const

export function IdleLogout() {
  const { session, signOut } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!session) return

    if (getLastActivity() === null) touchActivity()

    let timer: number | undefined
    let lastTouch = 0
    let signingOut = false

    const logout = () => {
      if (signingOut) return
      signingOut = true
      window.clearTimeout(timer)
      clearActivity()
      toast.info('Sesión cerrada por inactividad')
      void signOut()
        .catch(() => undefined)
        .finally(() => navigate('/login', { replace: true }))
    }

    const schedule = () => {
      window.clearTimeout(timer)
      const remaining = remainingIdleMs()
      if (remaining <= 0) {
        logout()
        return
      }
      timer = window.setTimeout(() => {
        if (isIdle()) logout()
        else schedule()
      }, remaining)
    }

    const onActivity = () => {
      if (signingOut) return
      const now = Date.now()
      if (now - lastTouch < 5_000) return
      lastTouch = now
      touchActivity(now)
      schedule()
    }

    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return
      if (isIdle()) logout()
      else onActivity()
    }

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true })
    }
    document.addEventListener('visibilitychange', onVisibility)
    schedule()

    return () => {
      window.clearTimeout(timer)
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity)
      }
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [session, signOut, navigate])

  return null
}
