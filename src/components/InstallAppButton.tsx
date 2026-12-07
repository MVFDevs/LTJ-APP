import { DownloadSimple } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function supportsWebInstall() {
  return typeof (Navigator.prototype as Navigator & { install?: unknown }).install === 'function'
}

/**
 * Instalar la PWA con el botón del navegador o `navigator.install()` cuando exista;
 * hoy el camino real es `beforeinstallprompt` (Chrome/Edge). Oculto si no hay ninguno.
 */
export function InstallAppButton() {
  const [available, setAvailable] = useState(supportsWebInstall)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const promptEvent = useRef<InstallPromptEvent | null>(null)
  const statusRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    function handlePrompt(event: Event) {
      event.preventDefault()
      promptEvent.current = event as InstallPromptEvent
      if (!supportsWebInstall()) setAvailable(true)
    }
    function handleInstalled() {
      setAvailable(false)
      setStatus('App instalada.')
    }
    window.addEventListener('beforeinstallprompt', handlePrompt)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  // Mover el foco al mensaje antes de que desaparezca el botón, para no perderlo (WCAG 2.4.3).
  useEffect(() => {
    if (!available && status) statusRef.current?.focus()
  }, [available, status])

  async function handleClick() {
    if (busy) return
    setBusy(true)

    try {
      if (supportsWebInstall()) {
        // Debe llamarse dentro del handler para conservar la activación del usuario.
        await (navigator as Navigator & { install: () => Promise<void> }).install()
      } else {
        const pending = promptEvent.current
        if (!pending) return
        promptEvent.current = null // el evento es de un solo uso
        await pending.prompt()
        const { outcome } = await pending.userChoice
        if (outcome === 'dismissed') {
          setStatus('Instalación cancelada.')
          return
        }
      }
      setAvailable(false)
      setStatus('App instalada.')
    } catch (error) {
      const aborted = error instanceof Error && error.name === 'AbortError'
      setStatus(aborted ? 'Instalación cancelada.' : 'No se pudo iniciar la instalación.')
      if (!aborted) console.error(error)
    } finally {
      setBusy(false)
    }
  }

  if (!available && !status) return null

  return (
    <div className="flex flex-col items-center gap-2">
      {available ? (
        <Button
          variant="outline"
          size="sm"
          aria-disabled={busy}
          onClick={() => void handleClick()}
        >
          <DownloadSimple size={16} />
          Instalar app
        </Button>
      ) : null}
      <p
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className="text-center text-xs leading-4 text-ink-muted"
      >
        {status}
      </p>
    </div>
  )
}
