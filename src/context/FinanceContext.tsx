import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  getFinanceApi,
  type EvolutionRangeMonths,
  type PdfExportStatus,
  type StorageStats,
} from '../backend/financeApi'
import { ValidationError } from '../backend/validators'
import type { VoiceExpenseDraft } from '../backend/voiceParser'
import type {
  AppSettings,
  Category,
  Expense,
  ExpenseType,
  MonthKey,
  ToastMessage,
} from '../types/finance'
import { generateId, getCurrentMonthKey, getMonthLabel, shiftMonthKey } from '../utils/formatters'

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
  storageStats: StorageStats
  toasts: ToastMessage[]
  setCurrentMonth: (monthKey: MonthKey) => void
  goToPreviousMonth: () => void
  goToNextMonth: () => void
  addExpense: (input: ExpenseInput) => Expense | null
  updateExpense: (id: string, input: ExpenseInput) => boolean
  toggleExpensePaid: (id: string) => void
  deleteExpense: (id: string) => void
  duplicateExpense: (id: string) => void
  addCategory: (category: Omit<Category, 'id'>) => Category | null
  updateCategory: (id: string, updates: Omit<Category, 'id'>) => boolean
  deleteCategory: (id: string) => void
  updateSettings: (updates: Partial<AppSettings>) => void
  clearAllData: () => void
  parseVoiceExpense: (rawTranscript: string) => VoiceExpenseDraft | null
  getPdfSelectableMonths: () => MonthKey[]
  getPdfExportStatus: (monthKey: MonthKey) => PdfExportStatus
  exportClosedMonthPdf: (monthKey: MonthKey) => void
  exportStatement: (monthKey?: MonthKey) => void
  exportMonthlyEvolution: (rangeMonths?: EvolutionRangeMonths) => void
  exportBackup: () => void
  showToast: (toast: Omit<ToastMessage, 'id'>) => void
  dismissToast: (id: string) => void
}

