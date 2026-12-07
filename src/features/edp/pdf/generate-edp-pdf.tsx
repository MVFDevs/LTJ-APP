import { Font, pdf } from '@react-pdf/renderer'
import type { EdpPdfData } from '../types'
import { EdpDocument } from './EdpDocument'

let fontsRegistered = false

function registerFonts() {
  if (fontsRegistered) return
  Font.register({
    family: 'Roboto',
    fonts: [
      { src: '/fonts/Roboto-Regular.ttf', fontWeight: 'normal' },
      { src: '/fonts/Roboto-Bold.ttf', fontWeight: 'bold' },
    ],
  })
  fontsRegistered = true
}

export async function generateEdpPdf(data: EdpPdfData): Promise<Blob> {
  registerFonts()
  return pdf(<EdpDocument data={data} />).toBlob()
}

export async function sha256Hex(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}
