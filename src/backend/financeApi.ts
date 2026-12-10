import type { AppSettings, Category, Expense, MonthKey } from '../types/finance'
import {
  clampDayToMonth,
  compareMonthKeys,
  formatCurrency,
  generateId,
  getMonthLabel,
  parseMonthKey,
} from '../utils/formatters'
import { CompactLocalDb, type LocalDbSnapshot, type StorageLike } from './localDb'
import {
  LIMITS,
  ValidationError,
  assertValidMonthKey,
  assertValidSafeId,
  validateCategoryPayload,
  validateExpensePayload,
  validateSettingsUpdate,
} from './validators'
import { parseVoiceTranscriptToExpense, type VoiceExpenseDraft } from './voiceParser'

const RATE_LIMIT_WINDOW_MS = 10_000
const RATE_LIMIT_MAX_MUTATIONS = 80

export interface StorageStats {
  bytes: number
  maxBytes: number
  formattedSize: string
}

export class FinanceBackendApi {
  private readonly db: CompactLocalDb
  private state: LocalDbSnapshot
  private mutationTimestamps: number[] = []

  constructor(storage?: StorageLike) {
    this.db = new CompactLocalDb(storage)
    this.state = this.db.load()
  }

  private checkRateLimit(): void {
    const now = Date.now()
    this.mutationTimestamps = this.mutationTimestamps.filter(
      (ts) => now - ts < RATE_LIMIT_WINDOW_MS
    )
    if (this.mutationTimestamps.length >= RATE_LIMIT_MAX_MUTATIONS) {
      throw new ValidationError('Muitas ações em sequência. Aguarde alguns segundos.')
    }
    this.mutationTimestamps.push(now)
  }

  private getValidCategoryIdSet(): Set<string> {
    return new Set(this.state.categories.map((c) => c.id))
  }

  private commit(next: LocalDbSnapshot): LocalDbSnapshot {
    this.db.save(next)
    this.state = next
    return next
  }

  getSnapshot(): LocalDbSnapshot {
    return {
      settings: { ...this.state.settings },
      categories: [...this.state.categories],
      monthsData: { ...this.state.monthsData },
    }
  }

  getStorageStats(): StorageStats {
    const bytes = this.db.getUsageBytes()
    const formattedSize =
      bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
    return {
      bytes,
      maxBytes: LIMITS.MAX_STORAGE_BYTES,
      formattedSize,
    }
  }

  createExpense(
    monthKeyRaw: unknown,
    rawInput: unknown
  ): { expense: Expense; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const validated = validateExpensePayload(rawInput, this.getValidCategoryIdSet())

    const existing = this.state.monthsData[monthKey] ?? []
    if (existing.length >= LIMITS.MAX_EXPENSES_PER_MONTH) {
      throw new ValidationError(
        `Limite de ${LIMITS.MAX_EXPENSES_PER_MONTH} gastos por mês atingido.`
      )
    }

    const expense: Expense = {
      id: generateId('exp'),
      monthKey,
      name: validated.name,
      amount: validated.amount,
      categoryId: validated.categoryId,
      dueDate: validated.dueDate,
      type: validated.type,
      paid: false,
      paidAt: null,
      notes: validated.notes,
      recurringGroupId: validated.type === 'fixed' ? generateId('rec') : undefined,
      createdAt: new Date().toISOString(),
    }

    const snapshot = this.commit({
      ...this.state,
      monthsData: {
        ...this.state.monthsData,
        [monthKey]: [...existing, expense],
      },
    })

    return { expense, snapshot }
  }

  updateExpense(
    monthKeyRaw: unknown,
    idRaw: unknown,
    rawInput: unknown
  ): { expense: Expense; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const id = assertValidSafeId(idRaw, 'Gasto')
    const validated = validateExpensePayload(rawInput, this.getValidCategoryIdSet())

    const existing = this.state.monthsData[monthKey] ?? []
    let updatedExpense: Expense | null = null

    const nextList = existing.map((item) => {
      if (item.id !== id) return item
      updatedExpense = {
        ...item,
        name: validated.name,
        amount: validated.amount,
        categoryId: validated.categoryId,
        dueDate: validated.dueDate,
        type: validated.type,
        notes: validated.notes,
        recurringGroupId:
          validated.type === 'fixed' ? item.recurringGroupId ?? generateId('rec') : undefined,
      }
      return updatedExpense
    })

    if (!updatedExpense) {
      throw new ValidationError('Gasto não encontrado.')
    }

    const snapshot = this.commit({
      ...this.state,
      monthsData: {
        ...this.state.monthsData,
        [monthKey]: nextList,
      },
    })

    return { expense: updatedExpense, snapshot }
  }

