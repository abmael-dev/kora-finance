import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { LIMITS } from '../backend/validators'
import {
  CATEGORY_COLOR_SWATCHES,
  CATEGORY_ICON_OPTIONS,
  CategoryIcon,
} from '../components/CategoryIcon'
import { useFinance } from '../context/FinanceContext'
import type { Category, CategoryIconName } from '../types/finance'
import { formatCurrency, getMonthLabel } from '../utils/formatters'

export function CategoriesScreen() {
  const {
    categories,
    currentExpenses,
    currentMonth,
    settings,
    t,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useFinance()

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(CATEGORY_COLOR_SWATCHES[0])
  const [icon, setIcon] = useState<CategoryIconName>('tag')

  const statsByCategory = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>()
    for (const exp of currentExpenses) {
      const prev = map.get(exp.categoryId) ?? { count: 0, total: 0 }
      map.set(exp.categoryId, {
        count: prev.count + 1,
        total: prev.total + exp.amount,
      })
    }
    return map
  }, [currentExpenses])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setDescription('')
    setColor(CATEGORY_COLOR_SWATCHES[categories.length % CATEGORY_COLOR_SWATCHES.length])
    setIcon('tag')
    setModalOpen(true)
  }

  const openEdit = (cat: Category) => {
    setEditing(cat)
    setName(cat.name)
    setDescription(cat.description ?? '')
    setColor(cat.color)
    setIcon(cat.icon)
    setModalOpen(true)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return

    const payload = {
      name: trimmedName.slice(0, LIMITS.MAX_CATEGORY_NAME_LENGTH),
      description: description.trim().slice(0, LIMITS.MAX_CATEGORY_DESC_LENGTH) || undefined,
      color,
      icon,
    }

    const ok = editing ? updateCategory(editing.id, payload) : addCategory(payload) !== null
    if (ok) {
      setModalOpen(false)
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-medium tracking-tight-display text-[#09090b] dark:text-white">
            {t.categories.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {t.categories.subtitle(getMonthLabel(currentMonth, false, settings.language))}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="shrink-0 inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#09090b] hover:bg-[#cfff04] text-white hover:text-[#09090b] dark:bg-[#cfff04] dark:text-[#09090b] dark:hover:bg-white text-xs font-semibold transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.categories.newBtn}</span>
        </button>
      </header>

      {/* Video-inspired soft pastel tinted category cards */}
      <div className="space-y-2.5">
        {categories.map((cat) => {
          const stat = statsByCategory.get(cat.id) ?? { count: 0, total: 0 }
          return (
            <div
              key={cat.id}
              className="group relative rounded-2xl border border-black/[0.08] dark:border-[#27272a] p-4 transition-all hover:border-black/20 dark:hover:border-zinc-600"
              style={{
                backgroundColor:
                  settings.theme === 'dark' ? '#18181b' : `${cat.color}12`,
              }}
            >
              <div className="flex items-center gap-3.5">
                {/* Clean colored category icon */}
                <div
                  className="flex items-center justify-center shrink-0"
                  style={{ color: cat.color }}
                >
                  <CategoryIcon name={cat.icon} className="w-5 h-5" />
                </div>

                {/* Title, count & description */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-[#09090b] dark:text-white truncate">
                      {cat.name}
                    </h3>
                    <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 tabular-nums">
                      ({stat.count})
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 truncate mt-0.5">
                    {cat.description || t.categories.defaultDesc}
                  </p>
                </div>

                {/* Right: monthly total + actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="text-right mr-1">
                    <p className="text-sm font-semibold tabular-nums text-[#09090b] dark:text-white">
                      {formatCurrency(stat.total, settings.currency)}
                    </p>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      {t.categories.inMonth}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    aria-label={t.categories.editAria(cat.name)}
                    className="w-8 h-8 rounded-full bg-white/80 dark:bg-[#27272a] border border-black/5 dark:border-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-[#09090b] dark:hover:text-[#cfff04] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  {categories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteCategory(cat.id)}
                      aria-label={t.categories.deleteAria(cat.name)}
                      className="w-8 h-8 rounded-full bg-white/80 dark:bg-[#27272a] border border-black/5 dark:border-white/10 flex items-center justify-center text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Create / Edit Category Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-4 animate-fade-in"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="animate-sheet-up w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-[28px] sm:rounded-3xl bg-white dark:bg-[#18181b] border-t sm:border border-black/10 dark:border-[#27272a] p-5 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-medium tracking-tight-display text-[#09090b] dark:text-white">
                {editing ? t.categories.editModalTitle : t.categories.newModalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t.categories.close}
                className="w-8 h-8 rounded-full bg-[#f7f8fa] dark:bg-[#27272a] flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Live preview */}
              <div
                className="rounded-2xl p-3.5 flex items-center gap-3 border border-black/5 dark:border-white/10"
                style={{
                  backgroundColor: settings.theme === 'dark' ? '#27272a' : `${color}18`,
                }}
              >
                <div
                  className="flex items-center justify-center shrink-0"
                  style={{ color }}
                >
                  <CategoryIcon name={icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#09090b] dark:text-white truncate">
                    {name.trim() || t.categories.previewName}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {description.trim() || t.categories.previewDesc}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {t.categories.nameLabel}
                  </label>
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                    {name.length}/{LIMITS.MAX_CATEGORY_NAME_LENGTH}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={LIMITS.MAX_CATEGORY_NAME_LENGTH}
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, LIMITS.MAX_CATEGORY_NAME_LENGTH))}
                  placeholder={t.categories.namePlaceholder}
                  autoFocus
                  required
                  className="w-full h-11 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/10 dark:border-white/10 px-4 text-sm text-[#09090b] dark:text-white focus:outline-none focus:border-[#09090b] dark:focus:border-[#cfff04]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {t.categories.descLabel}{' '}
                    <span className="text-zinc-400">{t.categories.optional}</span>
                  </label>
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                    {description.length}/{LIMITS.MAX_CATEGORY_DESC_LENGTH}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={LIMITS.MAX_CATEGORY_DESC_LENGTH}
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value.slice(0, LIMITS.MAX_CATEGORY_DESC_LENGTH))
                  }
                  placeholder={t.categories.descPlaceholder}
                  className="w-full h-11 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] border border-black/10 dark:border-white/10 px-4 text-sm text-[#09090b] dark:text-white focus:outline-none focus:border-[#09090b] dark:focus:border-[#cfff04]"
                />
              </div>

              {/* Color Swatches */}
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                  {t.categories.colorLabel}
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {CATEGORY_COLOR_SWATCHES.map((swatch) => {
                    const selected = swatch === color
                    return (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setColor(swatch)}
                        aria-label={t.categories.colorAria(swatch)}
                        className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                          selected
                            ? 'scale-110 ring-2 ring-offset-2 ring-[#09090b] dark:ring-[#cfff04] dark:ring-offset-[#18181b]'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch }}
                      />
                    )
                  })}
                </div>
              </div>

              {/* Icon Picker */}
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                  {t.categories.iconLabel}
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {CATEGORY_ICON_OPTIONS.map((opt) => {
                    const selected = opt.name === icon
                    return (
                      <button
                        key={opt.name}
                        type="button"
                        onClick={() => setIcon(opt.name)}
                        title={t.categories.iconLabels[opt.name]}
                        className={`h-10 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#09090b] text-[#cfff04] border-[#09090b] dark:bg-[#cfff04] dark:text-[#09090b] dark:border-[#cfff04]'
                            : 'bg-[#f7f8fa] dark:bg-[#27272a] text-zinc-600 dark:text-zinc-300 border-black/[0.06] dark:border-white/[0.06] hover:border-black/25'
                        }`}
                      >
                        <CategoryIcon name={opt.name} className="w-4 h-4" />
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 px-5 rounded-full border border-black/10 dark:border-[#27272a] text-sm font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  {t.categories.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-full bg-[#09090b] hover:bg-[#cfff04] text-white hover:text-[#09090b] dark:bg-[#cfff04] dark:text-[#09090b] dark:hover:bg-white text-sm font-semibold transition-all cursor-pointer"
                >
                  {editing ? t.categories.save : t.categories.createCategory}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
