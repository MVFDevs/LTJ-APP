function toMonthValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function isMonthValue(value: string | null | undefined): value is string {
  return Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value))
}

export function previousMonthValue() {
  const now = new Date()
  return toMonthValue(new Date(now.getFullYear(), now.getMonth() - 1, 1))
}

export function currentMonthValue() {
  return toMonthValue(new Date())
}

export function periodStartFromMonth(monthValue: string) {
  return `${monthValue}-01`
}

export function nextPeriodStart(periodStart: string) {
  const [year, month] = periodStart.slice(0, 10).split('-').map(Number)
  return toMonthValue(new Date(year, month, 1)) + '-01'
}

export function periodLabel(period: string) {
  const [year, month] = period.slice(0, 10).split('-').map(Number)
  const monthName = new Intl.DateTimeFormat('es-CL', { month: 'long' }).format(
    new Date(year, month - 1, 1),
  )
  return `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${year}`
}
