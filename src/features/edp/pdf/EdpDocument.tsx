import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { EMISOR_DETALLE } from '../config'
import type { EdpPdfData } from '../types'
import { formatCLP, formatDateCL } from '@/lib/format'

const COLORS = {
  green: '#074015',
  olive: '#385623',
  gold: '#B78644',
  ink: '#17211B',
  muted: '#68776D',
  border: '#DCE5D9',
  light: '#F5F8F3',
  white: '#FFFFFF',
}

// 12 deja espacio para totales y firma en la última página A4.
const PER_PAGE = 12

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingHorizontal: 40,
    paddingBottom: 56,
    backgroundColor: COLORS.white,
    color: COLORS.ink,
    fontFamily: 'Roboto',
    fontSize: 9,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  logo: { width: 82, height: 82 },
  titleBlock: { marginLeft: 16 },
  title: { color: COLORS.green, fontFamily: 'Roboto', fontWeight: 'bold', fontSize: 21 },
  subtitle: { marginTop: 4, color: COLORS.muted, fontSize: 10 },
  tagline: { marginTop: 2, color: COLORS.muted, fontSize: 9 },
  rule: { height: 1.5, backgroundColor: COLORS.gold, marginBottom: 16 },
  info: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  infoCol: { width: '48%' },
  label: {
    marginBottom: 3,
    color: COLORS.muted,
    fontFamily: 'Roboto',
    fontWeight: 'bold',
    fontSize: 7.2,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  value: { color: COLORS.ink, fontFamily: 'Roboto', fontWeight: 'bold', fontSize: 10.5 },
  labelSpaced: { marginTop: 10 },
  headRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.olive,
    paddingVertical: 7,
  },
  headCell: {
    color: COLORS.white,
    fontFamily: 'Roboto',
    fontWeight: 'bold',
    fontSize: 7.2,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 6.5,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  rowAlt: { backgroundColor: COLORS.light },
  cell: { color: COLORS.ink, fontFamily: 'Roboto', fontSize: 8.6 },
  item: { width: 30, textAlign: 'center' },
  fecha: { width: 64, textAlign: 'center' },
  numero: { width: 60, textAlign: 'center' },
  desde: { width: 135, paddingLeft: 7 },
  hasta: { width: 135, paddingLeft: 7 },
  valor: {
    width: 91,
    paddingRight: 7,
    textAlign: 'right',
    fontFamily: 'Roboto',
    fontWeight: 'bold',
  },
  note: { marginTop: 8, color: COLORS.muted, fontSize: 7.4 },
  totalsWrap: {
    alignSelf: 'flex-end',
    width: 226,
    marginTop: 18,
    borderWidth: 0.6,
    borderColor: COLORS.border,
    backgroundColor: COLORS.light,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  totalLabel: {
    color: COLORS.muted,
    fontFamily: 'Roboto',
    fontWeight: 'bold',
    fontSize: 8.2,
    textTransform: 'uppercase',
  },
  totalValue: { color: COLORS.ink, fontFamily: 'Roboto', fontWeight: 'bold', fontSize: 10 },
  totalBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.olive,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  totalBarLabel: { color: COLORS.white, fontFamily: 'Roboto', fontWeight: 'bold', fontSize: 9 },
  totalBarValue: { color: COLORS.white, fontFamily: 'Roboto', fontWeight: 'bold', fontSize: 11 },
  signature: { marginTop: 36 },
  signatureLabel: { color: COLORS.muted, fontSize: 9 },
  signatureName: {
    marginTop: 4,
    color: COLORS.ink,
    fontFamily: 'Roboto',
    fontWeight: 'bold',
    fontSize: 11,
  },
  signatureDetail: { marginTop: 2, color: COLORS.muted, fontSize: 8 },
  footer: {
    position: 'absolute',
    left: 40,
    right: 40,
    bottom: 24,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
    paddingTop: 6,
  },
  footerText: { color: COLORS.muted, fontSize: 7, textAlign: 'center' },
})

function TableHeader() {
  return (
    <View style={styles.headRow}>
      <Text style={[styles.headCell, styles.item]}>ITEM</Text>
      <Text style={[styles.headCell, styles.fecha]}>FECHA</Text>
      <Text style={[styles.headCell, styles.numero]}>N° DE REPORT</Text>
      <Text style={[styles.headCell, styles.desde]}>DESDE</Text>
      <Text style={[styles.headCell, styles.hasta]}>HASTA</Text>
      <Text style={[styles.headCell, styles.valor]}>VALOR NETO</Text>
    </View>
  )
}

