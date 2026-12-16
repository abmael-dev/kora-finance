import {
  Ban,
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
import { useFinance } from '../context/FinanceContext'
import type { Category, CurrencyCode, Expense } from '../types/finance'
import {
  formatCurrency,
  formatDueDate,
  getDaysOverdue,
  getShortMonthLabel,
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
  onCancelRecurrence?: (id: string) => void
  onDelete: (id: string) => void
}

export function ExpenseItem({
  expense,
  category,
  currency,
  onTogglePaid,
  onEdit,
  onDuplicate,
  onCancelRecurrence,
  onDelete,
}: ExpenseItemProps) {
  const { settings, t } = useFinance()
  const [justChecked, setJustChecked] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openUpward, setOpenUpward] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const overdue = isExpenseOverdue(expense)
  const daysOverdue = overdue ? getDaysOverdue(expense.dueDate) : 0

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handleOutside)
    return () => document.removeEventListener('pointerdown', handleOutside)
  }, [menuOpen])

  const handleToggle = () => {
    if (!expense.paid) {
      setJustChecked(true)
      window.setTimeout(() => setJustChecked(false), 550)
    }
    onTogglePaid(expense.id)
  }

  const handleToggleMenu = () => {
    if (!menuOpen && menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      setOpenUpward(spaceBelow < 250)
    }
    setMenuOpen((o) => !o)
  }

  const catColor = category?.color ?? '#71717a'
  const canCancelRecurrence =
    expense.type === 'fixed' &&
    (!expense.recurringEndMonth || expense.recurringEndMonth > expense.monthKey)

  return (
    <div
      className={`group relative rounded-2xl border transition-all duration-200 ${menuOpen ? 'z-50' : ''
        } ${expense.paid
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
              ? t.expenseItem.markAsPending(expense.name)
              : t.expenseItem.markAsPaid(expense.name)
          }
          className="relative -ml-1.5 -mt-1 flex items-center justify-center w-11 h-11 rounded-full shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cfff04]"
        >
          {justChecked && (
            <span className="animate-check-ring absolute inset-2 rounded-full border-2 border-[#cfff04] pointer-events-none" />
          )}
          <span
            className={`flex items-center justify-center w-6 h-6 rounded-full border-[1.75px] transition-all duration-200 ${expense.paid
                ? 'bg-[#cfff04] border-[#09090b] dark:border-[#cfff04] text-[#09090b]'
                : overdue
                  ? 'border-orange-500 bg-orange-500/5 hover:bg-orange-500/15'
                  : 'border-zinc-300 dark:border-zinc-600 hover:border-[#09090b] dark:hover:border-[#cfff04]'
              } ${justChecked ? 'animate-check-pop' : ''}`}
          >
            {expense.paid && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
          </span>
        </button>

        {/* Main content + Menu */}
        <div className="min-w-0 flex-1 pt-0.5 flex items-start gap-1">
          <div
            role="button"
            tabIndex={0}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setExpanded((v) => !v)
              }
            }}
            className="min-w-0 flex-1 cursor-pointer select-none focus:outline-none"
          >
            {/* Row 1: Name + Amount */}
            <div className="flex items-start justify-between gap-2">
              <p
                className={`text-[17px] font-semibold leading-snug tracking-tight break-words min-w-0 transition-all ${expense.paid
                    ? 'line-through text-zinc-400 dark:text-zinc-500'
                    : 'text-[#09090b] dark:text-zinc-50'
                  }`}
              >
                {expense.name}
              </p>

              <p
                className={`text-[15px] font-semibold leading-snug tracking-tight tabular-nums shrink-0 ${expense.paid
                    ? 'line-through text-zinc-400 dark:text-zinc-500'
                    : overdue
                      ? 'text-orange-600 dark:text-orange-400'
                      : 'text-[#09090b] dark:text-white'
                  }`}
              >
                {formatCurrency(expense.amount, currency)}
              </p>
            </div>

            {/* Row 2: Category + Fixed + Status label (clean, no pill backgrounds) */}
            <div className="flex items-center justify-between gap-2 mt-1">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                {category && (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] leading-none font-medium"
                    style={{ color: catColor }}
                  >
                    <CategoryIcon name={category.icon} className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{category.name}</span>
                  </span>
                )}

                {expense.type === 'fixed' && (
                  <span className="inline-flex items-center gap-1 text-[10px] leading-none font-medium text-zinc-500 dark:text-zinc-400">
                    <Repeat className="w-2.5 h-2.5 shrink-0" />
                    <span>
                      {expense.recurringEndMonth
                        ? `${t.expenseItem.fixed} · ${t.expenseItem.untilMonth(
                            getShortMonthLabel(expense.recurringEndMonth, true, settings.language)
                          )}`
                        : t.expenseItem.fixed}
                    </span>
                  </span>
                )}
              </div>

              <p className="text-[10px] leading-none font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 shrink-0">
                {expense.paid
                  ? t.expenseItem.statusPaid
                  : overdue
                    ? t.expenseItem.statusOverdue
                    : t.expenseItem.statusPending}
              </p>
            </div>

            {/* Optional note preview (hidden when expanded to avoid duplication) */}
            {expense.notes && !expanded && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1">
                <StickyNote className="w-3 h-3 shrink-0 opacity-70" />
                <span className="truncate">{expense.notes}</span>
              </p>
            )}
          </div>

          {/* Action menu trigger */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={handleToggleMenu}
              aria-label={t.expenseItem.actionsFor(expense.name)}
              className="w-8 h-8 -mr-1.5 rounded-full flex items-center justify-center text-zinc-400 hover:text-[#09090b] dark:hover:text-white hover:bg-[#f7f8fa] dark:hover:bg-[#27272a] transition-colors cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div
                className={`animate-fade-in absolute right-0 z-50 w-48 rounded-2xl bg-white dark:bg-[#27272a] border border-black/10 dark:border-white/10 shadow-[0_12px_28px_rgba(0,0,0,0.16)] p-1.5 ${openUpward ? 'bottom-9' : 'top-9'
                  }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onEdit(expense)
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-[#f7f8fa] dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {t.expenseItem.edit}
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
                  {t.expenseItem.duplicate}
                </button>
                {canCancelRecurrence && onCancelRecurrence && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      onCancelRecurrence(expense.id)
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.expenseItem.cancelRecurrence}</span>
                  </button>
                )}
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
                  {t.expenseItem.delete}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Read-only expanded details panel */}
      {expanded && (
        <div className="animate-fade-in px-4 pb-3.5 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.06] space-y-2.5">
          {expense.notes && (
            <div className="rounded-xl bg-[#f7f8fa] dark:bg-[#27272a]/70 px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-0.5">
                {t.expenseItem.notes}
              </p>
              <p className="text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed break-words">
                {expense.notes}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="w-3 h-3 opacity-70" />
              <span>
                {t.expenseItem.dueDate}:{' '}
                <strong className="font-medium text-zinc-700 dark:text-zinc-200">
                  {formatDueDate(expense.dueDate, settings.language)}
                </strong>
                {overdue && (
                  <span className="text-orange-500 dark:text-orange-400">
                    {' '}
                    · {t.expenseItem.daysOverdue(daysOverdue)}
                  </span>
                )}
              </span>
            </span>

            <span>
              {t.expenseItem.type}:{' '}
              <strong className="font-medium text-zinc-700 dark:text-zinc-200">
                {expense.type === 'fixed'
                  ? expense.recurringEndMonth
                    ? `${t.expenseItem.typeFixed} (${t.expenseItem.untilMonth(
                        getShortMonthLabel(expense.recurringEndMonth, true, settings.language)
                      )})`
                    : t.expenseItem.typeFixed
                  : t.expenseItem.typeVariable}
              </strong>
            </span>

            {expense.paid && expense.paidAt && (
              <span className="tabular-nums">
                {t.expenseItem.paidOn}:{' '}
                <strong className="font-medium text-zinc-700 dark:text-zinc-200">
                  {formatDueDate(expense.paidAt.slice(0, 10), settings.language)}
                </strong>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
