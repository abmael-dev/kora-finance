import { Calendar, Repeat, Sparkles, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useFinance, type ExpenseInput } from '../context/FinanceContext'
import type { Expense, ExpenseType } from '../types/finance'
import {
  clampDayToMonth,
  formatCurrency,
  parseCurrencyInput,
  parseMonthKey,
} from '../utils/formatters'
import { CategoryIcon } from './CategoryIcon'

interface ExpenseFormModalProps {
  open: boolean
  editingExpense: Expense | null
  onClose: () => void
}

export function ExpenseFormModal({ open, editingExpense, onClose }: ExpenseFormModalProps) {
  const { currentMonth, categories, settings, addExpense, updateExpense } = useFinance()

  const [name, setName] = useState('')
  const [amountRaw, setAmountRaw] = useState('')
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '')
  const [dueDate, setDueDate] = useState('')
  const [type, setType] = useState<ExpenseType>('variable')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)

    if (editingExpense) {
      setName(editingExpense.name)
      setAmountRaw(
        editingExpense.amount.toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      )
      setCategoryId(editingExpense.categoryId)
      setDueDate(editingExpense.dueDate)
      setType(editingExpense.type)
      setNotes(editingExpense.notes ?? '')
    } else {
      const { year, month } = parseMonthKey(currentMonth)
      const todayDay = new Date().getDate()
      setName('')
      setAmountRaw('')
      setCategoryId(categories[0]?.id ?? '')
      setDueDate(clampDayToMonth(year, month, todayDay))
      setType('variable')
      setNotes('')
    }
  }, [open, editingExpense, currentMonth, categories])

  if (!open) return null

  const parsedAmount = parseCurrencyInput(amountRaw)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Digite o nome do gasto.')
      return
    }
    if (parsedAmount <= 0) {
      setError('Informe um valor maior que zero.')
      return
    }
    if (!dueDate) {
      setError('Selecione a data de vencimento.')
      return
    }

    const payload: ExpenseInput = {
      name: name.trim(),
      amount: Number(parsedAmount.toFixed(2)),
      categoryId: categoryId || categories[0]?.id || '',
      dueDate,
      type,
      notes: notes.trim() || undefined,
    }

    if (editingExpense) {
      updateExpense(editingExpense.id, payload)
    } else {
      addExpense(payload)
    }
    onClose()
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
              {editingExpense ? 'Editar gasto' : 'Novo gasto'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Anote e acompanhe como uma tarefa do seu mês.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário"
            className="w-9 h-9 rounded-full bg-[#f7f8fa] dark:bg-[#27272a] flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Nome do gasto
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setError(null)
              }}
              placeholder="Ex.: Aluguel, Supermercado, Internet..."
              autoFocus
              className="w-full h-12 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/10 dark:border-white/10 px-4 text-sm text-[#09090b] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#09090b] dark:focus:border-[#cfff04] transition-colors"
            />
          </div>

          {/* Amount + Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Valor ({settings.currency})
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  value={amountRaw}
                  onChange={(e) => {
                    setAmountRaw(e.target.value)
                    setError(null)
                  }}
                  placeholder="0,00"
                  className="w-full h-12 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/10 dark:border-white/10 px-4 text-sm font-semibold tabular-nums text-[#09090b] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#09090b] dark:focus:border-[#cfff04] transition-colors"
                />
                {parsedAmount > 0 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums pointer-events-none">
                    {formatCurrency(parsedAmount, settings.currency)}
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Vencimento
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
              Tipo de gasto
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
                <Sparkles className="w-3.5 h-3.5" />
                <span>Variável</span>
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
                <span>Fixo mensal</span>
              </button>
            </div>
            {type === 'fixed' && (
              <p className="text-[11px] text-[#7c9902] dark:text-[#cfff04] mt-1.5 px-1">
                Gastos fixos aparecem automaticamente como pendentes nos meses seguintes.
              </p>
            )}
          </div>

          {/* Category selector */}
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Categoria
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
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: selected ? 'currentColor' : cat.color,
                      }}
                    />
                    <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                    <span>{cat.name}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Optional note */}
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Observação <span className="text-zinc-400">(opcional)</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Boleto no e-mail, débito automático, parcela 2/6..."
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
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 h-12 rounded-full bg-[#09090b] hover:bg-[#cfff04] text-white hover:text-[#09090b] dark:bg-[#cfff04] dark:text-[#09090b] dark:hover:bg-white text-sm font-semibold transition-all duration-200 active:scale-[0.99] cursor-pointer"
            >
              {editingExpense ? 'Salvar alterações' : 'Adicionar gasto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
