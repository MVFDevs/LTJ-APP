import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from './ui/Button'

export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh && !offlineReady) return null

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-card border border-line bg-elevated p-4 shadow-2xl lg:bottom-6"
    >
      <p className="text-sm font-medium text-ink">
        {needRefresh ? 'Nueva versión disponible' : 'App lista sin conexión'}
      </p>
      <p className="mt-1 text-xs text-ink-secondary">
        {needRefresh
          ? 'Actualiza para cargar los últimos cambios.'
          : 'LTJ APP ya puede abrirse sin internet para tus borradores.'}
      </p>
      <div className="mt-3 flex gap-2">
        {needRefresh ? (
          <Button size="sm" onClick={() => void updateServiceWorker(true)}>
            Actualizar
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setNeedRefresh(false)
            setOfflineReady(false)
          }}
        >
          Cerrar
        </Button>
      </div>
    </div>
  )
}
