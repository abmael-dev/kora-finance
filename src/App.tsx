import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { BottomNav } from './components/BottomNav'
import { ExpenseFormModal } from './components/ExpenseFormModal'
import { KoraLogo } from './components/KoraLogo'
import { MonthPickerModal } from './components/MonthPickerModal'
import { ToastContainer } from './components/ToastContainer'
import { FinanceProvider, useFinance } from './context/FinanceContext'
import { CategoriesScreen } from './screens/CategoriesScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { MonthScreen } from './screens/MonthScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import type { Expense, MonthKey, ScreenTab } from './types/finance'

function KoraShell() {
  const { settings, t, updateSettings, setCurrentMonth } = useFinance()
  const [activeTab, setActiveTab] = useState<ScreenTab>('month')
  const [expenseModalOpen, setExpenseModalOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [monthPickerOpen, setMonthPickerOpen] = useState(false)

  const handleOpenNewExpense = () => {
    setEditingExpense(null)
    setExpenseModalOpen(true)
  }

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense)
    setExpenseModalOpen(true)
  }

  const handleJumpToMonth = (monthKey: MonthKey) => {
    setCurrentMonth(monthKey)
    setActiveTab('month')
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090b] text-[#09090b] dark:text-[#fafafa] transition-colors duration-200">
      {/* Subtle top sticky header */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#09090b]/85 backdrop-blur-md border-b border-black/[0.06] dark:border-[#27272a]/80">
        <div className="max-w-lg mx-auto px-4 h-15 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveTab('month')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <KoraLogo size={32} />
            <div className="text-left">
              <span className="block text-[15px] font-semibold tracking-tight leading-none">
                Kora
              </span>
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 leading-none mt-0.5">
                {t.app.subtitle}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            aria-label={
              settings.theme === 'dark' ? t.app.activateLightTheme : t.app.activateDarkTheme
            }
            className="w-9 h-9 rounded-full bg-[#f7f8fa] dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:border-[#09090b] dark:hover:border-[#cfff04] transition-colors cursor-pointer"
          >
            {settings.theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#cfff04]" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Main Mobile-First Viewport */}
      <main className="max-w-lg mx-auto px-4 pt-5 pb-32">
        {activeTab === 'month' && (
          <MonthScreen
            onOpenMonthPicker={() => setMonthPickerOpen(true)}
            onOpenNewExpense={handleOpenNewExpense}
            onEditExpense={handleEditExpense}
          />
        )}
        {activeTab === 'history' && (
          <HistoryScreen onJumpToMonth={handleJumpToMonth} />
        )}
        {activeTab === 'categories' && <CategoriesScreen />}
        {activeTab === 'settings' && <SettingsScreen />}
      </main>

      {/* Floating Bottom Navigation + Prominent + CTA */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenNewExpense={handleOpenNewExpense}
      />

      {/* Modals & Toasts */}
      <ExpenseFormModal
        open={expenseModalOpen}
        editingExpense={editingExpense}
        onClose={() => {
          setExpenseModalOpen(false)
          setEditingExpense(null)
        }}
      />

      <MonthPickerModal
        open={monthPickerOpen}
        onClose={() => setMonthPickerOpen(false)}
      />

      <ToastContainer />
    </div>
  )
}

export default function App() {
  return (
    <FinanceProvider>
      <KoraShell />
    </FinanceProvider>
  )
}
