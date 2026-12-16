import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PartyPopper,
  Plus,
  SlidersHorizontal,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { CategoryIcon } from '../components/CategoryIcon'
import { ExpenseItem } from '../components/ExpenseItem'
import { useFinance } from '../context/FinanceContext'
import type { Expense, ExpenseStatusFilter } from '../types/finance'
import {
  compareMonthKeys,
  formatCurrency,
  formatDueDate,
  getCurrentMonthKey,
  getMonthLabel,
  isExpenseOverdue,
} from '../utils/formatters'

interface MonthScreenProps {
  onOpenMonthPicker: () => void
  onOpenNewExpense: () => void
  onEditExpense: (expense: Expense) => void
}

export function MonthScreen({
  onOpenMonthPicker,
  onOpenNewExpense,
  onEditExpense,
}: MonthScreenProps) {
  const {
    currentMonth,
    currentExpenses,
    categories,
    settings,
    t,
    goToPreviousMonth,
    goToNextMonth,
    toggleExpensePaid,
    duplicateExpense,
    cancelFixedRecurrence,
    deleteExpense,
  } = useFinance()

  const [statusFilter, setStatusFilter] = useState<ExpenseStatusFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  )

  const summary = useMemo(() => {
    let totalPlanned = 0
    let totalPaid = 0
    let totalPending = 0
    let paidCount = 0
    let overdueCount = 0

    for (const exp of currentExpenses) {
      totalPlanned += exp.amount
      if (exp.paid) {
        totalPaid += exp.amount
        paidCount += 1
      } else {
        totalPending += exp.amount
        if (isExpenseOverdue(exp)) overdueCount += 1
      }
    }

    const totalCount = currentExpenses.length
    const pendingCount = totalCount - paidCount
    const progress =
      totalPlanned <= 0
        ? 0
        : totalPaid >= totalPlanned
          ? 100
          : Math.min(99, Math.round((totalPaid / totalPlanned) * 100))

    return {
      totalPlanned,
      totalPaid,
      totalPending,
      paidCount,
      pendingCount,
      overdueCount,
      totalCount,
      progress,
    }
  }, [currentExpenses])

  const filteredExpenses = useMemo(() => {
    return currentExpenses.filter((exp) => {
      if (categoryFilter !== 'all' && exp.categoryId !== categoryFilter) return false
      if (statusFilter === 'paid' && !exp.paid) return false
      if (statusFilter === 'pending' && exp.paid) return false
      if (statusFilter === 'overdue' && !isExpenseOverdue(exp)) return false
      return true
    })
  }, [currentExpenses, categoryFilter, statusFilter])

  const groupedByDate = useMemo(() => {
    const map = new Map<string, Expense[]>()
    for (const exp of filteredExpenses) {
      const list = map.get(exp.dueDate)
      if (list) {
        list.push(exp)
      } else {
        map.set(exp.dueDate, [exp])
      }
    }

    return Array.from(map.entries())
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([dueDate, items]) => ({
        dueDate,
        label: formatDueDate(dueDate, settings.language),
        items,
      }))
  }, [filteredExpenses, settings.language])

  const monthNameOnly = getMonthLabel(currentMonth, false, settings.language)
  const monthFullLabel = getMonthLabel(currentMonth, true, settings.language)
  const allDone = summary.totalCount > 0 && summary.paidCount === summary.totalCount
  const isMonthEnded = compareMonthKeys(currentMonth, getCurrentMonthKey()) < 0
  const showClosedBanner = allDone && isMonthEnded

  return (
    <div className="space-y-5">
      {/* Month Navigator Pill */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={goToPreviousMonth}
          aria-label={t.month.previousMonth}
          className="w-10 h-10 rounded-full bg-[#f7f8fa] dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] flex items-center justify-center text-[#09090b] dark:text-white hover:border-[#09090b] dark:hover:border-[#cfff04] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenMonthPicker}
          className="flex items-center gap-2 h-10 px-4 rounded-full bg-[#f7f8fa] dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] hover:border-[#09090b] dark:hover:border-[#cfff04] transition-colors cursor-pointer"
        >
          <Calendar className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          <span className="text-sm font-medium tracking-tight text-[#09090b] dark:text-white">
            {monthFullLabel}
          </span>
        </button>

        <button
          type="button"
          onClick={goToNextMonth}
          aria-label={t.month.nextMonth}
          className="w-10 h-10 rounded-full bg-[#f7f8fa] dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] flex items-center justify-center text-[#09090b] dark:text-white hover:border-[#09090b] dark:hover:border-[#cfff04] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Editorial Headline (Video-inspired badge + Pierre typography) */}
      <div className="pt-1">
        <h1 className="text-[26px] sm:text-[30px] font-medium leading-[1.12] tracking-tight-display text-[#09090b] dark:text-white">
          {summary.totalCount === 0 ? (
            <>{t.month.startPlanning(monthNameOnly)}</>
          ) : allDone ? (
            <>
              {t.month.allSettledPrefix}{' '}
              <span className="inline-flex items-center rounded-xl bg-[#cfff04] text-[#09090b] px-2.5 py-0.5 font-semibold">
                {monthNameOnly}
              </span>
            </>
          ) : (
            <>
              {t.month.remainingPrefix ? `${t.month.remainingPrefix} ` : ''}
              <span className="inline-flex items-center rounded-xl bg-[#cfff04] text-[#09090b] px-2.5 py-0.5 font-semibold tabular-nums">
                {summary.pendingCount}{' '}
                {summary.pendingCount === 1
                  ? t.month.expenseSingular
                  : t.month.expensePlural}
              </span>{' '}
              {t.month.remainingIn(monthNameOnly)}
            </>
          )}
        </h1>
      </div>

      {/* Obsidian Fintech Summary Card */}
      <section className="rounded-3xl bg-[#09090b] dark:bg-[#18181b] text-white p-5 sm:p-6 border border-black/10 dark:border-[#27272a] shadow-[0_12px_30px_rgba(9,9,11,0.12)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-zinc-400">{t.month.totalPlannedMonth}</p>
            <p className="text-3xl sm:text-[34px] font-bold tracking-tight-display tabular-nums mt-1 text-white">
              {formatCurrency(summary.totalPlanned, settings.currency)}
            </p>
          </div>

          <div className="rounded-full bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-semibold tabular-nums text-[#cfff04]">
            {t.month.percentPaid(summary.progress)}
          </div>
        </div>

        {/* Paid vs Pending split */}
        <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-white/10">
          <div>
            <p className="text-[11px] font-medium text-zinc-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#cfff04]" />
              {t.month.paid}
            </p>
            <p className="text-base sm:text-lg font-semibold tabular-nums mt-0.5 text-white">
              {formatCurrency(summary.totalPaid, settings.currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-zinc-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-zinc-500" />
              {t.month.pending}
            </p>
            <p className="text-base sm:text-lg font-semibold tabular-nums mt-0.5 text-zinc-200">
              {formatCurrency(summary.totalPending, settings.currency)}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-zinc-400 font-medium tabular-nums">
              {t.month.paidOfTotal(summary.paidCount, summary.totalCount)}
            </span>
            {summary.overdueCount > 0 ? (
              <button
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === 'overdue' ? 'all' : 'overdue'))
                }
                className="inline-flex items-center gap-1 text-orange-400 hover:text-orange-300 font-medium cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{t.month.overdueCount(summary.overdueCount)}</span>
              </button>
            ) : (
              <span className="text-zinc-500 font-medium">{t.month.noOverdue}</span>
            )}
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#cfff04] transition-all duration-500 ease-out"
              style={{ width: `${summary.progress}%` }}
            />
          </div>
        </div>
      </section>

      {/* All Done Celebration Banner (only shown after the month has ended) */}
      {showClosedBanner && (
        <div className="animate-fade-in rounded-3xl bg-[#cfff04]/18 dark:bg-[#cfff04]/10 border border-[#7c9902]/25 dark:border-[#cfff04]/25 p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#cfff04] text-[#09090b] flex items-center justify-center shrink-0">
            <PartyPopper className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#09090b] dark:text-white">
              {t.month.monthClosedTitle}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-0.5">
              {t.month.monthClosedDesc(summary.totalCount, monthNameOnly)}
            </p>
          </div>
          <button
            type="button"
            onClick={goToNextMonth}
            className="shrink-0 rounded-full bg-[#09090b] dark:bg-[#cfff04] text-white dark:text-[#09090b] text-xs font-semibold px-3.5 py-2 hover:opacity-90 transition-opacity cursor-pointer"
          >
            {t.month.nextMonthBtn}
          </button>
        </div>
      )}

      {/* Status & Category Filters */}
      {summary.totalCount > 0 && (
        <div className="space-y-2.5">
          {/* Status Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'all', label: t.month.filterAll(summary.totalCount) },
                { id: 'pending', label: t.month.filterPending(summary.pendingCount) },
                { id: 'paid', label: t.month.filterPaid(summary.paidCount) },
                ...(summary.overdueCount > 0
                  ? [{ id: 'overdue', label: t.month.filterOverdue(summary.overdueCount) }]
                  : []),
              ] as Array<{ id: ExpenseStatusFilter; label: string }>
            ).map((tab) => {
              const active = statusFilter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-medium transition-all cursor-pointer tabular-nums ${
                    active
                      ? tab.id === 'overdue'
                        ? 'bg-orange-500 text-white'
                        : 'bg-[#09090b] text-white dark:bg-[#cfff04] dark:text-[#09090b]'
                      : 'bg-[#f7f8fa] dark:bg-[#18181b] text-zinc-600 dark:text-zinc-400 border border-black/[0.08] dark:border-[#27272a] hover:border-black/25 dark:hover:border-zinc-600'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium transition-all cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-zinc-200/90 dark:bg-[#27272a] text-[#09090b] dark:text-white'
                  : 'text-zinc-500 dark:text-zinc-400 hover:bg-[#f7f8fa] dark:hover:bg-[#18181b]'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>{t.month.allCategories}</span>
            </button>
            {categories.map((cat) => {
              const active = categoryFilter === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setCategoryFilter((prev) => (prev === cat.id ? 'all' : cat.id))
                  }
                  className={`shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                    active
                      ? 'border-[#09090b] dark:border-[#cfff04] bg-[#09090b] dark:bg-[#cfff04] text-white dark:text-[#09090b]'
                      : 'border-black/[0.08] dark:border-[#27272a] bg-white dark:bg-[#18181b] text-zinc-600 dark:text-zinc-300 hover:border-black/25'
                  }`}
                >
                  <span style={{ color: active ? 'currentColor' : cat.color }}>
                    <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                  </span>
                  <span>{cat.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Checklist grouped by due date */}
      <div className="space-y-5">
        {groupedByDate.length > 0 ? (
          groupedByDate.map((group) => (
            <section key={group.dueDate} className="space-y-2.5">
              <h2 className="px-1 text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400 tabular-nums">
                {group.label}
              </h2>

              <div className="space-y-2.5">
                {group.items.map((expense) => (
                  <ExpenseItem
                    key={expense.id}
                    expense={expense}
                    category={categoryMap.get(expense.categoryId)}
                    currency={settings.currency}
                    onTogglePaid={toggleExpensePaid}
                    onEdit={onEditExpense}
                    onDuplicate={duplicateExpense}
                    onCancelRecurrence={cancelFixedRecurrence}
                    onDelete={deleteExpense}
                  />
                ))}
              </div>
            </section>
          ))
        ) : summary.totalCount === 0 ? (
          /* Empty Month State */
          <div className="rounded-3xl border border-dashed border-black/15 dark:border-[#27272a] bg-[#f7f8fa]/70 dark:bg-[#18181b]/50 p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#cfff04] text-[#09090b] flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-medium tracking-tight-display text-[#09090b] dark:text-white">
              {t.month.emptyMonthTitle(monthNameOnly)}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs mx-auto leading-relaxed">
              {t.month.emptyMonthDesc}
            </p>
            <button
              type="button"
              onClick={onOpenNewExpense}
              className="mt-5 inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#09090b] hover:bg-[#cfff04] text-white hover:text-[#09090b] dark:bg-[#cfff04] dark:text-[#09090b] dark:hover:bg-white text-xs font-semibold transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.month.addFirstExpense}</span>
            </button>
          </div>
        ) : (
          /* Empty Filter State */
          <div className="rounded-3xl border border-black/10 dark:border-[#27272a] bg-[#f7f8fa]/70 dark:bg-[#18181b]/50 p-7 text-center">
            <p className="text-sm font-medium text-[#09090b] dark:text-white">
              {t.month.emptyFilterTitle}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {t.month.emptyFilterDesc}
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all')
                setCategoryFilter('all')
              }}
              className="mt-4 h-9 px-4 rounded-full border border-black/15 dark:border-[#27272a] text-xs font-medium text-[#09090b] dark:text-white hover:border-[#09090b] dark:hover:border-[#cfff04] transition-colors cursor-pointer"
            >
              {t.month.clearFilters}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