  toggleExpensePaid(
    monthKeyRaw: unknown,
    idRaw: unknown
  ): { previous: Expense; updated: Expense; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const id = assertValidSafeId(idRaw, 'Gasto')

    const existing = this.state.monthsData[monthKey] ?? []
    const target = existing.find((e) => e.id === id)
    if (!target) {
      throw new ValidationError('Gasto não encontrado.')
    }

    const nextPaid = !target.paid
    const updated: Expense = {
      ...target,
      paid: nextPaid,
      paidAt: nextPaid ? new Date().toISOString() : null,
    }

    const nextList = existing.map((item) => (item.id === id ? updated : item))
    const snapshot = this.commit({
      ...this.state,
      monthsData: {
        ...this.state.monthsData,
        [monthKey]: nextList,
      },
    })

    return { previous: target, updated, snapshot }
  }

  revertExpensePaid(
    monthKeyRaw: unknown,
    idRaw: unknown,
    paid: boolean,
    paidAt: string | null
  ): LocalDbSnapshot {
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const id = assertValidSafeId(idRaw, 'Gasto')
    const existing = this.state.monthsData[monthKey] ?? []
    const nextList = existing.map((item) =>
      item.id === id ? { ...item, paid, paidAt } : item
    )
    return this.commit({
      ...this.state,
      monthsData: {
        ...this.state.monthsData,
        [monthKey]: nextList,
      },
    })
  }

  deleteExpense(
    monthKeyRaw: unknown,
    idRaw: unknown
  ): { deleted: Expense; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const id = assertValidSafeId(idRaw, 'Gasto')

    const existing = this.state.monthsData[monthKey] ?? []
    const target = existing.find((e) => e.id === id)
    if (!target) {
      throw new ValidationError('Gasto não encontrado.')
    }

    const nextList = existing.filter((e) => e.id !== id)
    const nextMonths = { ...this.state.monthsData }
    if (nextList.length > 0) {
      nextMonths[monthKey] = nextList
    } else {
      delete nextMonths[monthKey]
    }

    const snapshot = this.commit({
      ...this.state,
      monthsData: nextMonths,
    })

    return { deleted: target, snapshot }
  }

  restoreExpense(monthKeyRaw: unknown, expense: Expense): LocalDbSnapshot {
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const existing = this.state.monthsData[monthKey] ?? []
    if (existing.some((e) => e.id === expense.id)) {
      return this.getSnapshot()
    }
    return this.commit({
      ...this.state,
      monthsData: {
        ...this.state.monthsData,
        [monthKey]: [...existing, expense],
      },
    })
  }

  duplicateExpense(
    monthKeyRaw: unknown,
    idRaw: unknown
  ): { copy: Expense; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const id = assertValidSafeId(idRaw, 'Gasto')

    const existing = this.state.monthsData[monthKey] ?? []
    const target = existing.find((e) => e.id === id)
    if (!target) {
      throw new ValidationError('Gasto não encontrado.')
    }

    const suffix = ' (cópia)'
    const maxBaseLen = LIMITS.MAX_EXPENSE_NAME_LENGTH - suffix.length
    const copyName = `${target.name.slice(0, maxBaseLen)}${suffix}`

    const copy: Expense = {
      ...target,
      id: generateId('exp'),
      name: copyName,
      paid: false,
      paidAt: null,
      recurringGroupId: target.type === 'fixed' ? generateId('rec') : undefined,
      createdAt: new Date().toISOString(),
    }

    const snapshot = this.commit({
      ...this.state,
      monthsData: {
        ...this.state.monthsData,
        [monthKey]: [...existing, copy],
      },
    })

    return { copy, snapshot }
  }

