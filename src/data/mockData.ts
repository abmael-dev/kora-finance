import type { AppSettings, Category, Expense, MonthKey } from '../types/finance'
import {
  clampDayToMonth,
  getCurrentMonthKey,
  getTodayISO,
  parseMonthKey,
  shiftMonthKey,
} from '../utils/formatters'

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  currency: 'BRL',
  language: 'pt',
}

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'cat_moradia',
    name: 'Moradia',
    color: '#7070ff',
    icon: 'home',
    description: 'Aluguel, condomínio e manutenção',
  },
  {
    id: 'cat_alimentacao',
    name: 'Alimentação',
    color: '#f97316',
    icon: 'utensils',
    description: 'Mercado, feira e refeições',
  },
  {
    id: 'cat_contas',
    name: 'Contas & Luz',
    color: '#eab308',
    icon: 'zap',
    description: 'Energia, água, gás e internet',
  },
  {
    id: 'cat_assinaturas',
    name: 'Assinaturas',
    color: '#d38dff',
    icon: 'tv',
    description: 'Streaming, nuvem e apps',
  },
  {
    id: 'cat_saude',
    name: 'Saúde',
    color: '#fc94a6',
    icon: 'heart-pulse',
    description: 'Plano de saúde, academia e farmácia',
  },
  {
    id: 'cat_transporte',
    name: 'Transporte',
    color: '#06b6d4',
    icon: 'car',
    description: 'Combustível, apps e estacionamento',
  },
  {
    id: 'cat_lazer',
    name: 'Lazer',
    color: '#10b981',
    icon: 'ticket',
    description: 'Saídas, cinema e viagens',
  },
  {
    id: 'cat_educacao',
    name: 'Educação',
    color: '#6366f1',
    icon: 'graduation-cap',
    description: 'Cursos, livros e mentorias',
  },
]

interface FixedTemplate {
  groupId: string
  name: string
  amount: number
  categoryId: string
  day: number
  notes?: string
}

const FIXED_TEMPLATES: FixedTemplate[] = [
  {
    groupId: 'rec_aluguel',
    name: 'Aluguel + Condomínio',
    amount: 2450.0,
    categoryId: 'cat_moradia',
    day: 5,
    notes: 'Boleto enviado por e-mail pela imobiliária',
  },
  {
    groupId: 'rec_internet',
    name: 'Internet Fibra 500MB',
    amount: 129.9,
    categoryId: 'cat_contas',
    day: 7,
    notes: 'Débito automático agendado',
  },
  {
    groupId: 'rec_energia',
    name: 'Energia Elétrica',
    amount: 218.4,
    categoryId: 'cat_contas',
    day: 9,
  },
  {
    groupId: 'rec_academia',
    name: 'Academia Smart',
    amount: 149.9,
    categoryId: 'cat_saude',
    day: 12,
    notes: 'Plano anual sem fidelidade',
  },
  {
    groupId: 'rec_plano_saude',
    name: 'Plano de Saúde',
    amount: 589.0,
    categoryId: 'cat_saude',
    day: 15,
  },
  {
    groupId: 'rec_streaming',
    name: 'Streaming & Música',
    amount: 74.8,
    categoryId: 'cat_assinaturas',
    day: 18,
    notes: 'Spotify Duo + Netflix',
  },
  {
    groupId: 'rec_ingles',
    name: 'Curso de Inglês',
    amount: 290.0,
    categoryId: 'cat_educacao',
    day: 22,
  },
]

