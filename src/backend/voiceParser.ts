import type { Category, ExpenseType, MonthKey } from '../types/finance'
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
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  cat_moradia: ['aluguel', 'condominio', 'iptu', 'moradia', 'casa', 'apartamento', 'reforma', 'manutencao'],
  cat_alimentacao: ['mercado', 'supermercado', 'feira', 'padaria', 'restaurante', 'lanche', 'almoco', 'jantar', 'cafe', 'ifood', 'pizza', 'hortifruti', 'acougue', 'comida', 'alimentacao'],
  cat_contas: ['luz', 'energia', 'agua', 'gas', 'internet', 'fibra', 'telefone', 'celular', 'claro', 'vivo', 'tim', 'conta', 'boleto'],
  cat_assinaturas: ['netflix', 'spotify', 'amazon', 'prime', 'disney', 'youtube', 'icloud', 'chatgpt', 'streaming', 'assinatura', 'nuvem', 'hbo', 'globoplay'],
  cat_saude: ['farmacia', 'remedio', 'academia', 'plano', 'medico', 'dentista', 'consulta', 'exame', 'hospital', 'saude', 'terapia'],
  cat_transporte: ['uber', '99', 'taxi', 'gasolina', 'combustivel', 'etanol', 'diesel', 'estacionamento', 'pedagio', 'onibus', 'metro', 'carro', 'moto', 'oficina', 'transporte'],
  cat_lazer: ['cinema', 'bar', 'viagem', 'hotel', 'show', 'festa', 'presente', 'jogo', 'lazer', 'passeio', 'ingresso', 'balada'],
  cat_educacao: ['curso', 'faculdade', 'escola', 'livro', 'ingles', 'mentoria', 'aula', 'educacao', 'mensalidade'],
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

