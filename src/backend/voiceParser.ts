import type { Category, ExpenseType, LanguageCode } from '../types/finance'
import { clampDayToMonth, getTodayISO, parseMonthKey } from '../utils/formatters'
import {
  LIMITS,
  ValidationError,
  assertValidISODate,
  assertValidMonthKey,
  sanitizeText,
} from './validators'

export interface VoiceExpenseDraft {
  name: string
  amount: number | null
  dueDate: string
  type: ExpenseType
  categoryId: string
  notes?: string
  cappedAmount?: boolean
}

const MONTH_NAME_MAP: Record<string, number> = {
  // Portuguese
  janeiro: 1,
  jan: 1,
  fevereiro: 2,
  fev: 2,
  marco: 3,
  mar: 3,
  abril: 4,
  abr: 4,
  maio: 5,
  mai: 5,
  junho: 6,
  jun: 6,
  julho: 7,
  jul: 7,
  agosto: 8,
  ago: 8,
  setembro: 9,
  set: 9,
  outubro: 10,
  out: 10,
  novembro: 11,
  nov: 11,
  dezembro: 12,
  dez: 12,
  // English
  january: 1,
  february: 2,
  feb: 2,
  march: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  december: 12,
  dec: 12,
  // Spanish
  enero: 1,
  ene: 1,
  febrero: 2,
  marzo: 3,
  mayo: 5,
  junio: 6,
  julio: 7,
  septiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
  dic: 12,
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  cat_moradia: [
    'aluguel', 'condominio', 'iptu', 'moradia', 'casa', 'apartamento', 'reforma', 'manutencao',
    'rent', 'mortgage', 'housing', 'home', 'apartment', 'maintenance', 'hoa',
    'alquiler', 'renta', 'vivienda', 'hogar', 'hipoteca', 'mantenimiento',
  ],
  cat_alimentacao: [
    'mercado', 'supermercado', 'feira', 'padaria', 'restaurante', 'lanche', 'almoco', 'jantar', 'cafe', 'ifood', 'pizza', 'hortifruti', 'acougue', 'comida', 'alimentacao',
    'groceries', 'grocery', 'supermarket', 'bakery', 'restaurant', 'snack', 'lunch', 'dinner', 'coffee', 'food', 'breakfast',
    'panaderia', 'almuerzo', 'cena', 'desayuno', 'alimentacion',
  ],
  cat_contas: [
    'luz', 'energia', 'agua', 'gas', 'internet', 'fibra', 'telefone', 'celular', 'claro', 'vivo', 'tim', 'conta', 'boleto',
    'electricity', 'electric', 'power', 'water', 'fiber', 'phone', 'mobile', 'bill', 'utility', 'utilities', 'wifi',
    'electricidad', 'telefono', 'movil', 'factura', 'servicio', 'servicios',
  ],
  cat_assinaturas: [
    'netflix', 'spotify', 'amazon', 'prime', 'disney', 'youtube', 'icloud', 'chatgpt', 'streaming', 'assinatura', 'nuvem', 'hbo', 'globoplay',
    'subscription', 'cloud', 'membership', 'suscripcion', 'nube',
  ],
  cat_saude: [
    'farmacia', 'remedio', 'academia', 'plano', 'medico', 'dentista', 'consulta', 'exame', 'hospital', 'saude', 'terapia',
    'pharmacy', 'medicine', 'gym', 'health', 'doctor', 'dentist', 'appointment', 'exam', 'therapy', 'insurance',
    'medicina', 'gimnasio', 'salud', 'seguro', 'cita',
  ],
  cat_transporte: [
    'uber', '99', 'taxi', 'gasolina', 'combustivel', 'etanol', 'diesel', 'estacionamento', 'pedagio', 'onibus', 'metro', 'carro', 'moto', 'oficina', 'transporte',
    'fuel', 'parking', 'toll', 'bus', 'subway', 'train', 'car', 'motorcycle', 'mechanic', 'transport', 'flight',
    'combustible', 'estacionamiento', 'peaje', 'autobus', 'coche', 'auto', 'taller',
  ],
  cat_lazer: [
    'cinema', 'bar', 'viagem', 'hotel', 'show', 'festa', 'presente', 'jogo', 'lazer', 'passeio', 'ingresso', 'balada',
    'movie', 'movies', 'travel', 'trip', 'concert', 'party', 'gift', 'game', 'leisure', 'ticket', 'tickets', 'entertainment',
    'cine', 'viaje', 'fiesta', 'regalo', 'juego', 'ocio', 'entrada', 'boletos',
  ],
  cat_educacao: [
    'curso', 'faculdade', 'escola', 'livro', 'ingles', 'mentoria', 'aula', 'educacao', 'mensalidade',
    'course', 'college', 'university', 'school', 'book', 'books', 'english', 'mentoring', 'class', 'education', 'tuition',
    'universidad', 'escuela', 'libro', 'libros', 'clase', 'educacion', 'matricula',
  ],
}

