import { Calendar, Mic, Receipt, Repeat, Square, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { LIMITS } from '../backend/validators'
import { useFinance, type ExpenseInput } from '../context/FinanceContext'
import type { Expense, ExpenseType } from '../types/finance'
import {
  clampDayToMonth,
  formatAmountForInput,
  formatCurrencyInputFromDigits,
  getCurrencyPlaceholder,
  getCurrencySymbol,
  getMonthLabel,
  parseMonthKey,
  shiftMonthKey,
} from '../utils/formatters'
import { CategoryIcon } from './CategoryIcon'

interface SpeechRecognitionEventLike {
  results: {
    length: number
    [index: number]: {
      isFinal: boolean
      [index: number]: { transcript: string }
    }
  }
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

interface NativeKoraVoice {
  start(lang: string): void
  stop(): void
}

function getNativeKoraVoice(): NativeKoraVoice | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { KoraVoice?: NativeKoraVoice }
  return w.KoraVoice ?? null
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

interface ExpenseFormModalProps {
  open: boolean
  editingExpense: Expense | null
  onClose: () => void
}

function buildDefaultEndDate(baseDueDate: string, monthsAhead = 5): string {
  const parts = baseDueDate.split('-')
  const baseMonthKey = parts.length === 3 ? `${parts[0]}-${parts[1]}` : ''
  const day = parts.length === 3 ? Number(parts[2]) || 1 : 1
  if (!baseMonthKey) return baseDueDate
  const endMonthKey = shiftMonthKey(baseMonthKey, monthsAhead)
  const { year, month } = parseMonthKey(endMonthKey)
  return clampDayToMonth(year, month, day)
}

export function ExpenseFormModal({ open, editingExpense, onClose }: ExpenseFormModalProps) {
  const {
    currentMonth,
    categories,
    settings,
    t,
    addExpense,
    updateExpense,
    parseVoiceExpense,
    showToast,
  } = useFinance()

  const [name, setName] = useState('')
  const [amountRaw, setAmountRaw] = useState('')
  const [amountValue, setAmountValue] = useState(0)
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '')
  const [dueDate, setDueDate] = useState('')
  const [type, setType] = useState<ExpenseType>('variable')
  const [periodMode, setPeriodMode] = useState<'indefinite' | 'fixed_term'>('indefinite')
  const [recurringEndDate, setRecurringEndDate] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isListening, setIsListening] = useState(false)
  const [voicePreview, setVoicePreview] = useState<string | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const latestTranscriptRef = useRef('')

  useEffect(() => {
    if (!open) {
      recognitionRef.current?.abort()
      recognitionRef.current = null
      getNativeKoraVoice()?.stop()
      setIsListening(false)
      setVoicePreview(null)
      return
    }
    setError(null)
    setVoicePreview(null)

    if (editingExpense) {
      setName(editingExpense.name)
      setAmountRaw(formatAmountForInput(editingExpense.amount, settings.currency))
      setAmountValue(editingExpense.amount)
      setCategoryId(editingExpense.categoryId)
      setDueDate(editingExpense.dueDate)
      setType(editingExpense.type)
      if (editingExpense.type === 'fixed' && editingExpense.recurringEndMonth) {
        const { year: endY, month: endM } = parseMonthKey(editingExpense.recurringEndMonth)
        const dueDay = Number(editingExpense.dueDate.split('-')[2]) || 1
        setPeriodMode('fixed_term')
        setRecurringEndDate(clampDayToMonth(endY, endM, dueDay))
      } else {
        setPeriodMode('indefinite')
        setRecurringEndDate(buildDefaultEndDate(editingExpense.dueDate))
      }
      setNotes(editingExpense.notes ?? '')
    } else {
      const { year, month } = parseMonthKey(currentMonth)
      const todayDay = new Date().getDate()
      const defaultDue = clampDayToMonth(year, month, todayDay)
      setName('')
      setAmountRaw('')
      setAmountValue(0)
      setCategoryId(categories[0]?.id ?? '')
      setDueDate(defaultDue)
      setType('variable')
      setPeriodMode('indefinite')
      setRecurringEndDate(buildDefaultEndDate(defaultDue))
      setNotes('')
    }
  }, [open, editingExpense, currentMonth, categories, settings.currency])

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort()
      recognitionRef.current = null
      getNativeKoraVoice()?.stop()
      const w = window as unknown as {
        __koraVoiceEvent?: (type: string, payload: string) => void
      }
      delete w.__koraVoiceEvent
    }
  }, [])

  if (!open) return null

  const currencySymbol = getCurrencySymbol(settings.currency)
  const currencyPlaceholder = getCurrencyPlaceholder(settings.currency)

  const applyVoiceFromBackend = (rawTranscript: string) => {
    const draft = parseVoiceExpense(rawTranscript)
    if (!draft) return

    setName(draft.name)
    if (draft.amount !== null) {
      setAmountValue(draft.amount)
      setAmountRaw(formatAmountForInput(draft.amount, settings.currency))
    }
    setDueDate(draft.dueDate)
    setType(draft.type)
    if (draft.categoryId) {
      setCategoryId(draft.categoryId)
    }
    if (draft.notes !== undefined) {
      setNotes(draft.notes)
    }
    setError(
      draft.cappedAmount
        ? t.expenseForm.errAmountMax(
            currencySymbol,
            formatAmountForInput(LIMITS.MAX_EXPENSE_AMOUNT, settings.currency)
          )
        : null
    )
    showToast({
      title: t.expenseForm.voiceFilledTitle,
      description: draft.name,
      tone: 'success',
    })
  }

  const handleToggleVoice = () => {
    const nativeVoice = getNativeKoraVoice()

    if (isListening) {
      if (nativeVoice) {
        nativeVoice.stop()
      } else {
        recognitionRef.current?.stop()
      }
      return
    }

    if (nativeVoice) {
      setError(null)
      latestTranscriptRef.current = ''
      setVoicePreview(t.expenseForm.voicePrompt)
      setIsListening(true)

      const w = window as unknown as {
        __koraVoiceEvent?: (type: string, payload: string) => void
      }
      w.__koraVoiceEvent = (type, payload) => {
        if (type === 'partial') {
          const trimmed = payload.trim()
          if (trimmed) {
            latestTranscriptRef.current = trimmed
            setVoicePreview(`"${trimmed}"`)
          }
          return
        }
        if (type === 'result') {
          setIsListening(false)
          setVoicePreview(null)
          const spoken = payload.trim() || latestTranscriptRef.current.trim()
          if (spoken) {
            applyVoiceFromBackend(spoken)
          }
          return
        }
        if (type === 'error') {
          setIsListening(false)
          setVoicePreview(null)
          if (payload === 'not-allowed') {
            setError(t.expenseForm.voiceDenied)
          } else if (payload === 'no-speech') {
            setError(t.expenseForm.voiceNoSpeech)
          } else if (payload === 'unsupported') {
            setError(t.expenseForm.voiceUnsupported)
          } else if (payload === 'start-error') {
            setError(t.expenseForm.voiceStartError)
          } else if (payload !== 'aborted') {
            setError(t.expenseForm.voiceCaptureError)
          }
        }
      }

      try {
        nativeVoice.start(t.speechLang)
      } catch {
        setIsListening(false)
        setVoicePreview(null)
        setError(t.expenseForm.voiceStartError)
      }
      return
    }

    const SpeechRecognition = getSpeechRecognitionCtor()
    if (!SpeechRecognition) {
      setError(t.expenseForm.voiceUnsupported)
      return
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setError(t.expenseForm.voiceSecureContext)
      return
    }

    setError(null)
    latestTranscriptRef.current = ''
    setVoicePreview(t.expenseForm.voicePrompt)

    try {
      const recognition = new SpeechRecognition()
      recognition.lang = t.speechLang
      recognition.continuous = false
      recognition.interimResults = true
      recognition.maxAlternatives = 1

      recognition.onresult = (event) => {
        let combined = ''
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0]?.transcript ?? ''
        }
        const trimmed = combined.trim()
        latestTranscriptRef.current = trimmed
        if (trimmed) {
          setVoicePreview(`"${trimmed}"`)
        }
      }

      recognition.onerror = (event) => {
        setIsListening(false)
        setVoicePreview(null)
        recognitionRef.current = null
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setError(t.expenseForm.voiceDenied)
        } else if (event.error === 'no-speech') {
          setError(t.expenseForm.voiceNoSpeech)
        } else if (event.error !== 'aborted') {
          setError(t.expenseForm.voiceCaptureError)
        }
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
        const spoken = latestTranscriptRef.current.trim()
        setVoicePreview(null)
        if (spoken) {
          applyVoiceFromBackend(spoken)
        }
      }

      recognitionRef.current = recognition
      setIsListening(true)
      recognition.start()
    } catch {
      setIsListening(false)
      setVoicePreview(null)
      setError(t.expenseForm.voiceStartError)
    }
  }

  const handleAmountChange = (raw: string) => {
    const { formatted, numericValue, capped } = formatCurrencyInputFromDigits(
      raw,
      settings.currency,
      LIMITS.MAX_EXPENSE_AMOUNT
    )
    setAmountRaw(formatted)
    setAmountValue(numericValue)
    setError(
      capped
        ? t.expenseForm.errAmountMax(
            currencySymbol,
            formatAmountForInput(LIMITS.MAX_EXPENSE_AMOUNT, settings.currency)
          )
        : null
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError(t.expenseForm.errNameRequired)
      return
    }
    if (trimmedName.length > LIMITS.MAX_EXPENSE_NAME_LENGTH) {
      setError(t.expenseForm.errNameMax(LIMITS.MAX_EXPENSE_NAME_LENGTH))
      return
    }
    if (amountValue <= 0) {
      setError(t.expenseForm.errAmountMin)
      return
    }
    if (amountValue > LIMITS.MAX_EXPENSE_AMOUNT) {
      setError(
        t.expenseForm.errAmountMax(
          currencySymbol,
          formatAmountForInput(LIMITS.MAX_EXPENSE_AMOUNT, settings.currency)
        )
      )
      return
    }
    if (!dueDate) {
      setError(t.expenseForm.errDueDateRequired)
      return
    }

    let recurringEndMonth: string | undefined
    if (type === 'fixed' && periodMode === 'fixed_term') {
      if (!recurringEndDate || recurringEndDate.slice(0, 7) < dueDate.slice(0, 7)) {
        setError(t.expenseForm.errEndDateInvalid)
        return
      }
      recurringEndMonth = recurringEndDate.slice(0, 7)
    }

    const payload: ExpenseInput = {
      name: trimmedName,
      amount: Number(amountValue.toFixed(2)),
      categoryId: categoryId || categories[0]?.id || '',
      dueDate,
      type,
      notes: notes.trim().slice(0, LIMITS.MAX_EXPENSE_NOTES_LENGTH) || undefined,
      recurringEndMonth,
    }

    const ok = editingExpense
      ? updateExpense(editingExpense.id, payload)
      : addExpense(payload) !== null

    if (ok) {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-modal-title"
        className="animate-sheet-up w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-3xl bg-white dark:bg-[#18181b] border-t sm:border border-black/10 dark:border-[#27272a] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle (mobile) */}
        <div className="sm:hidden w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-4" />

        <div className="flex items-center justify-between mb-5">
          <div>
            <h2
              id="expense-modal-title"
              className="text-xl font-medium tracking-tight-display text-[#09090b] dark:text-white"
            >
              {editingExpense ? t.expenseForm.editTitle : t.expenseForm.newTitle}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {t.expenseForm.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.expenseForm.closeForm}
            className="w-9 h-9 rounded-full bg-[#f7f8fa] dark:bg-[#27272a] flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name + Voice trigger */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                {t.expenseForm.nameLabel}
              </label>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                {name.length}/{LIMITS.MAX_EXPENSE_NAME_LENGTH}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={LIMITS.MAX_EXPENSE_NAME_LENGTH}
                value={name}
                onChange={(e) => {
                  setName(e.target.value.slice(0, LIMITS.MAX_EXPENSE_NAME_LENGTH))
                  setError(null)
                }}
                placeholder={t.expenseForm.namePlaceholder}
                autoFocus
                className="w-full h-12 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/10 dark:border-white/10 px-4 text-sm text-[#09090b] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#09090b] dark:focus:border-[#cfff04] transition-colors"
              />
              <button
                type="button"
                onClick={handleToggleVoice}
                aria-label={isListening ? t.expenseForm.stopVoice : t.expenseForm.fillByVoice}
                title={isListening ? t.expenseForm.stopRecording : t.expenseForm.fillByVoice}
                className={`relative flex items-center justify-center w-12 h-12 rounded-2xl border shrink-0 transition-all cursor-pointer active:scale-95 ${
                  isListening
                    ? 'bg-[#cfff04] border-[#09090b] dark:border-[#cfff04] text-[#09090b] shadow-[0_0_0_4px_rgba(207,255,4,0.22)]'
                    : 'bg-[#f7f8fa] dark:bg-[#27272a] border-black/10 dark:border-white/10 text-zinc-600 dark:text-zinc-200 hover:border-[#09090b] dark:hover:border-[#cfff04] hover:text-[#09090b] dark:hover:text-[#cfff04]'
                }`}
              >
                {isListening ? (
                  <Square className="w-4 h-4 fill-current" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>
            </div>
            {voicePreview && (
              <p className="mt-1.5 px-1 text-[11px] font-medium text-[#7c9902] dark:text-[#cfff04] animate-fade-in">
                {voicePreview}
              </p>
            )}
          </div>

          {/* Amount + Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                {t.expenseForm.amountLabel(settings.currency)}
              </label>
              <div className="flex items-center h-12 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/10 dark:border-white/10 px-4 gap-2 focus-within:border-[#09090b] dark:focus-within:border-[#cfff04] transition-colors">
                <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 select-none shrink-0">
                  {currencySymbol}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={amountRaw}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder={currencyPlaceholder}
                  className="w-full h-full bg-transparent text-sm font-semibold tabular-nums text-[#09090b] dark:text-white placeholder:text-zinc-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                {t.expenseForm.dueDateLabel}
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full h-12 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/10 dark:border-white/10 pl-10 pr-3 text-sm tabular-nums text-[#09090b] dark:text-white focus:outline-none focus:border-[#09090b] dark:focus:border-[#cfff04] transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Type segmented toggle */}
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {t.expenseForm.typeLabel}
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/[0.06] dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setType('variable')}
                className={`flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  type === 'variable'
                    ? 'bg-[#09090b] text-white dark:bg-[#cfff04] dark:text-[#09090b] shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-white'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>{t.expenseForm.variable}</span>
              </button>
              <button
                type="button"
                onClick={() => setType('fixed')}
                className={`flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  type === 'fixed'
                    ? 'bg-[#09090b] text-white dark:bg-[#cfff04] dark:text-[#09090b] shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-white'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>{t.expenseForm.fixedMonthly}</span>
              </button>
            </div>
            {type === 'fixed' && (
              <div className="mt-3 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a]/70 border border-black/[0.06] dark:border-white/[0.06] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                    {t.expenseForm.fixedPeriodLabel}
                  </span>
                  <div className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#18181b] p-0.5 border border-black/[0.06] dark:border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => setPeriodMode('indefinite')}
                      className={`h-7 px-2.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                        periodMode === 'indefinite'
                          ? 'bg-[#09090b] text-white dark:bg-[#cfff04] dark:text-[#09090b]'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-white'
                      }`}
                    >
                      {t.expenseForm.periodIndefinite}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPeriodMode('fixed_term')}
                      className={`h-7 px-2.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                        periodMode === 'fixed_term'
                          ? 'bg-[#09090b] text-white dark:bg-[#cfff04] dark:text-[#09090b]'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-white'
                      }`}
                    >
                      {t.expenseForm.periodFixedTerm}
                    </button>
                  </div>
                </div>

                {periodMode === 'fixed_term' ? (
                  <div className="space-y-2">
                    <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      {t.expenseForm.fixedEndDateLabel}
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        min={dueDate || undefined}
                        value={recurringEndDate}
                        onChange={(e) => {
                          setRecurringEndDate(e.target.value)
                          setError(null)
                        }}
                        className="w-full h-11 rounded-xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-white/10 pl-10 pr-3 text-sm tabular-nums text-[#09090b] dark:text-white focus:outline-none focus:border-[#09090b] dark:focus:border-[#cfff04] transition-colors"
                      />
                    </div>
                    {recurringEndDate && recurringEndDate.length >= 7 && (
                      <p className="text-[11px] text-[#7c9902] dark:text-[#cfff04]">
                        {t.expenseForm.fixedPeriodUntilHint(
                          getMonthLabel(recurringEndDate.slice(0, 7), true, settings.language)
                        )}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#7c9902] dark:text-[#cfff04]">
                    {t.expenseForm.fixedHint}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Category selector */}
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {t.expenseForm.categoryLabel}
            </label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const selected = cat.id === categoryId
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium border transition-all cursor-pointer ${
                      selected
                        ? 'border-[#09090b] dark:border-[#cfff04] bg-[#09090b] dark:bg-[#cfff04] text-white dark:text-[#09090b]'
                        : 'border-black/10 dark:border-white/10 bg-[#f7f8fa] dark:bg-[#27272a] text-zinc-700 dark:text-zinc-300 hover:border-black/30 dark:hover:border-white/30'
                    }`}
                  >
                    <span style={{ color: selected ? 'currentColor' : cat.color }}>
                      <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                    </span>
                    <span>{cat.name}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Optional note */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                {t.expenseForm.notesLabel}{' '}
                <span className="text-zinc-400">{t.expenseForm.optional}</span>
              </label>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                {notes.length}/{LIMITS.MAX_EXPENSE_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              rows={2}
              maxLength={LIMITS.MAX_EXPENSE_NOTES_LENGTH}
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, LIMITS.MAX_EXPENSE_NOTES_LENGTH))}
              placeholder={t.expenseForm.notesPlaceholder}
              className="w-full rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/10 dark:border-white/10 px-4 py-3 text-sm text-[#09090b] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#09090b] dark:focus:border-[#cfff04] transition-colors resize-none"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-12 px-5 rounded-full border border-black/10 dark:border-[#27272a] text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:border-[#09090b] dark:hover:border-white transition-colors cursor-pointer"
            >
              {t.expenseForm.cancel}
            </button>
            <button
              type="submit"
              className="flex-1 h-12 rounded-full bg-[#09090b] hover:bg-[#cfff04] text-white hover:text-[#09090b] dark:bg-[#cfff04] dark:text-[#09090b] dark:hover:bg-white text-sm font-semibold transition-all duration-200 active:scale-[0.99] cursor-pointer"
            >
              {editingExpense ? t.expenseForm.saveChanges : t.expenseForm.addExpense}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
