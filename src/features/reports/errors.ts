export function mapReportError(error: { code?: string; message: string }) {
  if (error.code === '23505' && error.message.includes('reports_numero_key')) {
    return 'El N° de boleta ya está registrado.'
  }
  if (error.code === '23505' && error.message.includes('reports_client_id_key')) {
    return 'Este report ya fue guardado. Revisa la lista antes de reintentar.'
  }
  if (error.message.includes('ya está incluido en un EDP emitido')) {
    return 'Este report está incluido en un EDP emitido y no se puede editar.'
  }
  return error.message
}