const FALLBACK_NAME_BY_LANG: Record<LanguageCode, string> = {
  pt: 'Novo gasto',
  en: 'New expense',
  es: 'Nuevo gasto',
}

const EMPTY_AUDIO_ERR_BY_LANG: Record<LanguageCode, string> = {
  pt: 'Não foi possível entender o áudio. Tente falar novamente.',
  en: 'Could not understand the audio. Please try speaking again.',
  es: 'No se pudo entender el audio. Intenta hablar de nuevo.',
}

function normalizeForMatch(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function shiftIsoDays(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number)
  const dt = new Date(y, m - 1, d + deltaDays)
  const ny = dt.getFullYear()
  const nm = String(dt.getMonth() + 1).padStart(2, '0')
  const nd = String(dt.getDate()).padStart(2, '0')
  return `${ny}-${nm}-${nd}`
}

function parseLocalizedNumber(raw: string): number {
  const cleaned = raw.trim()
  if (!cleaned) return 0

  // Both dot and comma present: decide which is decimal by last occurrence
  if (cleaned.includes(',') && cleaned.includes('.')) {
    const lastComma = cleaned.lastIndexOf(',')
    const lastDot = cleaned.lastIndexOf('.')
    const normalized =
      lastComma > lastDot
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '')
    const num = Number.parseFloat(normalized)
    return Number.isFinite(num) ? num : 0
  }

  // Only comma: e.g. 123,45 (decimal) or 1,200 (EN thousands)
  if (cleaned.includes(',')) {
    const isThousandsOnly = /^\d{1,3}(,\d{3})+$/.test(cleaned)
    const normalized = isThousandsOnly ? cleaned.replace(/,/g, '') : cleaned.replace(',', '.')
    const num = Number.parseFloat(normalized)
    return Number.isFinite(num) ? num : 0
  }

  // Thousands with dot: 1.200 or 10.000
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    const num = Number.parseFloat(cleaned.replace(/\./g, ''))
    return Number.isFinite(num) ? num : 0
  }

  const num = Number.parseFloat(cleaned)
  return Number.isFinite(num) ? num : 0
}

function resolveCategoryId(normalizedText: string, categories: Category[]): string {
  if (categories.length === 0) return ''

  // 1. Direct match against user's own category names
  for (const cat of categories) {
    const catNorm = normalizeForMatch(cat.name)
    if (catNorm.length >= 3 && normalizedText.includes(catNorm)) {
      return cat.id
    }
  }

  // 2. Keyword dictionary match
  for (const [catId, words] of Object.entries(CATEGORY_KEYWORDS)) {
    const exists = categories.some((c) => c.id === catId)
    if (!exists) continue
    for (const word of words) {
      if (normalizedText.includes(word)) {
        return catId
      }
    }
  }

  // 3. Match against category description words
  for (const cat of categories) {
    if (!cat.description) continue
    const descWords = normalizeForMatch(cat.description)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4)
    for (const w of descWords) {
      if (normalizedText.includes(w)) {
        return cat.id
      }
    }
  }

  return categories[0].id
}

