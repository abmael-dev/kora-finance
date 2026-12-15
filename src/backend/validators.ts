import type {
  AppSettings,
  Category,
  CategoryIconName,
  CurrencyCode,
  Expense,
  ExpenseType,
  LanguageCode,
  MonthKey,
  ThemeMode,
} from '../types/finance'

export const LIMITS = {
  MAX_EXPENSE_AMOUNT: 100_000,
  MIN_EXPENSE_AMOUNT: 0.01,
  MAX_EXPENSE_NAME_LENGTH: 25,
  MAX_EXPENSE_NOTES_LENGTH: 128,
  MAX_VOICE_TRANSCRIPT_LENGTH: 300,
  MAX_CATEGORY_NAME_LENGTH: 30,
  MAX_CATEGORY_DESC_LENGTH: 80,
  MAX_EXPENSES_PER_MONTH: 500,
  MAX_CATEGORIES: 40,
  MAX_STORAGE_BYTES: 1_500_000, // 1.5 MB soft cap to keep phone storage lean
} as const

const MONTH_KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/
const ISO_DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g
const HTML_BRACKETS_RE = /[<>]/g
const JS_PROTOCOL_RE = /javascript\s*:/gi

export const ALLOWED_CURRENCIES: ReadonlySet<CurrencyCode> = new Set(['BRL', 'USD', 'EUR'])
export const ALLOWED_LANGUAGES: ReadonlySet<LanguageCode> = new Set(['pt', 'en', 'es'])
export const ALLOWED_THEMES: ReadonlySet<ThemeMode> = new Set(['light', 'dark'])
export const ALLOWED_EXPENSE_TYPES: ReadonlySet<ExpenseType> = new Set(['fixed', 'variable'])
export const ALLOWED_CATEGORY_ICONS: ReadonlySet<CategoryIconName> = new Set([
  'home',
  'utensils',
  'car',
  'heart-pulse',
  'ticket',
  'graduation-cap',
  'credit-card',
  'zap',
  'shopping-bag',
  'smartphone',
  'plane',
  'piggy-bank',
  'dumbbell',
  'tv',
  'tag',
])

export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') {
    throw new ValidationError('Texto inválido.')
  }
  const cleaned = value
    .replace(CONTROL_CHARS_RE, '')
    .replace(HTML_BRACKETS_RE, '')
    .replace(JS_PROTOCOL_RE, '')
    .trim()

  if (cleaned.length > maxLength) {
    throw new ValidationError(`Máximo de ${maxLength} caracteres permitido.`)
  }
  return cleaned
}

export function assertValidMonthKey(monthKey: unknown): MonthKey {
  if (typeof monthKey !== 'string' || !MONTH_KEY_RE.test(monthKey)) {
    throw new ValidationError('Mês de referência inválido.')
  }
  return monthKey
}

export function assertValidISODate(dueDate: unknown): string {
  if (typeof dueDate !== 'string' || !ISO_DATE_RE.test(dueDate)) {
    throw new ValidationError('Data de vencimento inválida.')
  }
  const [y, m, d] = dueDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    throw new ValidationError('Data de vencimento inexistente.')
  }
  return dueDate
}

export function assertValidSafeId(id: unknown, label = 'Identificador'): string {
  if (typeof id !== 'string' || !SAFE_ID_RE.test(id)) {
    throw new ValidationError(`${label} inválido.`)
  }
  return id
}

export function assertValidAmount(amount: unknown): number {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    throw new ValidationError('Valor inválido.')
  }
  const rounded = Math.round(amount * 100) / 100
  if (rounded < LIMITS.MIN_EXPENSE_AMOUNT) {
    throw new ValidationError('Informe um valor maior que zero.')
  }
  if (rounded > LIMITS.MAX_EXPENSE_AMOUNT) {
    throw new ValidationError('O valor máximo permitido é 100.000,00.')
  }
  return rounded
}

export interface ValidatedExpensePayload {
  name: string
  amount: number
  categoryId: string
  dueDate: string
  type: ExpenseType
  notes?: string
  recurringEndMonth?: MonthKey
}

export function validateExpensePayload(
  raw: unknown,
  validCategoryIds: ReadonlySet<string>
): ValidatedExpensePayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError('Dados do gasto inválidos.')
  }

  const obj = raw as Record<string, unknown>

  // Whitelist fields strictly (prevents mass assignment / prototype pollution)
  const name = sanitizeText(obj.name, LIMITS.MAX_EXPENSE_NAME_LENGTH)
  if (name.length === 0) {
    throw new ValidationError('Digite o nome do gasto.')
  }

  const amount = assertValidAmount(obj.amount)
  const dueDate = assertValidISODate(obj.dueDate)

  if (typeof obj.type !== 'string' || !ALLOWED_EXPENSE_TYPES.has(obj.type as ExpenseType)) {
    throw new ValidationError('Tipo de gasto inválido.')
  }
  const type = obj.type as ExpenseType

  const categoryId = assertValidSafeId(obj.categoryId, 'Categoria')
  if (validCategoryIds.size > 0 && !validCategoryIds.has(categoryId)) {
    throw new ValidationError('Categoria selecionada não existe.')
  }

  let notes: string | undefined
  if (obj.notes !== undefined && obj.notes !== null && obj.notes !== '') {
    const cleanedNotes = sanitizeText(obj.notes, LIMITS.MAX_EXPENSE_NOTES_LENGTH)
    if (cleanedNotes.length > 0) {
      notes = cleanedNotes
    }
  }

  let recurringEndMonth: MonthKey | undefined
  if (
    type === 'fixed' &&
    obj.recurringEndMonth !== undefined &&
    obj.recurringEndMonth !== null &&
    obj.recurringEndMonth !== ''
  ) {
    const validEnd = assertValidMonthKey(obj.recurringEndMonth)
    const startMonth = dueDate.slice(0, 7)
    if (validEnd < startMonth) {
      throw new ValidationError('O mês final deve ser igual ou posterior ao mês de vencimento.')
    }
    recurringEndMonth = validEnd
  }

  return {
    name,
    amount,
    categoryId,
    dueDate,
    type,
    notes,
    recurringEndMonth,
  }
}

