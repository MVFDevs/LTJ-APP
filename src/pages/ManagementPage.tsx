import { Buildings, HardHat, Plus, Truck, User } from '@phosphor-icons/react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { PageHeader } from '@/components/ui/PageHeader'
import { useCatalogs } from '@/features/catalogs/use-catalogs'
import { cn } from '@/lib/utils'

const tabs = [
  { id: 'obras', label: 'Obras' },
  { id: 'empresas', label: 'Empresas' },
  { id: 'camiones', label: 'Camiones' },
  { id: 'choferes', label: 'Choferes' },
] as const

type TabId = (typeof tabs)[number]['id']

export function ManagementPage() {
  const [tab, setTab] = useState<TabId>('obras')
  const { data, isLoading, error } = useCatalogs()

  const obras = data?.obras ?? []
  const constructoras = data?.constructoras ?? []
  const camiones = data?.camiones ?? []
  const conductores = data?.conductores ?? []
  const constructoraNombre = (id: string) =>
    constructoras.find((constructora) => constructora.id === id)?.nombre ?? '—'

  return (
    <>
      <PageHeader
        title="Gestión"
        subtitle="Constructoras, obras y flota"
        action={
          <Button
            onClick={() =>
              toast.info('Agregar registro', {
                description: 'Los formularios de alta se conectarán a Supabase.',
              })
            }
          >
            <Plus size={18} weight="bold" />
            Agregar
          </Button>
        }
      />

      <div
        role="tablist"
        aria-label="Secciones de gestión"
        className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              'h-9 shrink-0 rounded-lg px-4 text-xs font-medium transition-colors',
              tab === item.id
                ? 'bg-gold-container text-gold-soft'
                : 'text-ink-secondary hover:bg-elevated hover:text-ink',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-4" role="tabpanel">
        {isLoading ? (
          <Card className="p-6 text-sm text-ink-secondary">Cargando catálogos…</Card>
        ) : error ? (
          <Card className="p-6">
            <p className="text-sm font-medium text-ink">No se pudieron cargar los catálogos</p>
            <p className="mt-1 text-xs text-danger">{error.message}</p>
          </Card>
        ) : (
          <>
            {tab === 'obras' ? (
              <Card className="overflow-hidden">
                <div className="flex items-center gap-2 border-b border-line px-5 py-4">
                  <HardHat size={18} className="text-gold" />
                  <h2 className="text-sm font-medium text-ink">Obras activas</h2>
                  <Chip tone="neutral" className="ml-auto">
                    {obras.length}
                  </Chip>
                </div>
                {obras.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-ink-muted">No hay obras cargadas.</p>
                ) : (
                  <div className="divide-y divide-line">
                    {obras.map((obra) => (
                      <div
                        key={obra.id}
                        className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-medium text-ink">{obra.nombre}</p>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {constructoraNombre(obra.constructora_id)} · Plazo{' '}
                            {obra.plazo_pago_dias} días
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Chip tone="success">Activa</Chip>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              toast.info('Editar obra', {
                                description: 'El formulario se conectará a Supabase.',
                              })
                            }
                          >
                            Editar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ) : null}

            {tab === 'empresas' ? (
              <Card className="overflow-hidden">
                <div className="flex items-center gap-2 border-b border-line px-5 py-4">
                  <Buildings size={18} className="text-gold" />
                  <h2 className="text-sm font-medium text-ink">Constructoras</h2>
                  <Chip tone="neutral" className="ml-auto">
                    {constructoras.length}
                  </Chip>
                </div>
                {constructoras.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-ink-muted">No hay constructoras cargadas.</p>
                ) : (
                  <div className="divide-y divide-line">
                    {constructoras.map((constructora) => (
                      <div
                        key={constructora.id}
                        className="flex items-center justify-between gap-3 px-5 py-4"
                      >
                        <p className="text-sm text-ink">{constructora.nombre}</p>
                        <Chip tone="success">Activa</Chip>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ) : null}

            {tab === 'camiones' ? (
              <Card className="overflow-hidden">
                <div className="flex items-center gap-2 border-b border-line px-5 py-4">
                  <Truck size={18} className="text-gold" />
                  <h2 className="text-sm font-medium text-ink">Flota</h2>
                  <Chip tone="neutral" className="ml-auto">
                    {camiones.length}
                  </Chip>
                </div>
                {camiones.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-ink-muted">No hay camiones cargados.</p>
                ) : (
                  <div className="divide-y divide-line">
                    {camiones.map((camion) => (
                      <div
                        key={camion.id}
                        className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-medium text-ink">{camion.patente}</p>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {Number(camion.tonelaje).toLocaleString('es-CL', {
                              minimumFractionDigits: 1,
                            })}{' '}
                            T
                          </p>
                        </div>
                        <Chip tone="success">Activo</Chip>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ) : null}

            {tab === 'choferes' ? (
              <Card className="overflow-hidden">
                <div className="flex items-center gap-2 border-b border-line px-5 py-4">
                  <User size={18} className="text-gold" />
                  <h2 className="text-sm font-medium text-ink">Choferes</h2>
                  <Chip tone="neutral" className="ml-auto">
                    {conductores.length}
                  </Chip>
                </div>
                {conductores.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-ink-muted">No hay choferes cargados.</p>
                ) : (
                  <div className="divide-y divide-line">
                    {conductores.map((conductor) => (
                      <div
                        key={conductor.id}
                        className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <p className="text-sm font-medium text-ink">{conductor.nombre}</p>
                        <Chip tone="success">Activo</Chip>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ) : null}
          </>
        )}
      </div>

      <p className="mt-4 text-xs text-ink-muted">
        Catálogos cargados desde Supabase. Los formularios de alta y edición se agregan en la
        siguiente iteración.
      </p>
    </>
  )
}