const FinanceContext = createContext<FinanceContextValue | null>(null)

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const api = useMemo(() => getFinanceApi(), [])
  const initial = useMemo(() => api.getSnapshot(), [api])

  const [currentMonth, setCurrentMonthState] = useState<MonthKey>(() => getCurrentMonthKey())
  const [monthsData, setMonthsData] = useState<Record<MonthKey, Expense[]>>(initial.monthsData)
  const [categories, setCategories] = useState<Category[]>(initial.categories)
  const [settings, setSettings] = useState<AppSettings>(initial.settings)
  const [storageStats, setStorageStats] = useState<StorageStats>(() => api.getStorageStats())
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

  const syncFromApi = useCallback(
    (snapshot: { settings: AppSettings; categories: Category[]; monthsData: Record<MonthKey, Expense[]> }) => {
      setMonthsData(snapshot.monthsData)
      setCategories(snapshot.categories)
      setSettings(snapshot.settings)
      setStorageStats(api.getStorageStats())
    },
    [api]
  )

  const handleApiError = useCallback(
    (err: unknown) => {
      const message =
        err instanceof ValidationError
          ? err.message
          : 'Não foi possível concluir a operação.'
      showToast({
        title: 'Ação bloqueada',
        description: message,
        tone: 'warning',
      })
    },
    [showToast]
  )

  const setCurrentMonth = useCallback(
    (monthKey: MonthKey) => {
      setCurrentMonthState(monthKey)
      try {
        const snapshot = api.materializeFixedForMonth(monthKey)
        if (snapshot) {
          syncFromApi(snapshot)
        }
      } catch (err) {
        handleApiError(err)
      }
    },
    [api, syncFromApi, handleApiError]
  )

  const goToPreviousMonth = useCallback(() => {
    setCurrentMonth(shiftMonthKey(currentMonth, -1))
  }, [currentMonth, setCurrentMonth])

  const goToNextMonth = useCallback(() => {
    setCurrentMonth(shiftMonthKey(currentMonth, 1))
  }, [currentMonth, setCurrentMonth])

  const currentExpenses = useMemo(() => {
    const list = monthsData[currentMonth] ?? []
    return [...list].sort((a, b) => {
      if (a.paid !== b.paid) return a.paid ? 1 : -1
      return a.dueDate.localeCompare(b.dueDate)
    })
  }, [monthsData, currentMonth])

  const addExpense = useCallback(
    (input: ExpenseInput): Expense | null => {
      try {
        const { expense, snapshot } = api.createExpense(currentMonth, input)
        syncFromApi(snapshot)
        const movedHint =
          expense.monthKey !== currentMonth
            ? ` · salvo em ${getMonthLabel(expense.monthKey)}`
            : expense.type === 'fixed'
              ? ' · repete nos próximos meses'
              : ''
        showToast({
          title: 'Gasto adicionado',
          description: `${expense.name}${movedHint}`,
          tone: 'success',
        })
        return expense
      } catch (err) {
        handleApiError(err)
        return null
      }
    },
    [api, currentMonth, syncFromApi, showToast, handleApiError]
  )

  const updateExpense = useCallback(
    (id: string, input: ExpenseInput): boolean => {
      try {
        const { expense, snapshot } = api.updateExpense(currentMonth, id, input)
        syncFromApi(snapshot)
        const movedHint =
          expense.monthKey !== currentMonth
            ? ` · movido para ${getMonthLabel(expense.monthKey)}`
            : ''
        showToast({
          title: 'Gasto atualizado',
          description: `${expense.name}${movedHint}`,
        })
        return true
      } catch (err) {
        handleApiError(err)
        return false
      }
    },
    [api, currentMonth, syncFromApi, showToast, handleApiError]
  )

  const toggleExpensePaid = useCallback(
    (id: string) => {
      try {
        const { previous, updated, snapshot } = api.toggleExpensePaid(currentMonth, id)
        syncFromApi(snapshot)

        showToast({
          title: updated.paid ? 'Gasto marcado como pago!' : 'Gasto voltou para pendente',
          description: updated.name,
          tone: updated.paid ? 'success' : 'default',
          action: {
            label: 'Desfazer',
            onClick: () => {
              try {
                const reverted = api.revertExpensePaid(
                  currentMonth,
                  id,
                  previous.paid,
                  previous.paidAt ?? null
                )
                syncFromApi(reverted)
              } catch (err) {
                handleApiError(err)
              }
            },
          },
        })
      } catch (err) {
        handleApiError(err)
      }
    },
    [api, currentMonth, syncFromApi, showToast, handleApiError]
  )

  const deleteExpense = useCallback(
    (id: string) => {
      try {
        const { deleted, snapshot } = api.deleteExpense(currentMonth, id)
        syncFromApi(snapshot)

        showToast({
          title: 'Gasto excluído',
          description: deleted.name,
          tone: 'warning',
          action: {
            label: 'Desfazer',
            onClick: () => {
              try {
                const restored = api.restoreExpense(currentMonth, deleted)
                syncFromApi(restored)
              } catch (err) {
                handleApiError(err)
              }
            },
          },
        })
      } catch (err) {
        handleApiError(err)
      }
    },
    [api, currentMonth, syncFromApi, showToast, handleApiError]
  )

  const duplicateExpense = useCallback(
    (id: string) => {
      try {
        const { copy, snapshot } = api.duplicateExpense(currentMonth, id)
        syncFromApi(snapshot)
        showToast({
          title: 'Gasto duplicado',
          description: copy.name,
        })
      } catch (err) {
        handleApiError(err)
      }
    },
    [api, currentMonth, syncFromApi, showToast, handleApiError]
  )

  const addCategory = useCallback(
    (category: Omit<Category, 'id'>): Category | null => {
      try {
        const { category: created, snapshot } = api.createCategory(category)
        syncFromApi(snapshot)
        showToast({
          title: 'Categoria criada',
          description: created.name,
          tone: 'success',
        })
        return created
      } catch (err) {
        handleApiError(err)
        return null
      }
    },
    [api, syncFromApi, showToast, handleApiError]
  )

  const updateCategory = useCallback(
    (id: string, updates: Omit<Category, 'id'>): boolean => {
      try {
        const { category: updated, snapshot } = api.updateCategory(id, updates)
        syncFromApi(snapshot)
        showToast({
          title: 'Categoria atualizada',
          description: updated.name,
        })
        return true
      } catch (err) {
        handleApiError(err)
        return false
      }
    },
    [api, syncFromApi, showToast, handleApiError]
  )

  const deleteCategory = useCallback(
    (id: string) => {
      try {
        const { deleted, snapshot } = api.deleteCategory(id)
        syncFromApi(snapshot)
        showToast({
          title: 'Categoria removida',
          description: deleted.name,
          tone: 'warning',
        })
      } catch (err) {
        handleApiError(err)
      }
    },
    [api, syncFromApi, showToast, handleApiError]
  )

  const updateSettings = useCallback(
    (updates: Partial<AppSettings>) => {
      try {
        const { snapshot } = api.updateSettings(updates)
        syncFromApi(snapshot)
      } catch (err) {
        handleApiError(err)
      }
    },
    [api, syncFromApi, handleApiError]
  )

  const clearAllData = useCallback(() => {
    try {
      const snapshot = api.clearAllExpenses()
      syncFromApi(snapshot)
      showToast({
        title: 'Dados limpos',
        description: 'Todos os gastos foram removidos. Comece do zero!',
        tone: 'warning',
      })
    } catch (err) {
      handleApiError(err)
    }
  }, [api, syncFromApi, showToast, handleApiError])

  const parseVoiceExpense = useCallback(
    (rawTranscript: string): VoiceExpenseDraft | null => {
      try {
        return api.parseVoiceExpense(rawTranscript, currentMonth)
      } catch (err) {
        handleApiError(err)
        return null
      }
    },
    [api, currentMonth, handleApiError]
  )

  const triggerFileDownload = useCallback(
    (content: BlobPart, filename: string, mimeType: string) => {
      const blob = new Blob([content], { type: mimeType })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
    },
    []
  )

  const getPdfSelectableMonths = useCallback((): MonthKey[] => {
    return api.getPdfSelectableMonths()
  }, [api])

  const getPdfExportStatus = useCallback(
    (monthKey: MonthKey): PdfExportStatus => {
      return api.getPdfExportStatus(monthKey)
    },
    [api]
  )

  const exportClosedMonthPdf = useCallback(
    (monthKey: MonthKey) => {
      try {
        const { filename, bytes } = api.exportClosedMonthPdf(monthKey)
        const buffer = new Uint8Array(bytes).buffer
        triggerFileDownload(buffer, filename, 'application/pdf')
        showToast({
          title: 'PDF exportado',
          description: filename,
          tone: 'success',
        })
      } catch (err) {
        handleApiError(err)
      }
    },
    [api, triggerFileDownload, showToast, handleApiError]
  )

  const exportStatement = useCallback(
    (monthKey?: MonthKey) => {
      try {
        const { filename, content } = api.exportStatementCsv(monthKey)
        triggerFileDownload(content, filename, 'text/csv;charset=utf-8;')
        showToast({
          title: 'Extrato exportado',
          description: filename,
          tone: 'success',
        })
      } catch (err) {
        handleApiError(err)
      }
    },
    [api, triggerFileDownload, showToast, handleApiError]
  )

  const exportMonthlyEvolution = useCallback(
    (rangeMonths: EvolutionRangeMonths = 6) => {
      try {
        const { filename, bytes } = api.exportMonthlyEvolutionXlsx(rangeMonths)
        const buffer = new Uint8Array(bytes).buffer
        triggerFileDownload(
          buffer,
          filename,
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        showToast({
          title: 'Evolução mensal exportada',
          description: filename,
          tone: 'success',
        })
      } catch (err) {
        handleApiError(err)
      }
    },
    [api, triggerFileDownload, showToast, handleApiError]
  )

  const exportBackup = useCallback(() => {
    const json = api.exportBackupJson()
    const filename = `kora-backup-${currentMonth}.json`
    triggerFileDownload(json, filename, 'application/json')
    showToast({
      title: 'Backup exportado',
      description: filename,
      tone: 'success',
    })
  }, [api, currentMonth, triggerFileDownload, showToast])

  const value = useMemo<FinanceContextValue>(
    () => ({
      currentMonth,
      monthsData,
      currentExpenses,
      categories,
      settings,
      storageStats,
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
      parseVoiceExpense,
      getPdfSelectableMonths,
      getPdfExportStatus,
      exportClosedMonthPdf,
      exportStatement,
      exportMonthlyEvolution,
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
      storageStats,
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
      parseVoiceExpense,
      getPdfSelectableMonths,
      getPdfExportStatus,
      exportClosedMonthPdf,
      exportStatement,
      exportMonthlyEvolution,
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