export interface ValidatedCategoryPayload {
  name: string
  color: string
  icon: CategoryIconName
  description?: string
}

export function validateCategoryPayload(raw: unknown): ValidatedCategoryPayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError('Dados da categoria inválidos.')
  }

  const obj = raw as Record<string, unknown>
  const name = sanitizeText(obj.name, LIMITS.MAX_CATEGORY_NAME_LENGTH)
  if (name.length === 0) {
    throw new ValidationError('Digite o nome da categoria.')
  }

  if (typeof obj.color !== 'string' || !HEX_COLOR_RE.test(obj.color)) {
    throw new ValidationError('Cor da categoria inválida.')
  }

  if (
    typeof obj.icon !== 'string' ||
    !ALLOWED_CATEGORY_ICONS.has(obj.icon as CategoryIconName)
  ) {
    throw new ValidationError('Ícone da categoria inválido.')
  }

  let description: string | undefined
  if (obj.description !== undefined && obj.description !== null && obj.description !== '') {
    const cleaned = sanitizeText(obj.description, LIMITS.MAX_CATEGORY_DESC_LENGTH)
    if (cleaned.length > 0) {
      description = cleaned
    }
  }

  return {
    name,
    color: obj.color,
    icon: obj.icon as CategoryIconName,
    description,
  }
}

export function validateSettingsUpdate(raw: unknown): Partial<AppSettings> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError('Configurações inválidas.')
  }
  const obj = raw as Record<string, unknown>
  const out: Partial<AppSettings> = {}

  if (obj.theme !== undefined) {
    if (typeof obj.theme !== 'string' || !ALLOWED_THEMES.has(obj.theme as ThemeMode)) {
      throw new ValidationError('Tema inválido.')
    }
    out.theme = obj.theme as ThemeMode
  }

  if (obj.currency !== undefined) {
    if (
      typeof obj.currency !== 'string' ||
      !ALLOWED_CURRENCIES.has(obj.currency as CurrencyCode)
    ) {
      throw new ValidationError('Moeda inválida.')
    }
    out.currency = obj.currency as CurrencyCode
  }

  if (obj.language !== undefined) {
    if (
      typeof obj.language !== 'string' ||
      !ALLOWED_LANGUAGES.has(obj.language as LanguageCode)
    ) {
      throw new ValidationError('Idioma inválido.')
    }
    out.language = obj.language as LanguageCode
  }

  return out
}

export function isValidStoredExpense(raw: unknown): raw is Expense {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const e = raw as Record<string, unknown>
  return (
    typeof e.id === 'string' &&
    SAFE_ID_RE.test(e.id) &&
    typeof e.monthKey === 'string' &&
    MONTH_KEY_RE.test(e.monthKey) &&
    typeof e.name === 'string' &&
    e.name.length > 0 &&
    e.name.length <= LIMITS.MAX_EXPENSE_NAME_LENGTH &&
    typeof e.amount === 'number' &&
    Number.isFinite(e.amount) &&
    e.amount >= LIMITS.MIN_EXPENSE_AMOUNT &&
    e.amount <= LIMITS.MAX_EXPENSE_AMOUNT &&
    typeof e.categoryId === 'string' &&
    SAFE_ID_RE.test(e.categoryId) &&
    typeof e.dueDate === 'string' &&
    ISO_DATE_RE.test(e.dueDate) &&
    typeof e.type === 'string' &&
    ALLOWED_EXPENSE_TYPES.has(e.type as ExpenseType) &&
    typeof e.paid === 'boolean' &&
    (e.recurringEndMonth === undefined ||
      (typeof e.recurringEndMonth === 'string' && MONTH_KEY_RE.test(e.recurringEndMonth)))
  )
}

export function isValidStoredCategory(raw: unknown): raw is Category {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const c = raw as Record<string, unknown>
  return (
    typeof c.id === 'string' &&
    SAFE_ID_RE.test(c.id) &&
    typeof c.name === 'string' &&
    c.name.length > 0 &&
    c.name.length <= LIMITS.MAX_CATEGORY_NAME_LENGTH &&
    typeof c.color === 'string' &&
    HEX_COLOR_RE.test(c.color) &&
    typeof c.icon === 'string' &&
    ALLOWED_CATEGORY_ICONS.has(c.icon as CategoryIconName)
  )
}