function parsePtNumber(raw: string): number {
  const cleaned = raw.trim()
  if (!cleaned) return 0

  // Brazilian format: 1.234,56 or 123,45
  if (cleaned.includes(',')) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.')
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
  todayIso: string = getTodayISO()
): VoiceExpenseDraft {
  const sanitized = sanitizeText(rawTranscript, LIMITS.MAX_VOICE_TRANSCRIPT_LENGTH)
  if (!sanitized) {
    throw new ValidationError('Não foi possível entender o áudio. Tente falar novamente.')
  }

  const referenceMonth = assertValidMonthKey(referenceMonthRaw)
  const { year: refYear, month: refMonth } = parseMonthKey(referenceMonth)

  let working = sanitized

  // 1. Extract optional notes ("observação ...", "nota ...", "obs ...")
  let notes: string | undefined
  const notesMatch = working.match(/\b(?:observa[cç][aã]o|obs|nota)\s*:?\s+(.+)$/i)
  if (notesMatch && notesMatch[1]) {
    const cleanedNotes = notesMatch[1].trim().slice(0, LIMITS.MAX_EXPENSE_NOTES_LENGTH)
    if (cleanedNotes) {
      notes = cleanedNotes
    }
    working = working.slice(0, notesMatch.index).trim()
  }

  const normalizedFull = normalizeForMatch(working)

  // 2. Detect fixed vs variable
  const fixedRegex = /\b(?:fixo|fixa|mensal|todo\s+m[eê]s|todos\s+os\s+meses|recorrente)\b/i
  const type: ExpenseType = fixedRegex.test(working) ? 'fixed' : 'variable'
  working = working.replace(/\b(?:gasto\s+)?(?:fixo|fixa|vari[aá]vel|mensal|todo\s+m[eê]s|todos\s+os\s+meses|recorrente)\b/gi, ' ')

  // 3. Detect due date
  let dueDate = clampDayToMonth(refYear, refMonth, Number(todayIso.split('-')[2]) || 1)

  if (/\bhoje\b/i.test(working)) {
    dueDate = todayIso
    working = working.replace(/\b(?:para\s+|vence\s+|dia\s+)?hoje\b/gi, ' ')
  } else if (/\bamanh[aã]\b/i.test(working)) {
    dueDate = shiftIsoDays(todayIso, 1)
    working = working.replace(/\b(?:para\s+|vence\s+|dia\s+)?amanh[aã]\b/gi, ' ')
  } else if (/\bontem\b/i.test(working)) {
    dueDate = shiftIsoDays(todayIso, -1)
    working = working.replace(/\b(?:para\s+|vence\s+|dia\s+)?ontem\b/gi, ' ')
  } else {
    // Check DD/MM
    const slashMatch = working.match(/\b(?:dia\s+|vence\s+|vencimento\s+)?(\d{1,2})\/(\d{1,2})\b/i)
    if (slashMatch) {
      const d = Number(slashMatch[1])
      const m = Number(slashMatch[2])
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        dueDate = clampDayToMonth(refYear, m, d)
        working = working.replace(slashMatch[0], ' ')
      }
    } else {
      // Check "15 de dezembro" / "dia 15 de dez"
      const monthNameMatch = working.match(
        /\b(?:vence\s+|vencimento\s+)?(?:dia\s+)?(\d{1,2})\s+de\s+([a-zA-ZçÇ]+)\b/i
      )
      const matchedMonthNum = monthNameMatch
        ? MONTH_NAME_MAP[normalizeForMatch(monthNameMatch[2])]
        : undefined
      if (monthNameMatch && matchedMonthNum) {
        const d = Number(monthNameMatch[1])
        if (d >= 1 && d <= 31) {
          dueDate = clampDayToMonth(refYear, matchedMonthNum, d)
          working = working.replace(monthNameMatch[0], ' ')
        }
      } else {
        // Check "dia 15" / "vencimento 15" / "vence 15"
        const dayOnlyMatch = working.match(
          /\b(?:vencimento\s+dia|vencimento|vence\s+dia|vence|dia)\s+(\d{1,2})\b/i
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

  // 4. Detect amount (reais + centavos, currency prefix/suffix, or numeric token)
  let amount: number | null = null
  let cappedAmount = false

  // Pattern A: "150 reais e 50 centavos"
  const reaisCentavos = working.match(
    /(?:r\$\s*|\$\s*|€\s*)?(\d{1,3}(?:\.\d{3})*|\d+)\s*(?:reais|real|d[oó]lares|d[oó]lar|euros|euro)\s+e\s+(\d{1,2})\s*(?:centavos|centavo|cents)?/i
  )
  if (reaisCentavos) {
    const intVal = parsePtNumber(reaisCentavos[1])
    const centsVal = Number.parseInt(reaisCentavos[2], 10)
    amount = intVal + (Number.isFinite(centsVal) ? centsVal / 100 : 0)
    working = working.replace(reaisCentavos[0], ' ')
  } else {
    // Pattern B: "R$ 150,50" or "150,50 reais" or "1.200 reais"
    const currencyAmount = working.match(
      /(?:(?:r\$|\$|€)\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)|(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:reais|real|d[oó]lares|d[oó]lar|euros|euro))/i
    )
    if (currencyAmount) {
      const rawNum = currencyAmount[1] ?? currencyAmount[2]
      amount = parsePtNumber(rawNum)
      working = working.replace(currencyAmount[0], ' ')
    } else {
      // Pattern C: standalone number (preferring decimal or last number)
      const allNums = Array.from(
        working.matchAll(/\b(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{1,2})?)\b/g)
      )
      if (allNums.length > 0) {
        const picked = allNums[allNums.length - 1]
        const parsed = parsePtNumber(picked[1])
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

  // 6. Clean & cap expense name strictly to LIMITS.MAX_EXPENSE_NAME_LENGTH (20 chars)
  let cleanName = working
    .replace(
      /\b(?:gastei|paguei|comprei|adicionar|adicione|novo\s+gasto|nova\s+conta|conta\s+de|conta\s+do|conta\s+da|despesa\s+de|gasto\s+de|gasto\s+com|no\s+valor\s+de|valor\s+de|de|com|para|no|na)\b/gi,
      ' '
    )
    .replace(/[.,;:!?-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleanName) {
    // Fallback to matched category name if user only spoke amount/category
    const matchedCat = categories.find((c) => c.id === categoryId)
    cleanName = matchedCat?.name ?? 'Novo gasto'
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
