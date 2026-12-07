import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Catalogs } from './types'

async function fetchCatalogs(): Promise<Catalogs> {
  if (!supabase) throw new Error('Supabase no está configurado.')

  const [constructoras, obras, camiones, conductores] = await Promise.all([
    supabase.from('constructoras').select('id, nombre').eq('activo', true).order('nombre'),
    supabase
      .from('obras')
      .select('id, nombre, constructora_id, plazo_pago_dias, dias_alerta_hes')
      .eq('activo', true)
      .order('nombre'),
    supabase.from('camiones').select('id, patente, tonelaje').eq('activo', true).order('patente'),
    supabase.from('conductores').select('id, nombre').eq('activo', true).order('nombre'),
  ])

  for (const result of [constructoras, obras, camiones, conductores]) {
    if (result.error) throw result.error
  }

  return {
    constructoras: (constructoras.data ?? []) as Catalogs['constructoras'],
    obras: (obras.data ?? []) as Catalogs['obras'],
    camiones: (camiones.data ?? []) as Catalogs['camiones'],
    conductores: (conductores.data ?? []) as Catalogs['conductores'],
  }
}

export function useCatalogs() {
  return useQuery({
    queryKey: ['catalogs'],
    queryFn: fetchCatalogs,
    enabled: Boolean(supabase),
    staleTime: 5 * 60_000,
  })
}