function TableRow({
  item,
  index,
  startIndex,
}: {
  item: EdpPdfData['items'][number]
  index: number
  startIndex: number
}) {
  const rowStyle = index % 2 === 0 ? [styles.row, styles.rowAlt] : [styles.row]

  return (
    <View style={rowStyle} wrap={false}>
      <Text style={[styles.cell, styles.item]}>{startIndex + index + 1}</Text>
      <Text style={[styles.cell, styles.fecha]}>{formatDateCL(item.fecha)}</Text>
      <Text style={[styles.cell, styles.numero]}>{item.numero}</Text>
      <Text style={[styles.cell, styles.desde]}>{item.origen}</Text>
      <Text style={[styles.cell, styles.hasta]}>{item.destino}</Text>
      <Text style={[styles.cell, styles.valor]}>{formatCLP(item.monto_neto_clp)}</Text>
    </View>
  )
}

function Totals({ data }: { data: EdpPdfData }) {
  return (
    <View style={styles.totalsWrap}>
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total neto</Text>
        <Text style={styles.totalValue}>{formatCLP(data.totalNeto)}</Text>
      </View>
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>IVA 19%</Text>
        <Text style={styles.totalValue}>{formatCLP(data.iva)}</Text>
      </View>
      <View style={styles.totalBar}>
        <Text style={styles.totalBarLabel}>TOTAL</Text>
        <Text style={styles.totalBarValue}>{formatCLP(data.total)}</Text>
      </View>
    </View>
  )
}

function Footer({ data }: { data: EdpPdfData }) {
  return (
    <View fixed style={styles.footer}>
      <Text
        style={styles.footerText}
        render={({ pageNumber, totalPages }) =>
          `Documento generado por LTJ APP · ${data.generadoPor} · ${data.generadoEn} · Página ${pageNumber} de ${totalPages}`
        }
      />
    </View>
  )
}

function chunk<T>(items: T[], size: number) {
  const result: T[][] = []
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size))
  }
  return result.length > 0 ? result : [[]]
}

export function EdpDocument({ data }: { data: EdpPdfData }) {
  const pages = chunk(data.items, PER_PAGE)

  return (
    <Document
      title={`Estado de Pago · ${data.obraNombre} · ${data.periodoLabel}`}
      author={EMISOR_DETALLE}
      subject="Estado de Pago"
    >
      {pages.map((pageItems, pageIndex) => {
        const isLast = pageIndex === pages.length - 1
        const startIndex = pageIndex * PER_PAGE

        return (
          <Page key={pageIndex} size="A4" style={styles.page}>
            <View style={styles.header}>
              <Image src="/brand/logo-edp.png" style={styles.logo} />
              <View style={styles.titleBlock}>
                <Text style={styles.title}>ESTADO DE PAGO</Text>
                <Text style={styles.subtitle}>Período: {data.periodoLabel}</Text>
                <Text style={styles.tagline}>Servicio de transportes · Carga 1,8 T</Text>
              </View>
            </View>
            <View style={styles.rule} />

            {pageIndex === 0 ? (
              <View style={styles.info}>
                <View style={styles.infoCol}>
                  <Text style={styles.label}>Señores</Text>
                  <Text style={styles.value}>{data.constructoraNombre}</Text>
                  <Text style={[styles.label, styles.labelSpaced]}>Obra</Text>
                  <Text style={styles.value}>{data.obraNombre}</Text>
                </View>
                <View style={styles.infoCol}>
                  <Text style={styles.label}>Fecha de emisión</Text>
                  <Text style={styles.value}>{formatDateCL(data.fechaEmision)}</Text>
                  <Text style={[styles.label, styles.labelSpaced]}>Reports del período</Text>
                  <Text style={styles.value}>{data.items.length}</Text>
                </View>
              </View>
            ) : null}

            <TableHeader />
            {pageItems.map((item, index) => (
              <TableRow key={`${item.numero}-${index}`} item={item} index={index} startIndex={startIndex} />
            ))}

            {isLast ? (
              <>
                <Text style={styles.note}>
                  Valores expresados en pesos chilenos (CLP). IVA 19%.
                </Text>
                <Totals data={data} />
                <View style={styles.signature}>
                  <Text style={styles.signatureLabel}>Atentamente,</Text>
                  <Text style={styles.signatureName}>{data.emisorNombre}</Text>
                  <Text style={styles.signatureDetail}>{EMISOR_DETALLE}</Text>
                </View>
              </>
            ) : null}

            <Footer data={data} />
          </Page>
        )
      })}
    </Document>
  )
}
