import {
  Check,
  Database,
  Download,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { useFinance } from '../context/FinanceContext'
import type { CurrencyCode } from '../types/finance'
import { formatCurrency } from '../utils/formatters'

const CURRENCY_OPTIONS: Array<{
  code: CurrencyCode
  name: string
  symbol: string
  sample: string
}> = [
  { code: 'BRL', name: 'Real Brasileiro', symbol: 'R$', sample: formatCurrency(1234.56, 'BRL') },
  { code: 'USD', name: 'Dólar Americano', symbol: '$', sample: formatCurrency(1234.56, 'USD') },
  { code: 'EUR', name: 'Euro', symbol: '€', sample: formatCurrency(1234.56, 'EUR') },
]

export function SettingsScreen() {
  const {
    settings,
    monthsData,
    updateSettings,
    clearAllData,
    restoreMockData,
    exportBackup,
  } = useFinance()

  const [confirmClear, setConfirmClear] = useState(false)

  const totalMonthsStored = Object.keys(monthsData).filter(
    (k) => (monthsData[k]?.length ?? 0) > 0
  ).length
  const totalExpensesStored = Object.values(monthsData).reduce(
    (acc, list) => acc + list.length,
    0
  )

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-[28px] font-medium tracking-tight-display text-[#09090b] dark:text-white">
          Configurações
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
          Aparência, moeda e dados salvos localmente.
        </p>
      </header>

      {/* Theme Section */}
      <section className="rounded-3xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-5 space-y-3.5">
        <div>
          <h2 className="text-sm font-semibold text-[#09090b] dark:text-white">Tema</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Alterne entre o modo claro minimalista e o modo escuro obsidian.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => updateSettings({ theme: 'light' })}
            className={`relative rounded-2xl p-4 border text-left transition-all cursor-pointer ${
              settings.theme === 'light'
                ? 'border-[#09090b] bg-[#f7f8fa] ring-1 ring-[#09090b]'
                : 'border-black/10 dark:border-[#27272a] hover:border-black/30 dark:hover:border-zinc-600'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-black/10 flex items-center justify-center text-[#09090b]">
                <Sun className="w-4 h-4" />
              </div>
              {settings.theme === 'light' && (
                <span className="w-5 h-5 rounded-full bg-[#cfff04] text-[#09090b] flex items-center justify-center">
                  <Check className="w-3 h-3" strokeWidth={3} />
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-[#09090b] dark:text-white">Claro</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Branco & grafite</p>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ theme: 'dark' })}
            className={`relative rounded-2xl p-4 border text-left transition-all cursor-pointer ${
              settings.theme === 'dark'
                ? 'border-[#cfff04] bg-[#27272a]/70 ring-1 ring-[#cfff04]'
                : 'border-black/10 dark:border-[#27272a] hover:border-black/30 dark:hover:border-zinc-600'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-9 h-9 rounded-xl bg-[#09090b] border border-white/15 flex items-center justify-center text-[#cfff04]">
                <Moon className="w-4 h-4" />
              </div>
              {settings.theme === 'dark' && (
                <span className="w-5 h-5 rounded-full bg-[#cfff04] text-[#09090b] flex items-center justify-center">
                  <Check className="w-3 h-3" strokeWidth={3} />
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-[#09090b] dark:text-white">Escuro</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Obsidian & volt</p>
          </button>
        </div>
      </section>

      {/* Currency Section */}
      <section className="rounded-3xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-[#09090b] dark:text-white">Moeda</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Formato de exibição dos valores em todo o aplicativo.
          </p>
        </div>

        <div className="space-y-2">
          {CURRENCY_OPTIONS.map((opt) => {
            const selected = settings.currency === opt.code
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => updateSettings({ currency: opt.code })}
                className={`w-full flex items-center justify-between rounded-2xl px-4 py-3 border transition-all cursor-pointer ${
                  selected
                    ? 'border-[#09090b] dark:border-[#cfff04] bg-[#f7f8fa] dark:bg-[#27272a]'
                    : 'border-black/[0.08] dark:border-[#27272a] hover:border-black/25 dark:hover:border-zinc-600'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold ${
                      selected
                        ? 'bg-[#09090b] text-[#cfff04] dark:bg-[#cfff04] dark:text-[#09090b]'
                        : 'bg-[#f7f8fa] dark:bg-[#27272a] text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {opt.symbol}
                  </span>
                  <div className="text-left">
                    <p className="text-sm font-medium text-[#09090b] dark:text-white">
                      {opt.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                      Exemplo: {opt.sample}
                    </p>
                  </div>
                </div>

                {selected && (
                  <span className="w-5 h-5 rounded-full bg-[#cfff04] text-[#09090b] flex items-center justify-center">
                    <Check className="w-3 h-3" strokeWidth={3} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* Local Data Management */}
      <section className="rounded-3xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#09090b] dark:text-white">
              Dados locais
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Salvos apenas no seu navegador, organizados por mês.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f7f8fa] dark:bg-[#27272a] px-2.5 py-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 tabular-nums shrink-0">
            <Database className="w-3 h-3" />
            {totalExpensesStored} itens · {totalMonthsStored}m
          </span>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={exportBackup}
            className="w-full flex items-center justify-between h-12 px-4 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 text-sm font-medium text-[#09090b] dark:text-white transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              <Download className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              Exportar backup (.json)
            </span>
            <span className="text-xs text-zinc-400">Baixar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmClear(false)
              restoreMockData()
            }}
            className="w-full flex items-center justify-between h-12 px-4 rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a] hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 text-sm font-medium text-[#09090b] dark:text-white transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              <RotateCcw className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              Restaurar dados de exemplo
            </span>
            <span className="text-xs text-[#7c9902] dark:text-[#cfff04] font-medium">
              Demo
            </span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="w-full flex items-center justify-between h-12 px-4 rounded-2xl border border-rose-500/25 bg-rose-50/60 dark:bg-rose-500/10 hover:bg-rose-100/70 dark:hover:bg-rose-500/15 text-sm font-medium text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Trash2 className="w-4 h-4" />
                Limpar todos os gastos
              </span>
              <span className="text-xs">Começar do zero</span>
            </button>
          ) : (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-3.5 space-y-2.5">
              <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                Tem certeza? Isso remove todos os gastos salvos em todos os meses.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="flex-1 h-9 rounded-full bg-white dark:bg-[#27272a] text-xs font-medium text-zinc-700 dark:text-zinc-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAllData()
                    setConfirmClear(false)
                  }}
                  className="flex-1 h-9 rounded-full bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white cursor-pointer"
                >
                  Sim, limpar tudo
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <footer className="text-center pb-2">
        <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
          Kora — Controle financeiro · 100% local no seu dispositivo
        </p>
      </footer>
    </div>
  )
}
