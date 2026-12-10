import type { AppSettings, Category, Expense, MonthKey } from '../types/finance'

/**
 * Isolated Persistence Layer (LocalStorage)
 *
 * Organized by month (`kora:v1:month:YYYY-MM`) so that migrating to a REST API,
 * Supabase, or IndexedDB in the future only requires replacing this module
 * while keeping the exact same contract.
 */

const PREFIX = 'kora:v1'
const MONTH_PREFIX = `${PREFIX}:month:`
const CATEGORIES_KEY = `${PREFIX}:categories`
const SETTINGS_KEY = `${PREFIX}:settings`
const SEEDED_KEY = `${PREFIX}:seeded`

export interface StorageService {
  isInitialized(): boolean
  markInitialized(): void
  getMonthExpenses(monthKey: MonthKey): Expense[]
  saveMonthExpenses(monthKey: MonthKey, expenses: Expense[]): void
  getAllMonthsData(): Record<MonthKey, Expense[]>
  listStoredMonths(): MonthKey[]
  getCategories(): Category[] | null
  saveCategories(categories: Category[]): void
  getSettings(): AppSettings | null
  saveSettings(settings: AppSettings): void
  clearAllExpenseData(): void
  resetAll(): void
  exportSnapshot(): string
}

function safeReadJSON<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function safeWriteJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    console.error('[Kora Storage] Failed to persist key:', key, err)
  }
}

export const storageService: StorageService = {
  isInitialized(): boolean {
    return window.localStorage.getItem(SEEDED_KEY) === 'true'
  },

  markInitialized(): void {
    window.localStorage.setItem(SEEDED_KEY, 'true')
  },

  getMonthExpenses(monthKey: MonthKey): Expense[] {
    return safeReadJSON<Expense[]>(`${MONTH_PREFIX}${monthKey}`) ?? []
  },

  saveMonthExpenses(monthKey: MonthKey, expenses: Expense[]): void {
    safeWriteJSON(`${MONTH_PREFIX}${monthKey}`, expenses)
  },

  listStoredMonths(): MonthKey[] {
    const months: MonthKey[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key && key.startsWith(MONTH_PREFIX)) {
        months.push(key.slice(MONTH_PREFIX.length))
      }
    }
    return months.sort()
  },

  getAllMonthsData(): Record<MonthKey, Expense[]> {
    const result: Record<MonthKey, Expense[]> = {}
    for (const monthKey of this.listStoredMonths()) {
      result[monthKey] = this.getMonthExpenses(monthKey)
    }
    return result
  },

  getCategories(): Category[] | null {
    return safeReadJSON<Category[]>(CATEGORIES_KEY)
  },

  saveCategories(categories: Category[]): void {
    safeWriteJSON(CATEGORIES_KEY, categories)
  },

  getSettings(): AppSettings | null {
    return safeReadJSON<AppSettings>(SETTINGS_KEY)
  },

  saveSettings(settings: AppSettings): void {
    safeWriteJSON(SETTINGS_KEY, settings)
  },

  clearAllExpenseData(): void {
    const keysToDelete: string[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key && key.startsWith(MONTH_PREFIX)) {
        keysToDelete.push(key)
      }
    }
    keysToDelete.forEach((k) => window.localStorage.removeItem(k))
    window.localStorage.setItem(SEEDED_KEY, 'true')
  },

  resetAll(): void {
    const keysToDelete: string[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key && key.startsWith(PREFIX)) {
        keysToDelete.push(key)
      }
    }
    keysToDelete.forEach((k) => window.localStorage.removeItem(k))
  },

  exportSnapshot(): string {
    const payload = {
      app: 'Kora - Controle financeiro',
      exportedAt: new Date().toISOString(),
      settings: this.getSettings(),
      categories: this.getCategories(),
      months: this.getAllMonthsData(),
    }
    return JSON.stringify(payload, null, 2)
  },
}
