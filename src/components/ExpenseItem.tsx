import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  MoreHorizontal,
  Pencil,
  Repeat,
  StickyNote,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Category, CurrencyCode, Expense } from '../types/finance'
import {
  formatCurrency,
  formatDueDate,
  getDaysOverdue,
  isExpenseOverdue,
} from '../utils/formatters'
import { CategoryIcon } from './CategoryIcon'

interface ExpenseItemProps {
  expense: Expense
  category?: Category
  currency: CurrencyCode
  onTogglePaid: (id: string) => void
  onEdit: (expense: Expense) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

export function ExpenseItem({
  expense,
  category,
  currency,
  onTogglePaid,
  onEdit,
  onDuplicate,
  onDelete,
}: ExpenseItemProps) {
  const [justChecked, setJustChecked] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const overdue = isExpenseOverdue(expense)
  const daysOverdue = overdue ? getDaysOverdue(expense.dueDate) : 0

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [menuOpen])

  const handleToggle = () => {
    if (!expense.paid) {
      setJustChecked(true)
      window.setTimeout(() => setJustChecked(false), 550)
    }
    onTogglePaid(expense.id)
  }

  const catColor = category?.color ?? '#71717a'

  return (
    <div
      className={`group relative rounded-2xl border transition-all duration-200 ${
        expense.paid
          ? 'bg-[#f7f8fa]/80 dark:bg-[#18181b]/55 border-black/[0.06] dark:border-[#27272a]/70 opacity-70'
          : overdue
            ? 'bg-white dark:bg-[#18181b] border-orange-500/40 dark:border-orange-500/40 shadow-[0_2px_12px_rgba(249,115,22,0.08)]'
            : 'bg-white dark:bg-[#18181b] border-black/10 dark:border-[#27272a] hover:border-black/25 dark:hover:border-zinc-600 shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
      }`}
    >
      <div className="flex items-start gap-3 p-3.5 sm:p-4">
        {/* Tactile 44px touch target checkbox */}
        <button
          type="button"
          onClick={handleToggle}
          aria-label={
            expense.paid
              ? `Marcar ${expense.name} como pendente`
              : `Marcar ${expense.name} como pago`
          }
          className="relative -ml-1.5 -mt-1 flex items-center justify-center w-11 h-11 rounded-full shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cfff04]"
        >
          {justChecked && (
            <span className="animate-check-ring absolute inset-2 rounded-full border-2 border-[#cfff04] pointer-events-none" />
          )}
          <span
            className={`flex items-center justify-center w-6 h-6 rounded-full border-[1.75px] transition-all duration-200 ${
              expense.paid
                ? 'bg-[#cfff04] border-[#09090b] dark:border-[#cfff04] text-[#09090b]'
                : overdue
                  ? 'border-orange-500 bg-orange-500/5 hover:bg-orange-500/15'
                  : 'border-zinc-300 dark:border-zinc-600 hover:border-[#09090b] dark:hover:border-[#cfff04]'
            } ${justChecked ? 'animate-check-pop' : ''}`}
          >
            {expense.paid && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
          </span>
        </button>

        {/* Main content */}
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p
                className={`text-[15px] font-medium leading-snug truncate transition-all ${
                  expense.paid
                    ? 'line-through text-zinc-400 dark:text-zinc-500'
                    : 'text-[#09090b] dark:text-zinc-50'
                }`}
              >
                {expense.name}
              </p>

              {/* Metadata row */}
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {/* Category pill */}
                {category && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: `${catColor}1c`,
                      color: catColor,
                    }}
                  >
                    <CategoryIcon name={category.icon} className="w-3 h-3" />
                    <span>{category.name}</span>
                  </span>
                )}

                {/* Due date */}
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                    overdue
                      ? 'bg-orange-500/12 text-orange-600 dark:text-orange-400'
                      : 'bg-[#f7f8fa] dark:bg-[#27272a] text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {overdue ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    <Calendar className="w-3 h-3" />
                  )}
                  <span>
                    {overdue
                      ? `Atrasado · ${daysOverdue}d`
                      : `Vence ${formatDueDate(expense.dueDate)}`}
                  </span>
                </span>

                {/* Fixed badge */}
                {expense.type === 'fixed' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f7f8fa] dark:bg-[#27272a] px-2 py-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    <Repeat className="w-2.5 h-2.5" />
                    <span>Fixo</span>
                  </span>
                )}
              </div>

              {/* Optional note */}
              {expense.notes && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1">
                  <StickyNote className="w-3 h-3 shrink-0 opacity-70" />
                  <span className="truncate">{expense.notes}</span>
                </p>
              )}
            </div>

            {/* Right: Amount + Menu */}
            <div className="flex items-start gap-1 shrink-0">
              <div className="text-right">
                <p
                  className={`text-[15px] font-semibold tabular-nums tracking-tight ${
                    expense.paid
                      ? 'line-through text-zinc-400 dark:text-zinc-500'
                      : overdue
                        ? 'text-orange-600 dark:text-orange-400'
                        : 'text-[#09090b] dark:text-white'
                  }`}
                >
                  {formatCurrency(expense.amount, currency)}
                </p>
                <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mt-0.5">
                  {expense.paid ? 'Pago' : overdue ? 'Vencido' : 'Pendente'}
                </p>
              </div>

              {/* Action menu trigger */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-label={`Ações para ${expense.name}`}
                  className="w-8 h-8 -mr-1.5 rounded-full flex items-center justify-center text-zinc-400 hover:text-[#09090b] dark:hover:text-white hover:bg-[#f7f8fa] dark:hover:bg-[#27272a] transition-colors cursor-pointer"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {menuOpen && (
                  <div className="animate-fade-in absolute right-0 top-9 z-30 w-40 rounded-2xl bg-white dark:bg-[#27272a] border border-black/10 dark:border-white/10 shadow-[0_12px_28px_rgba(0,0,0,0.16)] p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onEdit(expense)
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-[#f7f8fa] dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onDuplicate(expense.id)
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-[#f7f8fa] dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Duplicar
                    </button>
                    <div className="my-1 h-px bg-black/5 dark:bg-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onDelete(expense.id)
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
