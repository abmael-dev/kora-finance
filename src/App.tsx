import { useState } from 'react'
import { BottomNav } from './components/BottomNav'
import { ExpenseFormModal } from './components/ExpenseFormModal'
import { MonthPickerModal } from './components/MonthPickerModal'
import { ToastContainer } from './components/ToastContainer'
import { FinanceProvider, useFinance } from './context/FinanceContext'
import { CategoriesScreen } from './screens/CategoriesScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { MonthScreen } from './screens/MonthScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import type { Expense, MonthKey, ScreenTab } from './types/finance'

function KoraShell() {
  const { setCurrentMonth } = useFinance()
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
