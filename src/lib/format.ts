const clpFormatter = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export function formatCLP(value: number) {
  return clpFormatter.format(value).replace(/\u00a0/g, ' ')
}

function formatDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date)
  const get = (type: 'day' | 'month' | 'year') =>
    parts.find((part) => part.type === type)?.value ?? ''
  return `${get('day')}/${get('month')}/${get('year')}`
}

export function formatDateCL(value: string | Date) {
  if (value instanceof Date) {
    return formatDateParts(value)
  }

  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return formatDateParts(new Date(year, month - 1, day))
}

export function todayISO() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function formatDateTimeCL(value: Date) {
  const date = formatDateParts(value)
  const time = new Intl.DateTimeFormat('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(value)
  return `${date} ${time}`
}

export function monthLabel(year: number, monthIndex: number) {
  return new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric' }).format(
    new Date(year, monthIndex, 1),
  )
}
