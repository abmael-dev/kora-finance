import {
  Car,
  CreditCard,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Home,
  PiggyBank,
  Plane,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  Tv,
  Utensils,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { CategoryIconName } from '../types/finance'

const ICON_MAP: Record<CategoryIconName, LucideIcon> = {
  home: Home,
  utensils: Utensils,
  car: Car,
  'heart-pulse': HeartPulse,
  sparkles: Sparkles,
  'graduation-cap': GraduationCap,
  'credit-card': CreditCard,
  zap: Zap,
  'shopping-bag': ShoppingBag,
  smartphone: Smartphone,
  plane: Plane,
  'piggy-bank': PiggyBank,
  dumbbell: Dumbbell,
  tv: Tv,
  tag: Tag,
}

export const CATEGORY_ICON_OPTIONS: Array<{ name: CategoryIconName; label: string }> = [
  { name: 'home', label: 'Casa' },
  { name: 'utensils', label: 'Comida' },
  { name: 'zap', label: 'Contas' },
  { name: 'tv', label: 'Assinaturas' },
  { name: 'heart-pulse', label: 'Saúde' },
  { name: 'car', label: 'Transporte' },
  { name: 'sparkles', label: 'Lazer' },
  { name: 'graduation-cap', label: 'Educação' },
  { name: 'shopping-bag', label: 'Compras' },
  { name: 'credit-card', label: 'Cartão' },
  { name: 'smartphone', label: 'Tech' },
  { name: 'dumbbell', label: 'Treino' },
  { name: 'plane', label: 'Viagem' },
  { name: 'piggy-bank', label: 'Reserva' },
  { name: 'tag', label: 'Outros' },
]

export const CATEGORY_COLOR_SWATCHES = [
  '#7070ff', // Periwinkle Indigo
  '#d38dff', // Soft Violet
  '#fc94a6', // Soft Rose
  '#f97316', // Warm Orange
  '#eab308', // Amber Gold
  '#10b981', // Emerald Mint
  '#06b6d4', // Cyan
  '#6366f1', // Royal Indigo
  '#ec4899', // Pink
  '#84cc16', // Lime
]

export function CategoryIcon({
  name,
  className = 'w-4 h-4',
}: {
  name: CategoryIconName
  className?: string
}) {
  const Icon = ICON_MAP[name] ?? Tag
  return <Icon className={className} strokeWidth={1.9} />
}