  materializeFixedForMonth(targetMonthRaw: unknown): LocalDbSnapshot | null {
    const targetMonth = assertValidMonthKey(targetMonthRaw)
    const allMonths = this.state.monthsData
    const existing = allMonths[targetMonth] ?? []
    const existingGroupIds = new Set(
      existing.map((e) => e.recurringGroupId).filter(Boolean) as string[]
    )

    const earlierKeys = Object.keys(allMonths)
      .filter((k) => compareMonthKeys(k, targetMonth) < 0)
      .sort(compareMonthKeys)

    if (earlierKeys.length === 0) return null

    const latestByGroup = new Map<string, Expense>()
    for (const mKey of earlierKeys) {
      const list = allMonths[mKey] ?? []
      for (const exp of list) {
        if (exp.type === 'fixed' && exp.recurringGroupId) {
          latestByGroup.set(exp.recurringGroupId, exp)
        }
      }
    }

    const { year, month } = parseMonthKey(targetMonth)
    const toAdd: Expense[] = []

    latestByGroup.forEach((sourceExp, groupId) => {
      if (existingGroupIds.has(groupId)) return
      const dayPart = Number(sourceExp.dueDate.split('-')[2]) || 10
      const nextDueDate = clampDayToMonth(year, month, dayPart)
      toAdd.push({
        id: generateId('exp'),
        monthKey: targetMonth,
        name: sourceExp.name,
        amount: sourceExp.amount,
        categoryId: sourceExp.categoryId,
        dueDate: nextDueDate,
        type: 'fixed',
        paid: false,
        paidAt: null,
        notes: sourceExp.notes,
        recurringGroupId: groupId,
        createdAt: new Date().toISOString(),
      })
    })

    if (toAdd.length === 0) return null

    return this.commit({
      ...this.state,
      monthsData: {
        ...allMonths,
        [targetMonth]: [...existing, ...toAdd],
      },
    })
  }

  createCategory(rawInput: unknown): { category: Category; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    if (this.state.categories.length >= LIMITS.MAX_CATEGORIES) {
      throw new ValidationError(`Limite de ${LIMITS.MAX_CATEGORIES} categorias atingido.`)
    }
    const validated = validateCategoryPayload(rawInput)
    const category: Category = {
      id: generateId('cat'),
      ...validated,
    }
    const snapshot = this.commit({
      ...this.state,
      categories: [...this.state.categories, category],
    })
    return { category, snapshot }
  }

  updateCategory(
    idRaw: unknown,
    rawInput: unknown
  ): { category: Category; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    const id = assertValidSafeId(idRaw, 'Categoria')
    const validated = validateCategoryPayload(rawInput)

    let updated: Category | null = null
    const nextCategories = this.state.categories.map((c) => {
      if (c.id !== id) return c
      updated = { ...c, ...validated }
      return updated
    })

    if (!updated) {
      throw new ValidationError('Categoria não encontrada.')
    }

    const snapshot = this.commit({
      ...this.state,
      categories: nextCategories,
    })
    return { category: updated, snapshot }
  }

  deleteCategory(idRaw: unknown): { deleted: Category; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    const id = assertValidSafeId(idRaw, 'Categoria')
    if (this.state.categories.length <= 1) {
      throw new ValidationError('Mantenha ao menos uma categoria.')
    }
    const target = this.state.categories.find((c) => c.id === id)
    if (!target) {
      throw new ValidationError('Categoria não encontrada.')
    }

    const fallbackId =
      this.state.categories.find((c) => c.id !== id)?.id ?? this.state.categories[0].id

    const updatedMonths: Record<MonthKey, Expense[]> = {}
    for (const [mKey, list] of Object.entries(this.state.monthsData)) {
      updatedMonths[mKey] = list.map((e) =>
        e.categoryId === id ? { ...e, categoryId: fallbackId } : e
      )
    }

    const snapshot = this.commit({
      ...this.state,
      categories: this.state.categories.filter((c) => c.id !== id),
      monthsData: updatedMonths,
    })

    return { deleted: target, snapshot }
  }

  updateSettings(rawInput: unknown): { settings: AppSettings; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    const validated = validateSettingsUpdate(rawInput)
    const nextSettings: AppSettings = {
      ...this.state.settings,
      ...validated,
    }
    const snapshot = this.commit({
      ...this.state,
      settings: nextSettings,
    })
    return { settings: nextSettings, snapshot }
  }

  clearAllExpenses(): LocalDbSnapshot {
    this.checkRateLimit()
    return this.commit({
      ...this.state,
      monthsData: {},
    })
  }

  parseVoiceExpense(rawTranscript: unknown, referenceMonthRaw: unknown): VoiceExpenseDraft {
    this.checkRateLimit()
    return parseVoiceTranscriptToExpense(
      rawTranscript,
      referenceMonthRaw,
      this.state.categories
    )
  }

