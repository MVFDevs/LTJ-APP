import { formatDateTimeCL } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { EDP_TEMPLATE_VERSION, EMISOR_NOMBRE } from './config'
import { periodLabel } from './period'
import type { EdpEstadoRow, EdpItem, EdpPdfData, EdpPdfRow } from './types'

function requireClient() {
  if (!supabase) throw new Error('Supabase no está configurado.')
  return supabase
}

export async function fetchEdps(periodStart: string, nextStart: string) {
  const client = requireClient()
  const { data, error } = await client
    .from('v_edp_estado')
    .select('*')
    .gte('periodo', periodStart)
    .lt('periodo', nextStart)
    .order('obra_nombre')

  if (error) throw error
  return (data ?? []) as EdpEstadoRow[]
}

export async function fetchActiveEdps() {
  const client = requireClient()
  const { data, error } = await client
    .from('v_edp_estado')
    .select('*')
    .gt('saldo_clp', 0)
    .order('fecha_envio', { ascending: false })
    .limit(200)

  if (error) throw error
  return (data ?? []) as EdpEstadoRow[]
}

export async function fetchEdpById(edpId: string) {
  const client = requireClient()
  const { data, error } = await client.from('v_edp_estado').select('*').eq('id', edpId).single()
  if (error) throw error
  return data as EdpEstadoRow
}

export async function fetchEdpItems(edpId: string) {
  const client = requireClient()
  const { data, error } = await client
    .from('edp_items')
    .select('*')
    .eq('edp_id', edpId)
    .order('fecha')
    .order('numero')

  if (error) throw error
  return (data ?? []) as EdpItem[]
}

export async function fetchLatestPdf(edpId: string) {
  const client = requireClient()
  const { data, error } = await client
    .from('edp_pdf')
    .select('*')
    .eq('edp_id', edpId)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return (data as EdpPdfRow | null) ?? null
}

export async function generateAndStorePdf(edpId: string, generatedBy: string) {
  const client = requireClient()
  const [edp, items, latest] = await Promise.all([
    fetchEdpById(edpId),
    fetchEdpItems(edpId),
    fetchLatestPdf(edpId),
  ])

  const version = (latest?.version ?? 0) + 1
  const data: EdpPdfData = {
    obraNombre: edp.obra_nombre,
    constructoraNombre: edp.constructora_nombre,
    periodoLabel: periodLabel(edp.periodo),
    fechaEmision: edp.fecha_emision,
    items: items.map((item) => ({
      numero: item.numero,
      fecha: item.fecha,
      origen: item.origen,
      destino: item.destino,
      monto_neto_clp: item.monto_neto_clp,
    })),
    totalNeto: edp.total_neto_clp,
    iva: edp.iva_clp,
    total: edp.total_clp,
    emisorNombre: EMISOR_NOMBRE,
    generadoPor: generatedBy,
    generadoEn: formatDateTimeCL(new Date()),
  }

  const { generateEdpPdf, sha256Hex } = await import('./pdf/generate-edp-pdf')
  const blob = await generateEdpPdf(data)
  const sha256 = await sha256Hex(blob)
  // Ruta única por intento: si falla el insert de la fila, el reintento no choca.
  // shortcut: un insert fallido deja el PDF huérfano en Storage; limpiar si el volumen crece.
  const path = `edp/${edpId}/v${version}-${crypto.randomUUID()}.pdf`

  const { error: uploadError } = await client.storage
    .from('edp')
    .upload(path, blob, { contentType: 'application/pdf', upsert: false })

  if (uploadError) throw uploadError

  const { data: pdfRow, error: insertError } = await client
    .from('edp_pdf')
    .insert({
      edp_id: edpId,
      version,
      path,
      sha256,
      template_version: EDP_TEMPLATE_VERSION,
    })
    .select('*')
    .single()

  if (insertError) {
    if (insertError.code === '23505') {
      const existing = await fetchLatestPdf(edpId)
      if (existing) return existing
    }
    throw insertError
  }

  return pdfRow as EdpPdfRow
}

export async function downloadEdpPdf(edpId: string, generatedBy: string) {
  const client = requireClient()
  let pdf = await fetchLatestPdf(edpId)
  if (!pdf) {
    pdf = await generateAndStorePdf(edpId, generatedBy)
  }

  const { data: signed, error: signError } = await client.storage
    .from('edp')
    .createSignedUrl(pdf.path, 300)

  if (signError) throw signError

  try {
    await client.rpc('registrar_descarga', { p_pdf_id: pdf.id })
  } catch {
    // La descarga no debe fallar si el registro de auditoría no responde.
  }

  return signed.signedUrl
}

export async function generarEdp(obraId: string, periodStart: string) {
  const client = requireClient()
  const { data, error } = await client.rpc('generar_edp', {
    p_obra_id: obraId,
    p_periodo: periodStart,
  })

  if (error) throw error
  if (!data) throw new Error('El EDP no devolvió un identificador.')
  return data as string
}

export async function registrarHes(edpId: string, numero: string, fecha: string) {
  const client = requireClient()
  const { error } = await client
    .from('edp')
    .update({ hes_numero: numero.trim(), hes_fecha: fecha })
    .eq('id', edpId)

  if (error) throw error
}

export async function registrarPago(
  edpId: string,
  monto: number,
  fecha: string,
  nota: string,
  clientId: string,
): Promise<'created' | 'duplicate'> {
  const client = requireClient()
  const { error } = await client.from('edp_pagos').insert({
    client_id: clientId,
    edp_id: edpId,
    monto_clp: monto,
    fecha_pago: fecha,
    nota: nota.trim() || null,
  })

  if (error) {
    if (error.code === '23505' && error.message.includes('edp_pagos_client_id_key')) {
      return 'duplicate'
    }
    throw error
  }

  return 'created'
}
