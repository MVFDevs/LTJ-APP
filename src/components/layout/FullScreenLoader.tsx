import { Logo } from '@/components/ui/Logo'

export function FullScreenLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas">
      <div className="flex flex-col items-center gap-4">
        <Logo size={48} />
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-gold" />
        <p className="text-xs text-ink-muted">Cargando…</p>
      </div>
    </div>
  )
}
