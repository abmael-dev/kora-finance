import { getTranslations } from '../i18n/translations'
import type { AppSettings, Category, Expense, MonthKey } from '../types/finance'
import {
  clampDayToMonth,
  compareMonthKeys,
  formatDueDate,
  generateId,
  getCurrentMonthKey,
  getMonthLabel,
  getTodayISO,
  isExpenseOverdue,
  parseMonthKey,
  shiftISODate,
  shiftMonthKey,
} from '../utils/formatters'
import { CompactLocalDb, type LocalDbSnapshot, type StorageLike } from './localDb'
import { buildClosedMonthPdf } from './pdfGenerator'
import { buildMonthlyEvolutionXlsx, type MonthlyEvolutionRow } from './xlsxGenerator'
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
// Enforces closed-month rule for PDF export
const TEMP_UNLOCK_PDF_PREVIEW = false

export interface StorageStats {
  bytes: number
  maxBytes: number
  formattedSize: string
}

export type EvolutionRange = '7d' | '3m' | '6m'

const ALLOWED_EVOLUTION_RANGES: ReadonlySet<string> = new Set(['7d', '3m', '6m'])

export interface PdfExportStatus {
  unlocked: boolean
  monthEnded: boolean
  hasExpenses: boolean
  reason?: string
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
      skippedRecurring: { ...this.state.skippedRecurring },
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
    assertValidMonthKey(monthKeyRaw)
    const validated = validateExpensePayload(rawInput, this.getValidCategoryIdSet())
    // Always store expense in the month matching its actual dueDate (prevents date drift on reload)
    const targetMonthKey = assertValidMonthKey(validated.dueDate.slice(0, 7))

    const existing = this.state.monthsData[targetMonthKey] ?? []
    if (existing.length >= LIMITS.MAX_EXPENSES_PER_MONTH) {
      throw new ValidationError(
        `Limite de ${LIMITS.MAX_EXPENSES_PER_MONTH} gastos por mês atingido.`
      )
    }

    const expense: Expense = {
      id: generateId('exp'),
      monthKey: targetMonthKey,
      name: validated.name,
      amount: validated.amount,
      categoryId: validated.categoryId,
      dueDate: validated.dueDate,
      type: validated.type,
      paid: false,
      paidAt: null,
      notes: validated.notes,
      recurringGroupId: validated.type === 'fixed' ? generateId('rec') : undefined,
      recurringEndMonth: validated.type === 'fixed' ? validated.recurringEndMonth : undefined,
      createdAt: new Date().toISOString(),
    }