export function parseVoiceTranscriptToExpense(
  rawTranscript: unknown,
  referenceMonthRaw: unknown,
  categories: Category[],
  language: LanguageCode = 'pt',
  todayIso: string = getTodayISO()
): VoiceExpenseDraft {
  const sanitized = sanitizeText(rawTranscript, LIMITS.MAX_VOICE_TRANSCRIPT_LENGTH)
  if (!sanitized) {
    throw new ValidationError(EMPTY_AUDIO_ERR_BY_LANG[language] ?? EMPTY_AUDIO_ERR_BY_LANG.pt)
  }

  const referenceMonth = assertValidMonthKey(referenceMonthRaw)
  const { year: refYear, month: refMonth } = parseMonthKey(referenceMonth)

  let working = sanitized

  // 1. Extract optional notes (PT / EN / ES)
  let notes: string | undefined
  const notesMatch = working.match(
    /\b(?:observa[cç][aã]o|observaci[oó]n|obs|nota|note|notes)\s*:?\s+(.+)$/i
  )
  if (notesMatch && notesMatch[1]) {
    const cleanedNotes = notesMatch[1].trim().slice(0, LIMITS.MAX_EXPENSE_NOTES_LENGTH)
    if (cleanedNotes) {
      notes = cleanedNotes
    }
    working = working.slice(0, notesMatch.index).trim()
  }

  const normalizedFull = normalizeForMatch(working)

  // 2. Detect fixed vs variable (PT / EN / ES)
  const fixedRegex =
    /\b(?:fixo|fixa|mensal|todo\s+m[eê]s|todos\s+os\s+meses|recorrente|fixed|monthly|every\s+month|recurring|fijo|fija|mensual|cada\s+mes|todos\s+los\s+meses|recurrente)\b/i
  const type: ExpenseType = fixedRegex.test(working) ? 'fixed' : 'variable'
  working = working.replace(
    /\b(?:gasto\s+|expense\s+)?(?:fixo|fixa|vari[aá]vel|mensal|todo\s+m[eê]s|todos\s+os\s+meses|recorrente|fixed|variable|monthly|every\s+month|recurring|fijo|fija|mensual|cada\s+mes|todos\s+los\s+meses|recurrente)\b/gi,
    ' '
  )

  // 3. Detect due date (PT / EN / ES)
  let dueDate = clampDayToMonth(refYear, refMonth, Number(todayIso.split('-')[2]) || 1)

  if (/\b(?:hoje|today|hoy)\b/i.test(working)) {
    dueDate = todayIso
    working = working.replace(/\b(?:para\s+|vence\s+|dia\s+|due\s+|on\s+|for\s+|el\s+)?(?:hoje|today|hoy)\b/gi, ' ')
  } else if (/\b(?:amanh[aã]|tomorrow|ma[nñ]ana)\b/i.test(working)) {
    dueDate = shiftIsoDays(todayIso, 1)
    working = working.replace(/\b(?:para\s+|vence\s+|dia\s+|due\s+|on\s+|for\s+|el\s+)?(?:amanh[aã]|tomorrow|ma[nñ]ana)\b/gi, ' ')
  } else if (/\b(?:ontem|yesterday|ayer)\b/i.test(working)) {
    dueDate = shiftIsoDays(todayIso, -1)
    working = working.replace(/\b(?:para\s+|vence\s+|dia\s+|due\s+|on\s+|for\s+|el\s+)?(?:ontem|yesterday|ayer)\b/gi, ' ')
  } else {
    // Check DD/MM
    const slashMatch = working.match(
      /\b(?:dia\s+|d[ií]a\s+|vence\s+|vencimento\s+|vencimiento\s+|due\s+|on\s+)?(\d{1,2})\/(\d{1,2})\b/i
    )
    if (slashMatch) {
      const d = Number(slashMatch[1])
      const m = Number(slashMatch[2])
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        dueDate = clampDayToMonth(refYear, m, d)
        working = working.replace(slashMatch[0], ' ')
      }
    } else {
      // Check "15 de dezembro" / "15 de diciembre" / "15 of december"
      const dayOfMonthMatch = working.match(
        /\b(?:vence\s+|vencimento\s+|vencimiento\s+|due\s+|on\s+)?(?:dia\s+|d[ií]a\s+|day\s+|the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(?:de|of)\s+([a-zA-ZçÇ]+)\b/i
      )
      const matchedMonthNumA = dayOfMonthMatch
        ? MONTH_NAME_MAP[normalizeForMatch(dayOfMonthMatch[2])]
        : undefined
      // Check English "december 15" / "dec 5th"
      const monthDayMatch = working.match(
        /\b(?:due\s+|on\s+)?([a-zA-Z]+)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i
      )
      const matchedMonthNumB = monthDayMatch
        ? MONTH_NAME_MAP[normalizeForMatch(monthDayMatch[1])]
        : undefined

      if (dayOfMonthMatch && matchedMonthNumA) {
        const d = Number(dayOfMonthMatch[1])
        if (d >= 1 && d <= 31) {
          dueDate = clampDayToMonth(refYear, matchedMonthNumA, d)
          working = working.replace(dayOfMonthMatch[0], ' ')
        }
      } else if (monthDayMatch && matchedMonthNumB) {
        const d = Number(monthDayMatch[2])
        if (d >= 1 && d <= 31) {
          dueDate = clampDayToMonth(refYear, matchedMonthNumB, d)
          working = working.replace(monthDayMatch[0], ' ')
        }
      } else {
        // Check "dia 15" / "día 15" / "day 5" / "due 5" / "vence 15" / "on the 5th"
        const dayOnlyMatch = working.match(
          /\b(?:vencimento\s+dia|vencimiento\s+d[ií]a|vencimento|vencimiento|vence\s+el\s+d[ií]a|vence\s+el|vence\s+dia|vence|due\s+on\s+the|due\s+day|due\s+on|due|on\s+the|d[ií]a|dia|day)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i
        )
        if (dayOnlyMatch) {
          const d = Number(dayOnlyMatch[1])
          if (d >= 1 && d <= 31) {
            dueDate = clampDayToMonth(refYear, refMonth, d)
            working = working.replace(dayOnlyMatch[0], ' ')
          }
        }
      }
    }
  }

  // Validate final date strictly
  dueDate = assertValidISODate(dueDate)

  // 4. Detect amount (PT / EN / ES currencies + cents, or numeric token)
  let amount: number | null = null
  let cappedAmount = false

  // Pattern A: "150 reais e 50 centavos" / "150 dollars and 50 cents" / "150 euros con 50 centavos"
  const currencyWithCents = working.match(
    /(?:r\$\s*|\$\s*|€\s*)?(\d{1,3}(?:[.,]\d{3})*|\d+)\s*(?:reais|real|d[oó]lares|d[oó]lar|dollars|dollar|bucks|euros|euro|pesos|peso)\s+(?:e|and|y|con)\s+(\d{1,2})\s*(?:centavos|centavo|cents|cent|c[eé]ntimos|c[eé]ntimo)?/i
  )
  if (currencyWithCents) {
    const intVal = parseLocalizedNumber(currencyWithCents[1])
    const centsVal = Number.parseInt(currencyWithCents[2], 10)
    amount = intVal + (Number.isFinite(centsVal) ? centsVal / 100 : 0)
    working = working.replace(currencyWithCents[0], ' ')
  } else {
    // Pattern B: "R$ 150,50" / "$150.50" / "150 dollars" / "1.200 euros"
    const currencyAmount = working.match(
      /(?:(?:r\$|\$|€)\s*(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)|(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:reais|real|d[oó]lares|d[oó]lar|dollars|dollar|bucks|euros|euro|pesos|peso))/i
    )
    if (currencyAmount) {
      const rawNum = currencyAmount[1] ?? currencyAmount[2]
      amount = parseLocalizedNumber(rawNum)
      working = working.replace(currencyAmount[0], ' ')
    } else {
      // Pattern C: standalone number (preferring last number)
      const allNums = Array.from(
        working.matchAll(/\b(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})|\d+(?:[.,]\d{1,2})?)\b/g)
      )
      if (allNums.length > 0) {
        const picked = allNums[allNums.length - 1]
        const parsed = parseLocalizedNumber(picked[1])
        if (parsed > 0) {
          amount = parsed
          working = working.replace(picked[0], ' ')
        }
      }
    }
  }

  if (amount !== null) {
    amount = Math.round(amount * 100) / 100
    if (amount < LIMITS.MIN_EXPENSE_AMOUNT) {
      amount = null
    } else if (amount > LIMITS.MAX_EXPENSE_AMOUNT) {
      amount = LIMITS.MAX_EXPENSE_AMOUNT
      cappedAmount = true
    }
  }

  // 5. Resolve category from backend categories list
  const categoryId = resolveCategoryId(normalizedFull, categories)

  // 6. Clean & cap expense name strictly to LIMITS.MAX_EXPENSE_NAME_LENGTH
  let cleanName = working
    .replace(
      /\b(?:gastei|paguei|comprei|adicionar|adicione|novo\s+gasto|nova\s+conta|conta\s+de|conta\s+do|conta\s+da|despesa\s+de|gasto\s+de|gasto\s+com|no\s+valor\s+de|valor\s+de|spent|paid|bought|add|new\s+expense|bill\s+for|for|gast[eé]|pagu[eé]|compr[eé]|agregar|nuevo\s+gasto|cuenta\s+de|en\s+el|por|de|com|para|no|na|el|la|on|at)\b/gi,
      ' '
    )
    .replace(/[.,;:!?-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleanName) {
    const matchedCat = categories.find((c) => c.id === categoryId)
    cleanName = matchedCat?.name ?? FALLBACK_NAME_BY_LANG[language] ?? 'Novo gasto'
  }

  cleanName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
  cleanName = cleanName.slice(0, LIMITS.MAX_EXPENSE_NAME_LENGTH).trim()

  return {
    name: cleanName,
    amount,
    dueDate,
    type,
    categoryId,
    notes,
    cappedAmount,
  }
}
