import type { CurrencyCode, Expense, LanguageCode, MonthKey } from '../types/finance'

const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { locale: string; currency: string; symbol: string; thousands: string; decimal: string }
> = {
  BRL: { locale: 'pt-BR', currency: 'BRL', symbol: 'R$', thousands: '.', decimal: ',' },
  USD: { locale: 'en-US', currency: 'USD', symbol: '$', thousands: ',', decimal: '.' },
  EUR: { locale: 'pt-PT', currency: 'EUR', symbol: '€', thousands: '.', decimal: ',' },
}

export function getCurrencySymbol(currency: CurrencyCode = 'BRL'): string {
  return CURRENCY_CONFIG[currency].symbol
}

export function getCurrencyPlaceholder(currency: CurrencyCode = 'BRL'): string {
  return `0${CURRENCY_CONFIG[currency].decimal}00`
}

export function formatAmountForInput(value: number, currency: CurrencyCode = 'BRL'): string {
  if (!Number.isFinite(value) || value <= 0) return ''
  const { thousands, decimal } = CURRENCY_CONFIG[currency]
  const fixed = value.toFixed(2)
  const [intPart, decPart] = fixed.split('.')
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thousands)
  return `${groupedInt}${decimal}${decPart}`
}

export function formatCurrencyInputFromDigits(
  raw: string,
  currency: CurrencyCode = 'BRL',
  maxAmount = 100_000
): { formatted: string; numericValue: number; capped: boolean } {
  const digits = raw.replace(/\D/g, '').slice(0, 12)
  if (!digits) return { formatted: '', numericValue: 0, capped: false }
  const cents = Number.parseInt(digits, 10)
  if (!Number.isFinite(cents) || cents <= 0) {
    return { formatted: '', numericValue: 0, capped: false }
  }
  const rawValue = cents / 100
  const capped = rawValue > maxAmount
  const numericValue = capped ? maxAmount : rawValue
  return {
    formatted: formatAmountForInput(numericValue, currency),
    numericValue,
    capped,
  }
}

export function formatCurrency(value: number, currency: CurrencyCode = 'BRL'): string {
  const cfg = CURRENCY_CONFIG[currency]
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatCompactCurrency(
  value: number,
  currency: CurrencyCode = 'BRL',
  language: LanguageCode = 'pt'
): string {
  const cfg = CURRENCY_CONFIG[currency]
  const locale = language === 'en' ? 'en-US' : language === 'es' ? 'es-ES' : 'pt-BR'
  if (Math.abs(value) >= 1000) {
    return `${cfg.symbol} ${(value / 1000).toLocaleString(locale, {
      maximumFractionDigits: 1,
    })}k`
  }
  return formatCurrency(value, currency)
}

export function parseCurrencyInput(raw: string): number {
  const cleaned = raw.replace(/[^\d,.-]/g, '')
  if (!cleaned) return 0
  // Handle Brazilian format (1.234,56) or dot decimal (1234.56)
  const hasComma = cleaned.includes(',')
  if (hasComma) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.')
    const num = Number.parseFloat(normalized)
    return Number.isFinite(num) ? Math.max(0, num) : 0
  }
  const num = Number.parseFloat(cleaned)
  return Number.isFinite(num) ? Math.max(0, num) : 0
}

export function getTodayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function shiftISODate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays)
  const yy = dt.getFullYear()
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function getCurrentMonthKey(): MonthKey {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function parseMonthKey(monthKey: MonthKey): { year: number; month: number } {
  const [y, m] = monthKey.split('-').map(Number)
  return { year: y, month: m } // month is 1..12
}

export function buildMonthKey(year: number, month: number): MonthKey {
  return `${year}-${String(month).padStart(2, '0')}`
}

export function shiftMonthKey(monthKey: MonthKey, delta: number): MonthKey {
  const { year, month } = parseMonthKey(monthKey)
  const d = new Date(year, month - 1 + delta, 1)
  return buildMonthKey(d.getFullYear(), d.getMonth() + 1)
}

export function compareMonthKeys(a: MonthKey, b: MonthKey): number {
  return a.localeCompare(b)
}

const MONTHS_BY_LANG: Record<LanguageCode, string[]> = {
  pt: [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  es: [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ],
}

const MONTHS_SHORT_BY_LANG: Record<LanguageCode, string[]> = {
  pt: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
}

export function getMonthLabel(
  monthKey: MonthKey,
  includeYear = true,
  language: LanguageCode = 'pt'
): string {
  const { year, month } = parseMonthKey(monthKey)
  const name = MONTHS_BY_LANG[language]?.[month - 1] ?? ''
  return includeYear ? `${name} ${year}` : name
}

export function getShortMonthLabel(
  monthKey: MonthKey,
  includeYear = false,
  language: LanguageCode = 'pt'
): string {
  const { year, month } = parseMonthKey(monthKey)
  const name = MONTHS_SHORT_BY_LANG[language]?.[month - 1] ?? ''
  return includeYear ? `${name}/${String(year).slice(-2)}` : name
}

export function getMonthNameByIndex(
  monthIndex1To12: number,
  language: LanguageCode = 'pt'
): string {
  return MONTHS_BY_LANG[language]?.[monthIndex1To12 - 1] ?? ''
}

export function getShortMonthNameByIndex(
  monthIndex1To12: number,
  language: LanguageCode = 'pt'
): string {
  return MONTHS_SHORT_BY_LANG[language]?.[monthIndex1To12 - 1] ?? ''
}

export function clampDayToMonth(year: number, month: number, day: number): string {
  const lastDay = new Date(year, month, 0).getDate()
  const safeDay = Math.min(Math.max(1, day), lastDay)
  return `${year}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`
}

export function formatDueDate(isoDate: string, language: LanguageCode = 'pt'): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const [, m, d] = parts
  const monthShort = MONTHS_SHORT_BY_LANG[language]?.[Number(m) - 1] ?? m
  return `${d} ${monthShort}`
}

export function isExpenseOverdue(expense: Expense, todayISO: string = getTodayISO()): boolean {
  return !expense.paid && expense.dueDate < todayISO
}

export function getDaysOverdue(dueDate: string, todayISO: string = getTodayISO()): number {
  const a = new Date(`${dueDate}T00:00:00`)
  const b = new Date(`${todayISO}T00:00:00`)
  const diff = Math.floor((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24))
  return Math.max(0, diff)
}

export function generateId(prefix = 'kora'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}
