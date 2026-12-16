import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../data/mockData'
import type {
  AppSettings,
  Category,
  CategoryIconName,
  CurrencyCode,
  Expense,
  LanguageCode,
  MonthKey,
} from '../types/finance'
import { clampDayToMonth, parseMonthKey } from '../utils/formatters'
import {
  ALLOWED_CATEGORY_ICONS,
  ALLOWED_CURRENCIES,
  ALLOWED_LANGUAGES,
  LIMITS,
  ValidationError,
  assertValidMonthKey,
  isValidStoredCategory,
  isValidStoredExpense,
} from './validators'

/**
 * Compact Local Database (`kora:v2`)
 *
 * Designed specifically for phone/browser local storage with minimal byte footprint:
 * - Stores expenses as positional tuples (omitting redundant keys & trailing nulls)
 * - Amounts stored as integer cents (exact arithmetic, compact representation)
 * - Timestamps stored as base-36 epoch seconds
 * - Automatically prunes empty months and cleans legacy `kora:v1:*` keys
 * - Prototype-pollution-safe JSON deserialization
 */

const DB_KEY = 'kora:v2'
const LEGACY_PREFIX = 'kora:v1'

export interface StorageLike {
  readonly length: number
  key(index: number): string | null
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

// [id, name, amountCents, categoryId, day, isFixed(0|1), isPaid(0|1), paidAtB36?, notes?, recGroupId?, createdAtB36?, recEndMonth?]
type CompactExpenseTuple = [
  string,
  string,
  number,
  string,
  number,
  0 | 1,
  0 | 1,
  string?,
  string?,
  string?,
  string?,
  string?,
]

// [id, name, color, icon, description?]
type CompactCategoryTuple = [string, string, string, CategoryIconName, string?]

// [theme(0=light|1=dark), currency, language?]
type CompactSettingsTuple = [0 | 1, CurrencyCode, LanguageCode?]

interface CompactDatabaseBlob {
  v: 2
  s: CompactSettingsTuple
  c: CompactCategoryTuple[]
  m: Record<MonthKey, CompactExpenseTuple[]>
  k?: Record<MonthKey, string[]> // skipped recurringGroupIds per month
}

export interface LocalDbSnapshot {
  settings: AppSettings
  categories: Category[]
  monthsData: Record<MonthKey, Expense[]>
  skippedRecurring: Record<MonthKey, string[]>
}

function safeJsonParse<T>(raw: string): T | null {
  try {
    return JSON.parse(raw, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return undefined
      }
      return value
    }) as T
  } catch {
    return null
  }
}

function isoToBase36Seconds(iso?: string | null): string {
  if (!iso) return ''
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms) || ms <= 0) return ''
  return Math.floor(ms / 1000).toString(36)
}

function base36SecondsToIso(b36?: string): string | null {
  if (!b36) return null
  const secs = Number.parseInt(b36, 36)
  if (!Number.isFinite(secs) || secs <= 0) return null
  return new Date(secs * 1000).toISOString()
}

function packExpense(exp: Expense): CompactExpenseTuple {
  const day = Number(exp.dueDate.split('-')[2]) || 1
  const tuple: CompactExpenseTuple = [
    exp.id,
    exp.name,
    Math.round(exp.amount * 100),
    exp.categoryId,
    day,
    exp.type === 'fixed' ? 1 : 0,
    exp.paid ? 1 : 0,
    isoToBase36Seconds(exp.paidAt),
    exp.notes ?? '',
    exp.recurringGroupId ?? '',
    isoToBase36Seconds(exp.createdAt),
    exp.type === 'fixed' ? (exp.recurringEndMonth ?? '') : '',
  ]

  // Trim trailing empty strings to minimize bytes stored on device
  while (tuple.length > 7 && tuple[tuple.length - 1] === '') {
    tuple.pop()
  }
  return tuple
}

