import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS, generateSeedData } from '../data/mockData'
import { storageService } from '../services/storageService'
import type {
  AppSettings,
  Category,
  Expense,
  ExpenseType,
  MonthKey,
  ToastMessage,
} from '../types/finance'
import {
  clampDayToMonth,
  compareMonthKeys,
  generateId,
  getCurrentMonthKey,
  parseMonthKey,
  shiftMonthKey,
} from '../utils/formatters'

export interface ExpenseInput {
  name: string
  amount: number
  categoryId: string
  dueDate: string
  type: ExpenseType
  notes?: string
}

interface FinanceContextValue {
  currentMonth: MonthKey
  monthsData: Record<MonthKey, Expense[]>
  currentExpenses: Expense[]
  categories: Category[]
  settings: AppSettings
  toasts: ToastMessage[]
  setCurrentMonth: (monthKey: MonthKey) => void
  goToPreviousMonth: () => void
  goToNextMonth: () => void
  addExpense: (input: ExpenseInput) => Expense
  updateExpense: (id: string, input: ExpenseInput) => void
  toggleExpensePaid: (id: string) => void
  deleteExpense: (id: string) => void
  duplicateExpense: (id: string) => void
  addCategory: (category: Omit<Category, 'id'>) => Category
  updateCategory: (id: string, updates: Omit<Category, 'id'>) => void
  deleteCategory: (id: string) => void
  updateSettings: (updates: Partial<AppSettings>) => void
  clearAllData: () => void
  restoreMockData: () => void
  exportBackup: () => void
  showToast: (toast: Omit<ToastMessage, 'id'>) => void
  dismissToast: (id: string) => void
}

const FinanceContext = createContext<FinanceContextValue | null>(null)

function bootstrapInitialState(): {
  monthsData: Record<MonthKey, Expense[]>
  categories: Category[]
  settings: AppSettings
} {
  const savedSettings = storageService.getSettings() ?? DEFAULT_SETTINGS
  const savedCategories = storageService.getCategories()

  if (!storageService.isInitialized()) {
    const seedMonths = generateSeedData()
    Object.entries(seedMonths).forEach(([mKey, list]) => {
      storageService.saveMonthExpenses(mKey, list)
    })
    storageService.saveCategories(DEFAULT_CATEGORIES)
    storageService.saveSettings(savedSettings)
    storageService.markInitialized()
    return {
      monthsData: seedMonths,
      categories: DEFAULT_CATEGORIES,
      settings: savedSettings,
    }
  }

  const categories = savedCategories && savedCategories.length > 0 ? savedCategories : DEFAULT_CATEGORIES
  if (!savedCategories) {
    storageService.saveCategories(categories)
  }

  return {
    monthsData: storageService.getAllMonthsData(),
    categories,
    settings: savedSettings,
  }
}

/**
 * Generates pending copies of fixed expenses from earlier months into `targetMonth`
 * if that recurring group does not yet exist in `targetMonth`.
 */