    const snapshot = this.commit({
      ...this.state,
      monthsData: {
        ...this.state.monthsData,
        [targetMonthKey]: [...existing, expense],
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
    const sourceMonthKey = assertValidMonthKey(monthKeyRaw)
    const id = assertValidSafeId(idRaw, 'Gasto')
    const validated = validateExpensePayload(rawInput, this.getValidCategoryIdSet())
    const targetMonthKey = assertValidMonthKey(validated.dueDate.slice(0, 7))

    const existingSource = this.state.monthsData[sourceMonthKey] ?? []
    const original = existingSource.find((item) => item.id === id)
    if (!original) {
      throw new ValidationError('Gasto não encontrado.')
    }

    const updatedExpense: Expense = {
      ...original,
      monthKey: targetMonthKey,
      name: validated.name,
      amount: validated.amount,
      categoryId: validated.categoryId,
      dueDate: validated.dueDate,
      type: validated.type,
      notes: validated.notes,
      recurringGroupId:
        validated.type === 'fixed'
          ? original.recurringGroupId ?? generateId('rec')
          : undefined,
      recurringEndMonth: validated.type === 'fixed' ? validated.recurringEndMonth : undefined,
    }

    const nextMonths = { ...this.state.monthsData }
    if (sourceMonthKey === targetMonthKey) {
      nextMonths[sourceMonthKey] = existingSource.map((item) =>
        item.id === id ? updatedExpense : item
      )
    } else {
      const targetExisting = nextMonths[targetMonthKey] ?? []
      if (targetExisting.length >= LIMITS.MAX_EXPENSES_PER_MONTH) {
        throw new ValidationError(
          `Limite de ${LIMITS.MAX_EXPENSES_PER_MONTH} gastos por mês atingido.`
        )
      }
      const remainingSource = existingSource.filter((item) => item.id !== id)
      if (remainingSource.length > 0) {
        nextMonths[sourceMonthKey] = remainingSource
      } else {
        delete nextMonths[sourceMonthKey]
      }
      nextMonths[targetMonthKey] = [...targetExisting, updatedExpense]
    }

    // Keep future materialized copies of this recurring group consistent
    if (original.recurringGroupId) {
      for (const mKey of Object.keys(nextMonths)) {
        if (compareMonthKeys(mKey, targetMonthKey) <= 0) continue
        const futureList = nextMonths[mKey] ?? []
        const beyondEnd =
          updatedExpense.type !== 'fixed' ||
          (updatedExpense.recurringEndMonth !== undefined &&
            compareMonthKeys(mKey, updatedExpense.recurringEndMonth) > 0)

        const nextFutureList: Expense[] = []
        for (const item of futureList) {
          if (item.recurringGroupId !== original.recurringGroupId) {
            nextFutureList.push(item)
            continue
          }
          if (beyondEnd) {
            if (!item.paid) {
              // Drop unpaid future copy outside the new period (or converted to variable)
              continue
            }
            // Keep paid history intact, but cap its end month so it never resurrects recurrence
            nextFutureList.push({
              ...item,
              recurringEndMonth:
                updatedExpense.type === 'fixed'
                  ? updatedExpense.recurringEndMonth
                  : targetMonthKey,
            })
          } else {
            // Still active in this future month: sync recurringEndMonth on all copies,
            // and sync editable fields on unpaid copies
            if (item.paid) {
              nextFutureList.push({
                ...item,
                recurringEndMonth: updatedExpense.recurringEndMonth,
              })
            } else {
              const { year: fy, month: fm } = parseMonthKey(mKey)
              const dayPart = Number(updatedExpense.dueDate.split('-')[2]) || 1
              nextFutureList.push({
                ...item,
                name: updatedExpense.name,
                amount: updatedExpense.amount,
                categoryId: updatedExpense.categoryId,
                dueDate: clampDayToMonth(fy, fm, dayPart),
                notes: updatedExpense.notes,
                recurringEndMonth: updatedExpense.recurringEndMonth,
              })
            }
          }
        }

        if (nextFutureList.length > 0) {
          nextMonths[mKey] = nextFutureList
        } else {
          delete nextMonths[mKey]
        }
      }
    }

    const snapshot = this.commit({
      ...this.state,
      monthsData: nextMonths,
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

    // Prevent deleted fixed expenses from resurrecting when revisiting this month
    const nextSkipped = { ...this.state.skippedRecurring }
    if (target.type === 'fixed' && target.recurringGroupId) {
      const currentSkipped = nextSkipped[monthKey] ?? []
      if (!currentSkipped.includes(target.recurringGroupId)) {
        nextSkipped[monthKey] = [...currentSkipped, target.recurringGroupId]
      }
    }

    const snapshot = this.commit({
      ...this.state,
      monthsData: nextMonths,
      skippedRecurring: nextSkipped,
    })

    return { deleted: target, snapshot }
  }

  cancelFixedRecurrence(
    monthKeyRaw: unknown,
    idRaw: unknown
  ): { updated: Expense; snapshot: LocalDbSnapshot } {
    this.checkRateLimit()
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const id = assertValidSafeId(idRaw, 'Gasto')

    const existing = this.state.monthsData[monthKey] ?? []
    const target = existing.find((e) => e.id === id)
    if (!target) {
      throw new ValidationError('Gasto não encontrado.')
    }
    if (target.type !== 'fixed') {
      throw new ValidationError('Apenas gastos fixos possuem recorrência.')
    }

    const updated: Expense = {
      ...target,
      recurringEndMonth: monthKey,
    }

    const nextMonths: Record<MonthKey, Expense[]> = {
      ...this.state.monthsData,
      [monthKey]: existing.map((e) => (e.id === id ? updated : e)),
    }

    // Remove unpaid future copies and cap any paid future copies so recurrence never resurrects
    if (target.recurringGroupId) {
      for (const mKey of Object.keys(nextMonths)) {
        if (compareMonthKeys(mKey, monthKey) <= 0) continue
        const nextFutureList: Expense[] = []
        for (const item of nextMonths[mKey] ?? []) {
          if (item.recurringGroupId !== target.recurringGroupId) {
            nextFutureList.push(item)
          } else if (item.paid) {
            nextFutureList.push({ ...item, recurringEndMonth: monthKey })
          }
        }
        if (nextFutureList.length > 0) {
          nextMonths[mKey] = nextFutureList
        } else {
          delete nextMonths[mKey]
        }
      }
    }

    const snapshot = this.commit({
      ...this.state,
      monthsData: nextMonths,
    })

    return { updated, snapshot }
  }

  restoreExpense(monthKeyRaw: unknown, expense: Expense): LocalDbSnapshot {
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const existing = this.state.monthsData[monthKey] ?? []
    if (existing.some((e) => e.id === expense.id)) {
      return this.getSnapshot()
    }

    const nextSkipped = { ...this.state.skippedRecurring }
    if (expense.recurringGroupId && nextSkipped[monthKey]) {
      const filtered = nextSkipped[monthKey].filter((g) => g !== expense.recurringGroupId)
      if (filtered.length > 0) {
        nextSkipped[monthKey] = filtered
      } else {
        delete nextSkipped[monthKey]
      }
    }

    return this.commit({
      ...this.state,
      monthsData: {
        ...this.state.monthsData,
        [monthKey]: [...existing, expense],
      },
      skippedRecurring: nextSkipped,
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
    if (existing.length >= LIMITS.MAX_EXPENSES_PER_MONTH) {
      throw new ValidationError(
        `Limite de ${LIMITS.MAX_EXPENSES_PER_MONTH} gastos por mês atingido.`
      )
    }

    const target = existing.find((e) => e.id === id)
    if (!target) {
      throw new ValidationError('Gasto não encontrado.')
    }

    // Strip existing copy suffix "(cópia)" or "(2)" to avoid stacking "(cópia) (cópia)"
    const baseName = target.name
      .replace(/(?:\s*\((?:cópia|\d+)\))+$/i, '')
      .trim() || target.name

    const existingNames = new Set(existing.map((e) => e.name.toLowerCase()))
    let copyNumber = 2
    let copyName = ''
    while (copyNumber < 100) {
      const suffix = ` (${copyNumber})`
      const maxBaseLen = Math.max(1, LIMITS.MAX_EXPENSE_NAME_LENGTH - suffix.length)
      const candidate = `${baseName.slice(0, maxBaseLen).trim()}${suffix}`
      if (!existingNames.has(candidate.toLowerCase())) {
        copyName = candidate
        break
      }
      copyNumber += 1
    }
    if (!copyName) {
      copyName = baseName.slice(0, LIMITS.MAX_EXPENSE_NAME_LENGTH)
    }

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
    const skippedGroupIds = new Set(this.state.skippedRecurring[targetMonth] ?? [])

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
      if (existingGroupIds.has(groupId) || skippedGroupIds.has(groupId)) return
      if (
        sourceExp.recurringEndMonth &&
        compareMonthKeys(targetMonth, sourceExp.recurringEndMonth) > 0
      ) {
        return
      }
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
        recurringEndMonth: sourceExp.recurringEndMonth,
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
      skippedRecurring: {},
    })
  }

  parseVoiceExpense(rawTranscript: unknown, referenceMonthRaw: unknown): VoiceExpenseDraft {
    this.checkRateLimit()
    return parseVoiceTranscriptToExpense(
      rawTranscript,
      referenceMonthRaw,
      this.state.categories,
      this.state.settings.language
    )
  }

  private escapeCsvCell(raw: string): string {
    // Neutralize CSV formula injection (=, +, -, @, tab, CR)
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
    if (/[";\r\n]/.test(safe)) {
      return `"${safe.replace(/"/g, '""')}"`
    }
    return safe
  }

  private formatCsvNumber(value: number): string {
    const fixed = value.toFixed(2)
    return this.state.settings.currency === 'USD' ? fixed : fixed.replace('.', ',')
  }

  getPdfSelectableMonths(currentMonthOverride?: MonthKey): MonthKey[] {
    const activeCurrentMonth = currentMonthOverride ?? getCurrentMonthKey()
    return [
      shiftMonthKey(activeCurrentMonth, -3),
      shiftMonthKey(activeCurrentMonth, -2),
      shiftMonthKey(activeCurrentMonth, -1),
    ]
  }

  getPdfExportStatus(monthKeyRaw: unknown, currentMonthOverride?: MonthKey): PdfExportStatus {
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const activeCurrentMonth = currentMonthOverride ?? getCurrentMonthKey()
    const allowedPdfMonths = this.getPdfSelectableMonths(activeCurrentMonth)
    const t = getTranslations(this.state.settings.language)
    if (!allowedPdfMonths.includes(monthKey)) {
      return {
        unlocked: false,
        monthEnded: compareMonthKeys(monthKey, activeCurrentMonth) < 0,
        hasExpenses: false,
        reason: t.exports.pdfOnlyLastMonths,
      }
    }

    const list = this.state.monthsData[monthKey] ?? []
    const hasExpenses = list.length > 0
    const monthEnded = compareMonthKeys(monthKey, activeCurrentMonth) < 0
    const unlocked = TEMP_UNLOCK_PDF_PREVIEW ? hasExpenses : monthEnded && hasExpenses

    let reason: string | undefined
    if (!hasExpenses) {
      reason = t.exports.pdfNoExpenses
    } else if (!monthEnded) {
      reason = t.exports.pdfMonthNotEnded
    }

    return { unlocked, monthEnded, hasExpenses, reason }
  }

  exportClosedMonthPdf(
    monthKeyRaw: unknown,
    currentMonthOverride?: MonthKey
  ): { filename: string; bytes: Uint8Array } {
    this.checkRateLimit()
    const monthKey = assertValidMonthKey(monthKeyRaw)
    const status = this.getPdfExportStatus(monthKey, currentMonthOverride)
    const language = this.state.settings.language
    const t = getTranslations(language)

    if (!status.unlocked) {
      throw new ValidationError(status.reason ?? t.exports.pdfUnavailable)
    }

    const categoryMap = new Map(this.state.categories.map((c) => [c.id, c.name]))
    const list = [...(this.state.monthsData[monthKey] ?? [])].sort((a, b) =>
      b.dueDate.localeCompare(a.dueDate)
    )
    const totalAmount = list.reduce((sum, e) => sum + e.amount, 0)
    const now = new Date()
    const generatedAtLabel = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`

    const bytes = buildClosedMonthPdf({
      monthLabel: getMonthLabel(monthKey, true, language),
      generatedAtLabel,
      currency: this.state.settings.currency,
      language,
      totalAmount,
      expenses: list.map((expense) => ({
        expense,
        categoryName: categoryMap.get(expense.categoryId) ?? t.exports.csvFallbackCategory,
      })),
    })

    return {
      filename: `kora-extrato-fechado-${monthKey}.pdf`,
      bytes,
    }
  }

  exportStatementCsv(monthKeyRaw?: unknown): { filename: string; content: string } {
    const targetMonth =
      monthKeyRaw !== undefined ? assertValidMonthKey(monthKeyRaw) : null
    const t = getTranslations(this.state.settings.language)

    const categoryMap = new Map(this.state.categories.map((c) => [c.id, c.name]))
    const monthKeys = targetMonth
      ? [targetMonth]
      : Object.keys(this.state.monthsData)
          .filter((k) => (this.state.monthsData[k]?.length ?? 0) > 0)
          .sort(compareMonthKeys)

    const allExpenses = monthKeys
      .flatMap((mKey) => this.state.monthsData[mKey] ?? [])
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate))

    const rows: string[][] = [[...t.exports.csvHeaders]]

    for (const exp of allExpenses) {
      const statusLabel = exp.paid
        ? t.exports.csvStatusPaid
        : isExpenseOverdue(exp)
          ? t.exports.csvStatusOverdue
          : t.exports.csvStatusPending
      rows.push([
        exp.dueDate,
        exp.name,
        categoryMap.get(exp.categoryId) ?? t.exports.csvFallbackCategory,
        statusLabel,
        this.formatCsvNumber(exp.amount),
      ])
    }

    const csvBody = rows
      .map((row) => row.map((cell) => this.escapeCsvCell(cell)).join(';'))
      .join('\r\n')

    return {
      filename: targetMonth ? `kora-extrato-${targetMonth}.csv` : 'kora-extrato-completo.csv',
      content: `\uFEFF${csvBody}`,
    }
  }

  exportMonthlyEvolutionXlsx(
    rangeRaw: unknown = '6m',
    currentMonthOverride?: MonthKey
  ): { filename: string; bytes: Uint8Array } {
    this.checkRateLimit()
    if (typeof rangeRaw !== 'string' || !ALLOWED_EVOLUTION_RANGES.has(rangeRaw)) {
      throw new ValidationError('Período inválido. Escolha 7 dias, 3 meses ou 6 meses.')
    }
    const range = rangeRaw as EvolutionRange
    const language = this.state.settings.language
    const t = getTranslations(language)

    if (range === '7d') {
      const todayISO = getTodayISO()
      const allExpenses = Object.values(this.state.monthsData).flat()
      const rows: MonthlyEvolutionRow[] = []
      for (let i = 6; i >= 0; i--) {
        const dayISO = shiftISODate(todayISO, -i)
        let planned = 0
        let paid = 0
        for (const e of allExpenses) {
          if (e.dueDate === dayISO) {
            planned += e.amount
            if (e.paid) paid += e.amount
          }
        }
        const pending = Math.max(0, planned - paid)
        const progressRatio = planned > 0 ? Math.min(1, paid / planned) : 0
        rows.push({
          monthLabel: formatDueDate(dayISO, language),
          planned,
          paid,
          pending,
          progressRatio,
        })
      }

      const bytes = buildMonthlyEvolutionXlsx(
        rows,
        this.state.settings.currency,
        t.exports.xlsxDaysLabel(7),
        language
      )
      return {
        filename: 'kora-evolucao-7d.xlsx',
        bytes,
      }
    }

    const rangeMonths = range === '3m' ? 3 : 6
    const endMonth = currentMonthOverride ?? getCurrentMonthKey()

    const keys: MonthKey[] = []
    for (let i = rangeMonths - 1; i >= 0; i--) {
      keys.push(shiftMonthKey(endMonth, -i))
    }

    const rows: MonthlyEvolutionRow[] = keys.map((mKey) => {
      const list = this.state.monthsData[mKey] ?? []
      let planned = 0
      let paid = 0
      for (const e of list) {
        planned += e.amount
        if (e.paid) paid += e.amount
      }
      const pending = Math.max(0, planned - paid)
      const progressRatio = planned > 0 ? Math.min(1, paid / planned) : 0
      return {
        monthLabel: getMonthLabel(mKey, true, language),
        planned,
        paid,
        pending,
        progressRatio,
      }
    })

    const bytes = buildMonthlyEvolutionXlsx(
      rows,
      this.state.settings.currency,
      t.exports.xlsxMonthsLabel(rangeMonths),
      language
    )
    return {
      filename: `kora-evolucao-${rangeMonths}m.xlsx`,
      bytes,
    }
  }

  exportMonthlyEvolutionCsv(): { filename: string; content: string } {
    const keys = Object.keys(this.state.monthsData)
      .filter((k) => (this.state.monthsData[k]?.length ?? 0) > 0)
      .sort(compareMonthKeys)

    const rows: string[][] = [['mes', 'previsto', 'pago', 'pendente', 'progresso']]

    for (const mKey of keys) {
      const list = this.state.monthsData[mKey] ?? []
      let planned = 0
      let paid = 0

      for (const e of list) {
        planned += e.amount
        if (e.paid) {
          paid += e.amount
        }
      }

      const pending = Math.max(0, planned - paid)
      const progress =
        planned <= 0
          ? 0
          : paid >= planned
            ? 100
            : Math.min(99, Math.round((paid / planned) * 100))

      rows.push([
        mKey,
        this.formatCsvNumber(planned),
        this.formatCsvNumber(paid),
        this.formatCsvNumber(pending),
        `${progress}%`,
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