function unpackExpense(monthKey: MonthKey, raw: unknown): Expense | null {
  if (!Array.isArray(raw) || raw.length < 7) return null
  const [
    id,
    name,
    cents,
    categoryId,
    day,
    isFixed,
    isPaid,
    paidAtB36,
    notes,
    recGroupId,
    createdAtB36,
    recEndMonth,
  ] = raw as CompactExpenseTuple

  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    typeof cents !== 'number' ||
    typeof categoryId !== 'string' ||
    typeof day !== 'number'
  ) {
    return null
  }

  const { year, month } = parseMonthKey(monthKey)
  const dueDate = clampDayToMonth(year, month, day)
  const safeName = name.slice(0, LIMITS.MAX_EXPENSE_NAME_LENGTH).trim()
  const expense: Expense = {
    id,
    monthKey,
    name: safeName,
    amount: Math.round(cents) / 100,
    categoryId,
    dueDate,
    type: isFixed === 1 ? 'fixed' : 'variable',
    paid: isPaid === 1,
    paidAt: isPaid === 1 ? base36SecondsToIso(paidAtB36) : null,
    notes: typeof notes === 'string' && notes.length > 0 ? notes : undefined,
    recurringGroupId:
      typeof recGroupId === 'string' && recGroupId.length > 0 ? recGroupId : undefined,
    recurringEndMonth:
      isFixed === 1 && typeof recEndMonth === 'string' && recEndMonth.length > 0
        ? recEndMonth
        : undefined,
    createdAt: base36SecondsToIso(createdAtB36) ?? new Date().toISOString(),
  }

  return isValidStoredExpense(expense) ? expense : null
}

function packCategory(cat: Category): CompactCategoryTuple {
  return cat.description
    ? [cat.id, cat.name, cat.color, cat.icon, cat.description]
    : [cat.id, cat.name, cat.color, cat.icon]
}

function unpackCategory(raw: unknown): Category | null {
  if (!Array.isArray(raw) || raw.length < 4) return null
  const [id, name, color, rawIcon, description] = raw as CompactCategoryTuple
  const icon =
    (rawIcon as string) === 'sparkles'
      ? 'ticket'
      : ALLOWED_CATEGORY_ICONS.has(rawIcon)
        ? rawIcon
        : 'tag'

  const cat: Category = {
    id,
    name,
    color,
    icon,
    description: typeof description === 'string' && description.length > 0 ? description : undefined,
  }
  return isValidStoredCategory(cat) ? cat : null
}

function getDefaultStorage(): StorageLike {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage
  }
  throw new Error('Armazenamento local indisponível.')
}

export class CompactLocalDb {
  private readonly storage: StorageLike

  constructor(storage?: StorageLike) {
    this.storage = storage ?? getDefaultStorage()
  }