function materializeFixedExpensesForMonth(
  targetMonth: MonthKey,
  allMonths: Record<MonthKey, Expense[]>
): Expense[] | null {
  const existing = allMonths[targetMonth] ?? []
  const existingGroupIds = new Set(
    existing.map((e) => e.recurringGroupId).filter(Boolean) as string[]
  )

  // Find the most recent occurrence of each recurring fixed expense from strictly earlier months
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
  return [...existing, ...toAdd]
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => bootstrapInitialState(), [])
  const [currentMonth, setCurrentMonthState] = useState<MonthKey>(() => getCurrentMonthKey())
  const [monthsData, setMonthsData] = useState<Record<MonthKey, Expense[]>>(initial.monthsData)
  const [categories, setCategories] = useState<Category[]>(initial.categories)
  const [settings, setSettings] = useState<AppSettings>(initial.settings)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastTimers = useRef<Record<string, number>>({})

  // Sync theme class on document root
  useEffect(() => {
    const root = document.documentElement
    if (settings.theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [settings.theme])

  const dismissToast = useCallback((id: string) => {
    if (toastTimers.current[id]) {
      window.clearTimeout(toastTimers.current[id])
      delete toastTimers.current[id]
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast')
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }])
      toastTimers.current[id] = window.setTimeout(() => {
        dismissToast(id)
      }, 4500)
    },
    [dismissToast]
  )

  const persistMonth = useCallback((monthKey: MonthKey, nextList: Expense[]) => {
    storageService.saveMonthExpenses(monthKey, nextList)
    setMonthsData((prev) => ({ ...prev, [monthKey]: nextList }))
  }, [])

  const setCurrentMonth = useCallback((monthKey: MonthKey) => {
    setCurrentMonthState(monthKey)
    setMonthsData((prev) => {
      // Only auto-carry-over fixed expenses into current or future months that don't have them yet
      const materialized = materializeFixedExpensesForMonth(monthKey, prev)
      if (!materialized) return prev
      storageService.saveMonthExpenses(monthKey, materialized)
      return { ...prev, [monthKey]: materialized }
    })
  }, [])

  const goToPreviousMonth = useCallback(() => {
    setCurrentMonth(shiftMonthKey(currentMonth, -1))
  }, [currentMonth, setCurrentMonth])

  const goToNextMonth = useCallback(() => {
    setCurrentMonth(shiftMonthKey(currentMonth, 1))
  }, [currentMonth, setCurrentMonth])

  const currentExpenses = useMemo(() => {
    const list = monthsData[currentMonth] ?? []
    return [...list].sort((a, b) => {
      // Pending/overdue first, then paid; within same paid status, sort by dueDate
      if (a.paid !== b.paid) return a.paid ? 1 : -1
      return a.dueDate.localeCompare(b.dueDate)
    })
  }, [monthsData, currentMonth])

  const addExpense = useCallback(
    (input: ExpenseInput): Expense => {
      const newExpense: Expense = {
        id: generateId('exp'),
        monthKey: currentMonth,
        name: input.name.trim(),
        amount: input.amount,
        categoryId: input.categoryId,
        dueDate: input.dueDate,
        type: input.type,
        paid: false,
        paidAt: null,
        notes: input.notes?.trim() || undefined,
        recurringGroupId: input.type === 'fixed' ? generateId('rec') : undefined,
        createdAt: new Date().toISOString(),
      }
      const existing = monthsData[currentMonth] ?? []
      persistMonth(currentMonth, [...existing, newExpense])
      showToast({
        title: 'Gasto adicionado',
        description:
          input.type === 'fixed'
            ? `${newExpense.name} · repete nos próximos meses`
            : newExpense.name,
        tone: 'success',
      })
      return newExpense
    },
    [currentMonth, monthsData, persistMonth, showToast]
  )

  const updateExpense = useCallback(
    (id: string, input: ExpenseInput) => {
      const existing = monthsData[currentMonth] ?? []
      const next = existing.map((item) => {
        if (item.id !== id) return item
        const recurringGroupId =
          input.type === 'fixed'
            ? item.recurringGroupId ?? generateId('rec')
            : undefined
        return {
          ...item,
          name: input.name.trim(),
          amount: input.amount,
          categoryId: input.categoryId,
          dueDate: input.dueDate,
          type: input.type,
          notes: input.notes?.trim() || undefined,
          recurringGroupId,
        }
      })
      persistMonth(currentMonth, next)
      showToast({
        title: 'Gasto atualizado',
        description: input.name.trim(),
      })
    },
    [currentMonth, monthsData, persistMonth, showToast]
  )

  const toggleExpensePaid = useCallback(
    (id: string) => {
      const existing = monthsData[currentMonth] ?? []
      const target = existing.find((e) => e.id === id)
      if (!target) return

      const nextPaid = !target.paid
      const nextList = existing.map((item) =>
        item.id === id
          ? {
              ...item,
              paid: nextPaid,
              paidAt: nextPaid ? new Date().toISOString() : null,
            }
          : item
      )
      persistMonth(currentMonth, nextList)

      showToast({
        title: nextPaid ? 'Gasto marcado como pago!' : 'Gasto voltou para pendente',
        description: target.name,
        tone: nextPaid ? 'success' : 'default',
        action: {
          label: 'Desfazer',
          onClick: () => {
            const latest = storageService.getMonthExpenses(currentMonth)
            const reverted = latest.map((item) =>
              item.id === id
                ? { ...item, paid: target.paid, paidAt: target.paidAt ?? null }
                : item
            )
            persistMonth(currentMonth, reverted)
          },
        },
      })
    },
    [currentMonth, monthsData, persistMonth, showToast]
  )

  const deleteExpense = useCallback(
    (id: string) => {
      const existing = monthsData[currentMonth] ?? []
      const target = existing.find((e) => e.id === id)
      if (!target) return

      const nextList = existing.filter((e) => e.id !== id)
      persistMonth(currentMonth, nextList)

      showToast({
        title: 'Gasto excluído',
        description: target.name,
        tone: 'warning',
        action: {
          label: 'Desfazer',
          onClick: () => {
            const latest = storageService.getMonthExpenses(currentMonth)
            if (!latest.some((e) => e.id === target.id)) {
              persistMonth(currentMonth, [...latest, target])
            }
          },
        },
      })
    },
    [currentMonth, monthsData, persistMonth, showToast]
  )

  const duplicateExpense = useCallback(
    (id: string) => {
      const existing = monthsData[currentMonth] ?? []
      const target = existing.find((e) => e.id === id)
      if (!target) return

      const copy: Expense = {
        ...target,
        id: generateId('exp'),
        name: `${target.name} (cópia)`,
        paid: false,
        paidAt: null,
        recurringGroupId: target.type === 'fixed' ? generateId('rec') : undefined,
        createdAt: new Date().toISOString(),
      }
      persistMonth(currentMonth, [...existing, copy])
      showToast({
        title: 'Gasto duplicado',
        description: copy.name,
      })
    },
    [currentMonth, monthsData, persistMonth, showToast]
  )

  const addCategory = useCallback(
    (category: Omit<Category, 'id'>): Category => {
      const created: Category = { ...category, id: generateId('cat') }
      setCategories((prev) => {
        const next = [...prev, created]
        storageService.saveCategories(next)
        return next
      })
      showToast({
        title: 'Categoria criada',
        description: created.name,
        tone: 'success',
      })
      return created
    },
    [showToast]
  )

  const updateCategory = useCallback(
    (id: string, updates: Omit<Category, 'id'>) => {
      setCategories((prev) => {
        const next = prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
        storageService.saveCategories(next)
        return next
      })
      showToast({
        title: 'Categoria atualizada',
        description: updates.name,
      })
    },
    [showToast]
  )

  const deleteCategory = useCallback(
    (id: string) => {
      if (categories.length <= 1) {
        showToast({
          title: 'Mantenha ao menos uma categoria',
          tone: 'warning',
        })
        return
      }
      const target = categories.find((c) => c.id === id)
      const fallbackId = categories.find((c) => c.id !== id)?.id ?? categories[0].id

      // Reassign expenses using this category to the fallback category
      const updatedMonths: Record<MonthKey, Expense[]> = {}
      Object.entries(monthsData).forEach(([mKey, list]) => {
        const changed = list.some((e) => e.categoryId === id)
        if (changed) {
          const nextList = list.map((e) =>
            e.categoryId === id ? { ...e, categoryId: fallbackId } : e
          )
          storageService.saveMonthExpenses(mKey, nextList)
          updatedMonths[mKey] = nextList
        } else {
          updatedMonths[mKey] = list
        }
      })
      setMonthsData(updatedMonths)

      setCategories((prev) => {
        const next = prev.filter((c) => c.id !== id)
        storageService.saveCategories(next)
        return next
      })

      showToast({
        title: 'Categoria removida',
        description: target?.name,
        tone: 'warning',
      })
    },
    [categories, monthsData, showToast]
  )

  const updateSettings = useCallback((updates: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...updates }
      storageService.saveSettings(next)
      return next
    })
  }, [])

  const clearAllData = useCallback(() => {
    storageService.clearAllExpenseData()
    setMonthsData({})
    showToast({
      title: 'Dados limpos',
      description: 'Todos os gastos foram removidos. Comece do zero!',
      tone: 'warning',
    })
  }, [showToast])

  const restoreMockData = useCallback(() => {
    storageService.clearAllExpenseData()
    const seed = generateSeedData()
    Object.entries(seed).forEach(([mKey, list]) => {
      storageService.saveMonthExpenses(mKey, list)
    })
    storageService.saveCategories(DEFAULT_CATEGORIES)
    setCategories(DEFAULT_CATEGORIES)
    setMonthsData(seed)
    setCurrentMonthState(getCurrentMonthKey())
    showToast({
      title: 'Dados de exemplo restaurados',
      description: '4 meses de gastos carregados para demonstração.',
      tone: 'success',
    })
  }, [showToast])

  const exportBackup = useCallback(() => {
    const json = storageService.exportSnapshot()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kora-backup-${currentMonth}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast({
      title: 'Backup exportado',
      description: `kora-backup-${currentMonth}.json`,
      tone: 'success',
    })
  }, [currentMonth, showToast])

  const value = useMemo<FinanceContextValue>(
    () => ({
      currentMonth,
      monthsData,
      currentExpenses,
      categories,
      settings,
      toasts,
      setCurrentMonth,
      goToPreviousMonth,
      goToNextMonth,
      addExpense,
      updateExpense,
      toggleExpensePaid,
      deleteExpense,
      duplicateExpense,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      clearAllData,
      restoreMockData,
      exportBackup,
      showToast,
      dismissToast,
    }),
    [
      currentMonth,
      monthsData,
      currentExpenses,
      categories,
      settings,
      toasts,
      setCurrentMonth,
      goToPreviousMonth,
      goToNextMonth,
      addExpense,
      updateExpense,
      toggleExpensePaid,
      deleteExpense,
      duplicateExpense,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      clearAllData,
      restoreMockData,
      exportBackup,
      showToast,
      dismissToast,
    ]
  )

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext)
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider')
  }
  return ctx
}
