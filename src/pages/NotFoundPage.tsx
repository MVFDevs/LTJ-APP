import { ArrowLeft } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/utils'

export function NotFoundPage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-5">
      <Card className="w-full max-w-md p-8 text-center">
        <p className="text-[11px] font-medium tracking-[0.14em] text-gold uppercase">404</p>
        <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink">Pantalla no encontrada</h1>
        <p className="mt-2 text-sm leading-6 text-ink-secondary">
          La ruta que buscas no existe o cambió de lugar.
        </p>
        <Link to="/" className={cn(buttonVariants({ size: 'md' }), 'mt-6')}>
          <ArrowLeft size={18} />
          Volver al inicio
        </Link>
      </Card>
    </div>
  )
}
