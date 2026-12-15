import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useFinance } from '../context/FinanceContext'
import {
  buildMonthKey,
  getCurrentMonthKey,
  getShortMonthNameByIndex,
  parseMonthKey,
} from '../utils/formatters'

interface MonthPickerModalProps {
  open: boolean
  onClose: () => void
}

export function MonthPickerModal({ open, onClose }: MonthPickerModalProps) {
  const { currentMonth, monthsData, settings, t, setCurrentMonth } = useFinance()
  const { year: activeYear, month: activeMonth } = parseMonthKey(currentMonth)
  const [displayYear, setDisplayYear] = useState(activeYear)

  useEffect(() => {
    if (open) {
      setDisplayYear(activeYear)
    }
  }, [open, activeYear])

  if (!open) return null

  const todayMonthKey = getCurrentMonthKey()

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-3 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-sm rounded-3xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-medium tracking-tight-display">{t.monthPicker.title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.monthPicker.close}
            className="w-8 h-8 rounded-full bg-[#f7f8fa] dark:bg-[#27272a] flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Year switcher */}
        <div className="flex items-center justify-between rounded-full bg-[#f7f8fa] dark:bg-[#27272a] px-2 py-1.5 mb-4">
          <button
            type="button"
            onClick={() => setDisplayYear((y) => y - 1)}
            aria-label={t.monthPicker.prevYear}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white dark:hover:bg-[#18181b] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold tabular-nums">{displayYear}</span>
          <button
            type="button"
            onClick={() => setDisplayYear((y) => y + 1)}
            aria-label={t.monthPicker.nextYear}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white dark:hover:bg-[#18181b] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 12 months grid */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {Array.from({ length: 12 }, (_, idx) => {
            const m = idx + 1
            const mKey = buildMonthKey(displayYear, m)
            const isSelected = displayYear === activeYear && m === activeMonth
            const isToday = mKey === todayMonthKey
            const hasItems = (monthsData[mKey]?.length ?? 0) > 0

            return (
              <button
                key={mKey}
                type="button"
                onClick={() => {
                  setCurrentMonth(mKey)
                  onClose()
                }}
                className={`relative h-11 rounded-2xl text-sm font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 ${isSelected
                    ? 'bg-[#09090b] text-[#cfff04] dark:bg-[#cfff04] dark:text-[#09090b]'
                    : isToday
                      ? 'bg-[#f7f8fa] dark:bg-[#27272a] border border-[#09090b]/30 dark:border-[#cfff04]/50 text-[#09090b] dark:text-white'
                      : 'bg-[#f7f8fa] dark:bg-[#27272a]/70 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#27272a]'
                  }`}
              >
                <span>{getShortMonthNameByIndex(m, settings.language)}</span>
                {hasItems && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isSelected
                        ? 'bg-[#cfff04] dark:bg-[#09090b]'
                        : 'bg-[#7c9902] dark:bg-[#cfff04]'
                      }`}
                  />
                )}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setCurrentMonth(todayMonthKey)
            onClose()
          }}
          className="w-full py-2.5 rounded-full border border-black/10 dark:border-[#27272a] text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:border-[#09090b] dark:hover:border-white transition-colors cursor-pointer"
        >
          {t.monthPicker.backToCurrentMonth}
        </button>
      </div>
    </div>
  )
}