  private escapeCsvCell(raw: string): string {
    // Neutralize CSV formula injection (=, +, -, @, tab, CR)
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
    const escaped = safe.replace(/"/g, '""')
    return `"${escaped}"`
  }

  exportStatementCsv(monthKeyRaw?: unknown): { filename: string; content: string } {
    const targetMonth =
      monthKeyRaw !== undefined ? assertValidMonthKey(monthKeyRaw) : null

    const categoryMap = new Map(this.state.categories.map((c) => [c.id, c.name]))
    const monthKeys = targetMonth
      ? [targetMonth]
      : Object.keys(this.state.monthsData)
          .filter((k) => (this.state.monthsData[k]?.length ?? 0) > 0)
          .sort(compareMonthKeys)

    const rows: string[][] = [
      ['Mês', 'Vencimento', 'Nome', 'Categoria', 'Tipo', 'Status', 'Valor', 'Observação'],
    ]

    for (const mKey of monthKeys) {
      const list = [...(this.state.monthsData[mKey] ?? [])].sort((a, b) =>
        a.dueDate.localeCompare(b.dueDate)
      )
      const monthLabel = getMonthLabel(mKey)
      for (const exp of list) {
        rows.push([
          monthLabel,
          exp.dueDate,
          exp.name,
          categoryMap.get(exp.categoryId) ?? 'Outros',
          exp.type === 'fixed' ? 'Fixo mensal' : 'Variável',
          exp.paid ? 'Pago' : 'Pendente',
          formatCurrency(exp.amount, this.state.settings.currency),
          exp.notes ?? '',
        ])
      }
    }

    const csvBody = rows
      .map((row) => row.map((cell) => this.escapeCsvCell(cell)).join(';'))
      .join('\r\n')

    return {
      filename: targetMonth ? `kora-extrato-${targetMonth}.csv` : 'kora-extrato-completo.csv',
      content: `\uFEFF${csvBody}`,
    }
  }

  exportMonthlyEvolutionCsv(): { filename: string; content: string } {
    const keys = Object.keys(this.state.monthsData)
      .filter((k) => (this.state.monthsData[k]?.length ?? 0) > 0)
      .sort(compareMonthKeys)

    const rows: string[][] = [
      [
        'Mês',
        'Previsto',
        'Pago',
        'Pendente',
        'Total de Itens',
        'Itens Pagos',
        'Progresso (%)',
        'Variação (%)',
      ],
    ]

    let prevPlanned = 0
    for (const mKey of keys) {
      const list = this.state.monthsData[mKey] ?? []
      let planned = 0
      let paid = 0
      let paidCount = 0

      for (const e of list) {
        planned += e.amount
        if (e.paid) {
          paid += e.amount
          paidCount += 1
        }
      }

      const pending = Math.max(0, planned - paid)
      const progress =
        planned <= 0
          ? 0
          : paid >= planned
            ? 100
            : Math.min(99, Math.round((paid / planned) * 100))
      const variation =
        prevPlanned > 0
          ? `${Math.round(((planned - prevPlanned) / prevPlanned) * 100)}%`
          : '—'
      prevPlanned = planned

      rows.push([
        getMonthLabel(mKey),
        formatCurrency(planned, this.state.settings.currency),
        formatCurrency(paid, this.state.settings.currency),
        formatCurrency(pending, this.state.settings.currency),
        String(list.length),
        String(paidCount),
        `${progress}%`,
        variation,
      ])
    }

    const csvBody = rows
      .map((row) => row.map((cell) => this.escapeCsvCell(cell)).join(';'))
      .join('\r\n')

    return {
      filename: 'kora-evolucao-mensal.csv',
      content: `\uFEFF${csvBody}`,
    }
  }

  exportBackupJson(): string {
    return JSON.stringify(
      {
        app: 'Kora - Controle financeiro',
        schemaVersion: 2,
        exportedAt: new Date().toISOString(),
        settings: this.state.settings,
        categories: this.state.categories,
        months: this.state.monthsData,
      },
      null,
      2
    )
  }
}

let singletonApi: FinanceBackendApi | null = null

export function getFinanceApi(): FinanceBackendApi {
  if (!singletonApi) {
    singletonApi = new FinanceBackendApi()
  }
  return singletonApi
}
