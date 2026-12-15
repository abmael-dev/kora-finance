import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Download,
  TrendingUp,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import type { EvolutionRangeMonths } from '../backend/financeApi'
import { CategoryIcon } from '../components/CategoryIcon'
import { ExportModal } from '../components/ExportModal'
import { useFinance } from '../context/FinanceContext'
import type { MonthKey } from '../types/finance'
import {
  compareMonthKeys,
  formatCompactCurrency,
  formatCurrency,
  getCurrentMonthKey,
  getMonthLabel,
  getShortMonthLabel,
  shiftMonthKey,
} from '../utils/formatters'

interface HistoryScreenProps {
  onJumpToMonth: (monthKey: MonthKey) => void
}

interface MonthStat {
  monthKey: MonthKey
  planned: number
  paid: number
  pending: number
  totalCount: number
  paidCount: number
  progress: number
  variationPct: number | null
}

export function HistoryScreen({ onJumpToMonth }: HistoryScreenProps) {
  const { monthsData, currentMonth, categories, settings, t } = useFinance()
  const [selectedChartMonth, setSelectedChartMonth] = useState<MonthKey | null>(null)
  const [evolutionRange, setEvolutionRange] = useState<EvolutionRangeMonths>(6)
  const [monthOffset, setMonthOffset] = useState(0)
  const [dragVisualX, setDragVisualX] = useState(0)
  const [isDraggingChart, setIsDraggingChart] = useState(false)
  const [exportModalOpen, setExportModalOpen] = useState(false)
  const touchStateRef = useRef<{
    startX: number
    startY: number
    lockedAxis: 'x' | 'y' | null
    didSwipe: boolean
  }>({
    startX: 0,
    startY: 0,
    lockedAxis: null,
    didSwipe: false,
  })

  const monthlyStats = useMemo<MonthStat[]>(() => {
    const keys = Object.keys(monthsData)
      .filter((k) => (monthsData[k]?.length ?? 0) > 0)
      .sort(compareMonthKeys)

    return keys.map((monthKey, idx) => {
      const list = monthsData[monthKey] ?? []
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

      const prevPlanned =
        idx > 0
          ? (monthsData[keys[idx - 1]] ?? []).reduce((sum, e) => sum + e.amount, 0)
          : 0

      const variationPct =
        prevPlanned > 0 ? Math.round(((planned - prevPlanned) / prevPlanned) * 100) : null

      return {
        monthKey,
        planned,
        paid,
        pending: planned - paid,
        totalCount: list.length,
        paidCount,
        progress:
          planned <= 0
            ? 0
            : paid >= planned
              ? 100
              : Math.min(99, Math.round((paid / planned) * 100)),
        variationPct,
      }
    })
  }, [monthsData])

  const chartMonths = useMemo<MonthStat[]>(() => {
    const endMonth = shiftMonthKey(getCurrentMonthKey(), monthOffset)
    const statsMap = new Map(monthlyStats.map((m) => [m.monthKey, m]))
    const result: MonthStat[] = []
    for (let i = evolutionRange - 1; i >= 0; i--) {
      const mKey = shiftMonthKey(endMonth, -i)
      const existing = statsMap.get(mKey)
      result.push(
        existing ?? {
          monthKey: mKey,
          planned: 0,
          paid: 0,
          pending: 0,
          totalCount: 0,
          paidCount: 0,
          progress: 0,
          variationPct: null,
        }
      )
    }
    return result
  }, [monthlyStats, evolutionRange, monthOffset])

  const periodRangeLabel = useMemo(() => {
    if (monthOffset === 0) return t.history.lastMonths(evolutionRange)
    const first = chartMonths[0]?.monthKey
    const last = chartMonths[chartMonths.length - 1]?.monthKey
    if (!first || !last) return t.history.lastMonths(evolutionRange)
    return `${getShortMonthLabel(first, true, settings.language)} – ${getShortMonthLabel(last, true, settings.language)}`
  }, [monthOffset, evolutionRange, chartMonths, settings.language, t])

  const handleShiftEvolution = (delta: number) => {
    setMonthOffset((prev) => {
      const nextOffset = prev + delta
      const nextEndMonth = shiftMonthKey(getCurrentMonthKey(), nextOffset)
      setSelectedChartMonth(nextEndMonth)
      return nextOffset
    })
  }

  const handleResetEvolution = () => {
    setMonthOffset(0)
    setSelectedChartMonth(null)
  }

  const SWIPE_STEP_PX = 48

  const handleChartTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0]
    if (!touch) return
    touchStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lockedAxis: null,
      didSwipe: false,
    }
    setIsDraggingChart(true)
  }

  const handleChartTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0]
    if (!touch) return
    const state = touchStateRef.current
    const dx = touch.clientX - state.startX
    const dy = touch.clientY - state.startY

    if (!state.lockedAxis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      state.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
    }

    if (state.lockedAxis !== 'x') return

    // Continuous finger drag: every SWIPE_STEP_PX shifts 1 month
    if (Math.abs(dx) >= SWIPE_STEP_PX) {
      const steps = Math.trunc(dx / SWIPE_STEP_PX)
      // Dragging left (dx < 0) moves forward to next month (+1); dragging right moves backward (-1)
      handleShiftEvolution(-steps)
      state.startX += steps * SWIPE_STEP_PX
      state.didSwipe = true
      const remainder = touch.clientX - state.startX
      setDragVisualX(Math.max(-24, Math.min(24, remainder * 0.45)))
    } else {
      if (Math.abs(dx) > 10) {
        state.didSwipe = true
      }
      setDragVisualX(Math.max(-24, Math.min(24, dx * 0.45)))
    }
  }

  const handleChartTouchEnd = () => {
    setIsDraggingChart(false)
    setDragVisualX(0)
    touchStateRef.current.lockedAxis = null
  }

  const maxVal = useMemo(
    () => Math.max(...chartMonths.map((m) => m.planned), 1),
    [chartMonths]
  )

  const activeStat = useMemo(() => {
    if (selectedChartMonth) {
      const found = chartMonths.find((m) => m.monthKey === selectedChartMonth)
      if (found) return found
    }
    return (
      chartMonths.find((m) => m.monthKey === currentMonth) ??
      chartMonths[chartMonths.length - 1] ??
      null
    )
  }, [chartMonths, selectedChartMonth, currentMonth])

  const avgMonthly = useMemo(() => {
    const withData = chartMonths.filter((m) => m.planned > 0)
    if (withData.length === 0) return 0
    const sum = withData.reduce((acc, m) => acc + m.planned, 0)
    return sum / withData.length
  }, [chartMonths])

  const periodComparisonMonths = useMemo(
    () => chartMonths.filter((m) => m.totalCount > 0).reverse(),
    [chartMonths]
  )

  // Category breakdown for the selected/active month
  const categoryBreakdown = useMemo(() => {
    if (!activeStat) return []
    const list = monthsData[activeStat.monthKey] ?? []
    const totals = new Map<string, number>()
    for (const e of list) {
      totals.set(e.categoryId, (totals.get(e.categoryId) ?? 0) + e.amount)
    }
    return categories
      .map((cat) => ({
        category: cat,
        total: totals.get(cat.id) ?? 0,
        share: activeStat.planned > 0 ? ((totals.get(cat.id) ?? 0) / activeStat.planned) * 100 : 0,
      }))
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total)
  }, [activeStat, monthsData, categories])

  if (monthlyStats.length === 0) {
    return (
      <div className="space-y-4">
        <header>
          <h1 className="text-[28px] font-medium tracking-tight-display text-[#09090b] dark:text-white">
            {t.history.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {t.history.emptySubtitle}
          </p>
        </header>

        <div className="rounded-3xl border border-dashed border-black/15 dark:border-[#27272a] bg-[#f7f8fa]/70 dark:bg-[#18181b]/50 p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/10 dark:border-white/10 flex items-center justify-center mx-auto mb-3 text-zinc-500">
            <BarChart3 className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-[#09090b] dark:text-white">
            {t.history.emptyTitle}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {t.history.emptyDesc}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-medium tracking-tight-display text-[#09090b] dark:text-white">
            {t.history.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {t.history.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExportModalOpen(true)}
          aria-label={t.history.openExport}
          className="shrink-0 mt-1 inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-[#09090b] hover:bg-[#cfff04] text-white hover:text-[#09090b] dark:bg-[#18181b] dark:text-white dark:border dark:border-[#27272a] dark:hover:border-[#cfff04] dark:hover:text-[#cfff04] text-xs font-semibold transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{t.history.exportBtn}</span>
        </button>
      </header>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#f7f8fa] dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-4">
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {t.history.monthlyAvg}
          </p>
          <p className="text-lg sm:text-xl font-bold tabular-nums tracking-tight mt-1 text-[#09090b] dark:text-white">
            {formatCurrency(avgMonthly, settings.currency)}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">{periodRangeLabel}</p>
        </div>

        <div className="rounded-2xl bg-[#f7f8fa] dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-4">
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {t.history.selectedMonth}
          </p>
          <p className="text-lg sm:text-xl font-bold tabular-nums tracking-tight mt-1 text-[#09090b] dark:text-white">
            {activeStat ? formatCurrency(activeStat.planned, settings.currency) : '—'}
          </p>
          <p className="text-[11px] text-[#7c9902] dark:text-[#cfff04] font-medium mt-0.5">
            {activeStat
              ? t.history.selectedMonthMeta(
                  getMonthLabel(activeStat.monthKey, false, settings.language),
                  activeStat.progress
                )
              : ''}
          </p>
        </div>
      </div>

      {/* Interactive Monthly Evolution Chart (Obsidian Showcase) */}
      <section className="rounded-3xl bg-[#09090b] dark:bg-[#18181b] text-white p-5 border border-black/10 dark:border-[#27272a]">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div>
            <p className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#cfff04]" />
              {t.history.monthlyEvolution}
            </p>
            <p className="text-sm font-semibold mt-0.5">
              {activeStat ? getMonthLabel(activeStat.monthKey, true, settings.language) : ''}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-white/20" />
              {t.history.planned}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#cfff04]" />
              {t.history.paid}
            </span>
          </div>
        </div>

        {/* Period Filter (3M / 6M / 12M) + Month Navigation Arrows */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] p-1">
            {([3, 6, 12] as EvolutionRangeMonths[]).map((months) => {
              const active = evolutionRange === months
              return (
                <button
                  key={months}
                  type="button"
                  onClick={() => setEvolutionRange(months)}
                  className={`h-7 px-3 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#cfff04] text-[#09090b]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t.history.monthsLabel(months)}
                </button>
              )
            })}
          </div>

          <div className="inline-flex items-center gap-1">
            {monthOffset !== 0 && (
              <button
                type="button"
                onClick={handleResetEvolution}
                className="h-8 px-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-medium text-zinc-300 hover:text-[#cfff04] transition-colors cursor-pointer"
              >
                {t.history.backToCurrentPeriod}
              </button>
            )}
            {/* Arrows shown on desktop/mouse devices; touch devices drag the chart directly */}
            <button
              type="button"
              onClick={() => handleShiftEvolution(-1)}
              aria-label={t.history.prevPeriod}
              className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline-flex w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 items-center justify-center text-zinc-300 hover:text-[#cfff04] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleShiftEvolution(1)}
              aria-label={t.history.nextPeriod}
              className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline-flex w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 items-center justify-center text-zinc-300 hover:text-[#cfff04] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bar chart (supports finger drag on mobile/tablet) */}
        <div
          className="overflow-hidden touch-pan-y select-none"
          onTouchStart={handleChartTouchStart}
          onTouchMove={handleChartTouchMove}
          onTouchEnd={handleChartTouchEnd}
          onTouchCancel={handleChartTouchEnd}
        >
          <div
            className={`grid items-end h-44 pt-4 ${evolutionRange === 12 ? 'gap-1' : 'gap-2'} ${
              isDraggingChart ? '' : 'transition-transform duration-200 ease-out'
            }`}
            style={{
              gridTemplateColumns: `repeat(${chartMonths.length}, minmax(0px, 1fr))`,
              transform: `translateX(${dragVisualX}px)`,
            }}
          >
            {chartMonths.map((item) => {
              const isSelected = activeStat?.monthKey === item.monthKey
              const plannedHeight =
                item.planned > 0 ? Math.max(10, Math.round((item.planned / maxVal) * 100)) : 4
              const paidHeight = item.planned > 0 ? Math.round((item.paid / maxVal) * 100) : 0

              return (
                <button
                  key={item.monthKey}
                  type="button"
                  onClick={() => {
                    if (touchStateRef.current.didSwipe) {
                      touchStateRef.current.didSwipe = false
                      return
                    }
                    setSelectedChartMonth(item.monthKey)
                  }}
                  className="group flex flex-col items-center h-full justify-end gap-2 cursor-pointer focus:outline-none min-w-0"
                >
                  <span
                    className={`${
                      evolutionRange === 12 ? 'text-[9px]' : 'text-[10px]'
                    } font-medium tabular-nums transition-colors truncate max-w-full ${
                      isSelected ? 'text-[#cfff04]' : 'text-zinc-500 group-hover:text-zinc-300'
                    }`}
                  >
                    {item.planned > 0
                      ? formatCompactCurrency(item.planned, settings.currency, settings.language)
                      : '—'}
                  </span>

                  <div className="relative w-full max-w-[40px] h-28 flex items-end justify-center">
                    {/* Planned bar (background) */}
                    <div
                      className={`relative w-full rounded-xl overflow-hidden transition-all duration-300 ${
                        isSelected
                          ? 'bg-white/22 ring-1 ring-[#cfff04]/70'
                          : 'bg-white/10 group-hover:bg-white/16'
                      }`}
                      style={{ height: `${plannedHeight}%` }}
                    >
                      {/* Paid overlay bar */}
                      <div
                        className={`absolute bottom-0 left-0 right-0 rounded-xl transition-all duration-500 ${
                          isSelected ? 'bg-[#cfff04]' : 'bg-[#cfff04]/70 group-hover:bg-[#cfff04]/90'
                        }`}
                        style={{
                          height: `${item.planned > 0 ? Math.round((paidHeight / plannedHeight) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  <span
                    className={`${
                      evolutionRange === 12 ? 'text-[9px]' : 'text-[11px]'
                    } font-medium transition-colors ${
                      isSelected ? 'text-white' : 'text-zinc-500 group-hover:text-zinc-300'
                    }`}
                  >
                    {getShortMonthLabel(item.monthKey, false, settings.language)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Touch-only swipe hint */}
        <p className="mt-3 text-center text-[10px] text-zinc-500 [@media(hover:hover)_and_(pointer:fine)]:hidden">
          {t.history.swipeHint}
        </p>
      </section>

      {/* Category Breakdown for Active Month */}
      {categoryBreakdown.length > 0 && activeStat && (
        <section className="rounded-3xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-5">
          <h2 className="text-sm font-semibold text-[#09090b] dark:text-white mb-3.5">
            {t.history.whereMoneyWent(
              getMonthLabel(activeStat.monthKey, false, settings.language)
            )}
          </h2>
          <div className="space-y-3">
            {categoryBreakdown.slice(0, 5).map(({ category, total, share }) => (
              <div key={category.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-[#09090b] dark:text-zinc-100">
                    <span
                      className="inline-flex items-center justify-center shrink-0"
                      style={{ color: category.color }}
                    >
                      <CategoryIcon name={category.icon} className="w-4 h-4" />
                    </span>
                    <span>{category.name}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-[#09090b] dark:text-white">
                    {formatCurrency(total, settings.currency)}{' '}
                    <span className="text-zinc-400 font-normal">({Math.round(share)}%)</span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#f7f8fa] dark:bg-[#27272a] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${share}%`, backgroundColor: category.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Month-by-Month Comparison List (respects 3M / 6M / 12M filter & arrow navigation) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-[#09090b] dark:text-white">
            {t.history.comparisonByMonth}
          </h2>
          <span className="text-[11px] text-zinc-400 dark:text-zinc-500">{periodRangeLabel}</span>
        </div>
        {periodComparisonMonths.map((stat) => {
          const isCurrent = stat.monthKey === currentMonth
          return (
            <button
              key={stat.monthKey}
              type="button"
              onClick={() => onJumpToMonth(stat.monthKey)}
              className="w-full text-left rounded-2xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] hover:border-[#09090b] dark:hover:border-[#cfff04] p-4 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#09090b] dark:text-white">
                      {getMonthLabel(stat.monthKey, true, settings.language)}
                    </p>
                    {isCurrent && (
                      <span className="rounded-full bg-[#cfff04] text-[#09090b] text-[10px] font-semibold px-2 py-0.5">
                        {t.history.currentBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                    {t.history.paidSummary(stat.paidCount, stat.totalCount, stat.progress)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="text-sm font-bold tabular-nums text-[#09090b] dark:text-white">
                      {formatCurrency(stat.planned, settings.currency)}
                    </p>
                    {stat.variationPct !== null && (
                      <p
                        className={`inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums ${
                          stat.variationPct <= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-orange-600 dark:text-orange-400'
                        }`}
                      >
                        {stat.variationPct <= 0 ? (
                          <ArrowDownRight className="w-3 h-3" />
                        ) : (
                          <ArrowUpRight className="w-3 h-3" />
                        )}
                        {stat.variationPct > 0 ? `+${stat.variationPct}%` : `${stat.variationPct}%`}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              <div className="mt-3 h-1.5 w-full rounded-full bg-[#f7f8fa] dark:bg-[#27272a] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#09090b] dark:bg-[#cfff04] transition-all"
                  style={{ width: `${stat.progress}%` }}
                />
              </div>
            </button>
          )
        })}
      </section>

      {activeStat && (
        <ExportModal
          open={exportModalOpen}
          initialMonth={activeStat.monthKey}
          availableMonths={monthlyStats.map((m) => m.monthKey)}
          initialEvolutionRange={evolutionRange}
          onClose={() => setExportModalOpen(false)}
        />
      )}
    </div>
  )
}
