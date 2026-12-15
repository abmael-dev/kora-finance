export type MonthKey = string // Format: "YYYY-MM"

export type ExpenseType = 'fixed' | 'variable'

export type ExpenseStatusFilter = 'all' | 'pending' | 'paid' | 'overdue'

export type CurrencyCode = 'BRL' | 'USD' | 'EUR'

export type LanguageCode = 'pt' | 'en' | 'es'

export type ThemeMode = 'light' | 'dark'

export type ScreenTab = 'month' | 'history' | 'categories' | 'settings'

export type CategoryIconName =
  | 'home'
  | 'utensils'
  | 'car'
  | 'heart-pulse'
  | 'ticket'
  | 'graduation-cap'
  | 'credit-card'
  | 'zap'
  | 'shopping-bag'
  | 'smartphone'
  | 'plane'
  | 'piggy-bank'
  | 'dumbbell'
  | 'tv'
  | 'tag'

export interface Category {
  id: string
  name: string
  color: string // Hex color
  icon: CategoryIconName
  description?: string
}

export interface Expense {
  id: string
  monthKey: MonthKey
  name: string
  amount: number
  categoryId: string
  dueDate: string // ISO date "YYYY-MM-DD"
  type: ExpenseType
  paid: boolean
  paidAt?: string | null
  notes?: string
  /** Links recurring fixed expenses across months */
  recurringGroupId?: string
  /** Optional inclusive end month ("YYYY-MM") for fixed expenses; undefined = indefinite */
  recurringEndMonth?: MonthKey
  createdAt: string
}

export interface AppSettings {
  theme: ThemeMode
  currency: CurrencyCode
  language: LanguageCode
}

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastMessage {
  id: string
  title: string
  description?: string
  tone?: 'default' | 'success' | 'warning'
  action?: ToastAction
}
