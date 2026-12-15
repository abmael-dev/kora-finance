import { BarChart3, CheckSquare, Plus, Settings, Tags } from 'lucide-react'
import { useFinance } from '../context/FinanceContext'
import type { ScreenTab } from '../types/finance'

interface BottomNavProps {
  activeTab: ScreenTab
  onSelectTab: (tab: ScreenTab) => void
  onOpenNewExpense: () => void
}

export function BottomNav({ activeTab, onSelectTab, onOpenNewExpense }: BottomNavProps) {
  const { t } = useFinance()
  const navBtn = (tab: ScreenTab, label: string, Icon: typeof CheckSquare) => {
    const active = activeTab === tab
    return (
      <button
        type="button"
        onClick={() => onSelectTab(tab)}
        className={`flex flex-col items-center justify-center gap-1 min-w-[58px] py-1.5 px-2 rounded-full transition-colors cursor-pointer ${
          active
            ? 'text-[#09090b] dark:text-[#cfff04]'
            : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
        }`}
        aria-current={active ? 'page' : undefined}
      >
        <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2.2 : 1.75} />
        <span className={`text-[11px] leading-none ${active ? 'font-semibold' : 'font-medium'}`}>
          {label}
        </span>
      </button>
    )
  }

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md">
      <nav
        aria-label={t.nav.mainNavigation}
        className="flex items-center justify-between rounded-full bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-md border border-black/10 dark:border-[#27272a] shadow-[0_10px_30px_rgba(9,9,11,0.10)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)] px-3 py-2"
      >
        {navBtn('month', t.nav.month, CheckSquare)}
        {navBtn('history', t.nav.history, BarChart3)}

        {/* Prominent floating + CTA button */}
        <button
          type="button"
          onClick={onOpenNewExpense}
          aria-label={t.nav.newExpense}
          title={t.nav.newExpense}
          className="group -my-3 mx-1 flex items-center justify-center gap-1.5 h-13 px-4 rounded-full bg-[#cfff04] hover:bg-[#09090b] dark:hover:bg-white text-[#09090b] hover:text-[#cfff04] dark:hover:text-[#09090b] shadow-[0_8px_20px_rgba(207,255,4,0.38)] hover:shadow-[0_8px_20px_rgba(9,9,11,0.25)] border border-black/10 transition-all duration-200 active:scale-95 cursor-pointer"
        >
          <Plus className="w-5 h-5 transition-transform duration-200 group-hover:rotate-90" strokeWidth={2.5} />
          <span className="text-xs font-semibold tracking-tight hidden xs:inline sm:inline">
            {t.nav.newShort}
          </span>
        </button>

        {navBtn('categories', t.nav.categories, Tags)}
        {navBtn('settings', t.nav.settings, Settings)}
      </nav>
    </div>
  )
}