  load(): LocalDbSnapshot {
    const raw = this.storage.getItem(DB_KEY)
    if (!raw) {
      const migrated = this.migrateFromLegacyV1()
      this.save(migrated)
      return migrated
    }

    const parsed = safeJsonParse<CompactDatabaseBlob>(raw)
    if (!parsed || parsed.v !== 2) {
      const fresh: LocalDbSnapshot = {
        settings: { ...DEFAULT_SETTINGS },
        categories: [...DEFAULT_CATEGORIES],
        monthsData: {},
        skippedRecurring: {},
      }
      this.save(fresh)
      return fresh
    }

    const theme = parsed.s?.[0] === 0 ? 'light' : 'dark'
    const currency = ALLOWED_CURRENCIES.has(parsed.s?.[1]) ? parsed.s[1] : 'BRL'
    const rawLang = parsed.s?.[2]
    const language: LanguageCode =
      rawLang && ALLOWED_LANGUAGES.has(rawLang) ? rawLang : 'pt'
    const settings: AppSettings = { theme, currency, language }

    const unpackedCategories = Array.isArray(parsed.c)
      ? parsed.c.map(unpackCategory).filter((c): c is Category => c !== null)
      : []
    const categories =
      unpackedCategories.length > 0 ? unpackedCategories : [...DEFAULT_CATEGORIES]

    const monthsData: Record<MonthKey, Expense[]> = {}
    if (parsed.m && typeof parsed.m === 'object') {
      for (const [mKey, tuples] of Object.entries(parsed.m)) {
        try {
          assertValidMonthKey(mKey)
        } catch {
          continue
        }
        if (!Array.isArray(tuples)) continue
        const items = tuples
          .map((t) => unpackExpense(mKey, t))
          .filter((e): e is Expense => e !== null)
        if (items.length > 0) {
          monthsData[mKey] = items
        }
      }
    }

    const skippedRecurring: Record<MonthKey, string[]> = {}
    if (parsed.k && typeof parsed.k === 'object') {
      for (const [mKey, groupIds] of Object.entries(parsed.k)) {
        try {
          assertValidMonthKey(mKey)
        } catch {
          continue
        }
        if (!Array.isArray(groupIds)) continue
        const validIds = groupIds.filter(
          (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64
        )
        if (validIds.length > 0) {
          skippedRecurring[mKey] = validIds
        }
      }
    }

    return { settings, categories, monthsData, skippedRecurring }
  }

  save(snapshot: LocalDbSnapshot): void {
    const compactMonths: Record<MonthKey, CompactExpenseTuple[]> = {}
    for (const [mKey, list] of Object.entries(snapshot.monthsData)) {
      if (list.length > 0) {
        compactMonths[mKey] = list.map(packExpense)
      }
    }

    const compactSkipped: Record<MonthKey, string[]> = {}
    for (const [mKey, ids] of Object.entries(snapshot.skippedRecurring ?? {})) {
      if (ids.length > 0) {
        compactSkipped[mKey] = Array.from(new Set(ids))
      }
    }

    const blob: CompactDatabaseBlob = {
      v: 2,
      s: [
        snapshot.settings.theme === 'dark' ? 1 : 0,
        snapshot.settings.currency,
        snapshot.settings.language ?? 'pt',
      ],
      c: snapshot.categories.map(packCategory),
      m: compactMonths,
      ...(Object.keys(compactSkipped).length > 0 ? { k: compactSkipped } : {}),
    }

    const serialized = JSON.stringify(blob)
    const byteSize = new TextEncoder().encode(serialized).byteLength
    if (byteSize > LIMITS.MAX_STORAGE_BYTES) {
      throw new ValidationError(
        'Limite de armazenamento local atingido. Exporte um backup e limpe meses antigos.'
      )
    }

    this.storage.setItem(DB_KEY, serialized)
  }

  getUsageBytes(): number {
    const raw = this.storage.getItem(DB_KEY) ?? ''
    return new TextEncoder().encode(raw).byteLength
  }

  private migrateFromLegacyV1(): LocalDbSnapshot {
    let settings: AppSettings = { ...DEFAULT_SETTINGS }
    let categories: Category[] = [...DEFAULT_CATEGORIES]
    const monthsData: Record<MonthKey, Expense[]> = {}

    const legacyKeys: string[] = []
    for (let i = 0; i < this.storage.length; i++) {
      const k = this.storage.key(i)
      if (k && k.startsWith(LEGACY_PREFIX)) {
        legacyKeys.push(k)
      }
    }

    if (legacyKeys.length > 0) {
      const rawSettings = this.storage.getItem(`${LEGACY_PREFIX}:settings`)
      if (rawSettings) {
        const parsed = safeJsonParse<Partial<AppSettings>>(rawSettings)
        if (parsed) {
          settings = {
            theme: parsed.theme === 'light' ? 'light' : 'dark',
            currency:
              parsed.currency && ALLOWED_CURRENCIES.has(parsed.currency)
                ? parsed.currency
                : 'BRL',
            language:
              parsed.language && ALLOWED_LANGUAGES.has(parsed.language)
                ? parsed.language
                : 'pt',
          }
        }
      }

      const rawCats = this.storage.getItem(`${LEGACY_PREFIX}:categories`)
      if (rawCats) {
        const parsed = safeJsonParse<unknown[]>(rawCats)
        if (Array.isArray(parsed)) {
          const valid: Category[] = []
          for (const c of parsed) {
            if (!c || typeof c !== 'object') continue
            const obj = c as Record<string, unknown>
            const normalized: unknown =
              obj.icon === 'sparkles' ? { ...obj, icon: 'ticket' } : obj
            if (isValidStoredCategory(normalized)) {
              valid.push(normalized)
            }
          }
          if (valid.length > 0) {
            categories = valid
          }
        }
      }

      const monthPrefix = `${LEGACY_PREFIX}:month:`
      for (const k of legacyKeys) {
        if (!k.startsWith(monthPrefix)) continue
        const mKey = k.slice(monthPrefix.length)
        try {
          assertValidMonthKey(mKey)
        } catch {
          continue
        }
        const rawList = this.storage.getItem(k)
        if (!rawList) continue
        const parsed = safeJsonParse<unknown[]>(rawList)
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(isValidStoredExpense)
          if (valid.length > 0) {
            monthsData[mKey] = valid
          }
        }
      }

      // Free space immediately by deleting bulky legacy keys
      legacyKeys.forEach((k) => this.storage.removeItem(k))
    }

    return { settings, categories, monthsData, skippedRecurring: {} }
  }
}