export function generateSeedData(): Record<MonthKey, Expense[]> {
  const currentMonth = getCurrentMonthKey()
  const todayISO = getTodayISO()
  const months: Record<MonthKey, Expense[]> = {}

  // Create 4 months of rich data: 3 past months + current month
  const offsets = [-3, -2, -1, 0]

  offsets.forEach((offset) => {
    const mKey = shiftMonthKey(currentMonth, offset)
    const { year, month } = parseMonthKey(mKey)
    const isCurrent = offset === 0
    const list: Expense[] = []

    // 1. Add fixed expenses
    FIXED_TEMPLATES.forEach((tpl, idx) => {
      const dueDate = clampDayToMonth(year, month, tpl.day)
      // Slight realistic variation for electricity bill in past months
      const amount =
        tpl.groupId === 'rec_energia'
          ? Number((tpl.amount + offset * 14.5).toFixed(2))
          : tpl.amount

      let paid = true
      if (isCurrent) {
        // Leave Energia overdue (day 9 < day 10) and later items pending for realistic demo
        if (tpl.groupId === 'rec_energia') {
          paid = false
        } else {
          paid = dueDate < todayISO
        }
      }

      list.push({
        id: `seed_${mKey}_fix_${idx}`,
        monthKey: mKey,
        name: tpl.name,
        amount,
        categoryId: tpl.categoryId,
        dueDate,
        type: 'fixed',
        paid,
        paidAt: paid ? `${dueDate}T10:00:00.000Z` : null,
        notes: tpl.notes,
        recurringGroupId: tpl.groupId,
        createdAt: `${mKey}-01T08:00:00.000Z`,
      })
    })

    // 2. Add variable expenses per month
    const variableByOffset: Record<
      number,
      Array<{
        name: string
        amount: number
        categoryId: string
        day: number
        paid: boolean
        notes?: string
      }>
    > = {
      [-3]: [
        { name: 'Supermercado do mês', amount: 890.5, categoryId: 'cat_alimentacao', day: 8, paid: true },
        { name: 'Combustível & Uber', amount: 340.0, categoryId: 'cat_transporte', day: 14, paid: true },
        { name: 'Jantar aniversário', amount: 245.0, categoryId: 'cat_lazer', day: 21, paid: true },
        { name: 'Farmácia', amount: 112.3, categoryId: 'cat_saude', day: 25, paid: true },
      ],
      [-2]: [
        { name: 'Supermercado & Feira', amount: 1020.4, categoryId: 'cat_alimentacao', day: 6, paid: true },
        { name: 'Revisão do carro', amount: 640.0, categoryId: 'cat_transporte', day: 11, paid: true },
        { name: 'Cinema e restaurantes', amount: 280.0, categoryId: 'cat_lazer', day: 19, paid: true },
        { name: 'Livros técnicos', amount: 168.9, categoryId: 'cat_educacao', day: 24, paid: true },
      ],
      [-1]: [
        { name: 'Supermercado mensal', amount: 945.8, categoryId: 'cat_alimentacao', day: 7, paid: true },
        { name: 'Uber & Estacionamento', amount: 295.0, categoryId: 'cat_transporte', day: 16, paid: true },
        { name: 'Presentes Black Friday', amount: 480.0, categoryId: 'cat_lazer', day: 27, paid: true },
        { name: 'Restaurantes', amount: 310.5, categoryId: 'cat_alimentacao', day: 28, paid: true },
      ],
      [0]: [
        {
          name: 'Supermercado da quinzena',
          amount: 684.5,
          categoryId: 'cat_alimentacao',
          day: 6,
          paid: true,
          notes: 'Compras no atacarejo',
        },
        {
          name: 'Cartão — Uber & Combustível',
          amount: 265.0,
          categoryId: 'cat_transporte',
          day: 8,
          paid: false,
          notes: 'Fatura fecha dia 08',
        },
        {
          name: 'Feira & Hortifruti',
          amount: 195.0,
          categoryId: 'cat_alimentacao',
          day: 14,
          paid: false,
        },
        {
          name: 'Jantar de confraternização',
          amount: 220.0,
          categoryId: 'cat_lazer',
          day: 20,
          paid: false,
          notes: 'Reserva para sexta-feira',
        },
        {
          name: 'Presentes de fim de ano',
          amount: 450.0,
          categoryId: 'cat_lazer',
          day: 23,
          paid: false,
        },
      ],
    }

    const vars = variableByOffset[offset] ?? []
    vars.forEach((v, idx) => {
      const dueDate = clampDayToMonth(year, month, v.day)
      list.push({
        id: `seed_${mKey}_var_${idx}`,
        monthKey: mKey,
        name: v.name,
        amount: v.amount,
        categoryId: v.categoryId,
        dueDate,
        type: 'variable',
        paid: v.paid,
        paidAt: v.paid ? `${dueDate}T15:30:00.000Z` : null,
        notes: v.notes,
        createdAt: `${mKey}-02T09:00:00.000Z`,
      })
    })

    months[mKey] = list
  })

  return months
}
