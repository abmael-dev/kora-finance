import { Check, Moon, Sun } from 'lucide-react'
import { useFinance } from '../context/FinanceContext'
import type { CurrencyCode, LanguageCode } from '../types/finance'
import { formatCurrency } from '../utils/formatters'

const CURRENCY_OPTIONS: Array<{
  code: CurrencyCode
  symbol: string
  sample: string
}> = [
  { code: 'BRL', symbol: 'R$', sample: formatCurrency(1234.56, 'BRL') },
  { code: 'USD', symbol: '$', sample: formatCurrency(1234.56, 'USD') },
  { code: 'EUR', symbol: '€', sample: formatCurrency(1234.56, 'EUR') },
]

const LANGUAGE_OPTIONS: Array<{
  code: LanguageCode
  name: string
  nativeHint: string
}> = [
  { code: 'pt', name: 'Português', nativeHint: 'Brasil' },
  { code: 'en', name: 'English', nativeHint: 'United States' },
  { code: 'es', name: 'Español', nativeHint: 'España' },
]

function LanguageFlag({ code }: { code: LanguageCode }) {
  if (code === 'pt') {
    // Brazil flag
    return (
      <svg viewBox="0 0 28 20" className="w-7 h-5 rounded-[4px] shrink-0" aria-hidden="true">
        <rect width="28" height="20" fill="#009c3b" />
        <polygon points="14,2.5 25,10 14,17.5 3,10" fill="#ffdf00" />
        <circle cx="14" cy="10" r="4.2" fill="#002776" />
        <path
          d="M10.2,9.2 C12.5,8.2 15.8,8.7 18,10.5"
          fill="none"
          stroke="#ffffff"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  if (code === 'en') {
    // United States flag
    return (
      <svg viewBox="0 0 28 20" className="w-7 h-5 rounded-[4px] shrink-0" aria-hidden="true">
        <rect width="28" height="20" fill="#ffffff" />
        <rect y="0" width="28" height="2" fill="#b22234" />
        <rect y="4" width="28" height="2" fill="#b22234" />
        <rect y="8" width="28" height="2" fill="#b22234" />
        <rect y="12" width="28" height="2" fill="#b22234" />
        <rect y="16" width="28" height="2" fill="#b22234" />
        <rect y="18.5" width="28" height="1.5" fill="#b22234" />
        <rect width="12.5" height="10.8" fill="#3c3b6e" />
        <g fill="#ffffff">
          <circle cx="2.5" cy="2.3" r="0.7" />
          <circle cx="5.2" cy="2.3" r="0.7" />
          <circle cx="7.9" cy="2.3" r="0.7" />
          <circle cx="10.4" cy="2.3" r="0.7" />
          <circle cx="3.8" cy="4.4" r="0.7" />
          <circle cx="6.5" cy="4.4" r="0.7" />
          <circle cx="9.2" cy="4.4" r="0.7" />
          <circle cx="2.5" cy="6.5" r="0.7" />
          <circle cx="5.2" cy="6.5" r="0.7" />
          <circle cx="7.9" cy="6.5" r="0.7" />
          <circle cx="10.4" cy="6.5" r="0.7" />
          <circle cx="3.8" cy="8.6" r="0.7" />
          <circle cx="6.5" cy="8.6" r="0.7" />
          <circle cx="9.2" cy="8.6" r="0.7" />
        </g>
      </svg>
    )
  }

  // Spain flag
  return (
    <svg viewBox="0 0 28 20" className="w-7 h-5 rounded-[4px] shrink-0" aria-hidden="true">
      <rect width="28" height="20" fill="#aa151b" />
      <rect y="5" width="28" height="10" fill="#f1bf00" />
      <rect x="6.5" y="7.5" width="3.2" height="5" rx="0.8" fill="#aa151b" opacity="0.85" />
      <rect x="7.3" y="8.3" width="1.6" height="3.4" rx="0.4" fill="#f1bf00" />
    </svg>
  )
}

export function SettingsScreen() {
  const { settings, t, updateSettings } = useFinance()

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-[28px] font-medium tracking-tight-display text-[#09090b] dark:text-white">
          {t.settings.title}
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
          {t.settings.subtitle}
        </p>
      </header>

      {/* Theme Section */}
      <section className="rounded-3xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-5 space-y-3.5">
        <div>
          <h2 className="text-sm font-semibold text-[#09090b] dark:text-white">
            {t.settings.themeTitle}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {t.settings.themeDesc}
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
              <Sun className="w-5 h-5 text-[#09090b] dark:text-zinc-200" />
              {settings.theme === 'light' && (
                <span className="w-5 h-5 rounded-full bg-[#cfff04] text-[#09090b] flex items-center justify-center">
                  <Check className="w-3 h-3" strokeWidth={3} />
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-[#09090b] dark:text-white">
              {t.settings.light}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{t.settings.lightDesc}</p>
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
              <Moon className="w-5 h-5 text-[#09090b] dark:text-[#cfff04]" />
              {settings.theme === 'dark' && (
                <span className="w-5 h-5 rounded-full bg-[#cfff04] text-[#09090b] flex items-center justify-center">
                  <Check className="w-3 h-3" strokeWidth={3} />
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-[#09090b] dark:text-white">
              {t.settings.dark}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{t.settings.darkDesc}</p>
          </button>
        </div>
      </section>

      {/* Language Section */}
      <section className="rounded-3xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-[#09090b] dark:text-white">
            {t.settings.languageTitle}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {t.settings.languageDesc}
          </p>
        </div>

        <div className="space-y-2">
          {LANGUAGE_OPTIONS.map((opt) => {
            const selected = settings.language === opt.code
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => updateSettings({ language: opt.code })}
                className={`w-full flex items-center justify-between rounded-2xl px-4 py-3 border transition-all cursor-pointer ${
                  selected
                    ? 'border-[#09090b] dark:border-[#cfff04] bg-[#f7f8fa] dark:bg-[#27272a]'
                    : 'border-black/[0.08] dark:border-[#27272a] hover:border-black/25 dark:hover:border-zinc-600'
                }`}
              >
                <div className="flex items-center gap-3">
                  <LanguageFlag code={opt.code} />
                  <div className="text-left">
                    <p className="text-sm font-medium text-[#09090b] dark:text-white">
                      {opt.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {opt.nativeHint}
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

      {/* Currency Section */}
      <section className="rounded-3xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-[#27272a] p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-[#09090b] dark:text-white">
            {t.settings.currencyTitle}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {t.settings.currencyDesc}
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
                    className={`w-7 text-center text-base font-bold shrink-0 ${
                      selected
                        ? 'text-[#09090b] dark:text-[#cfff04]'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {opt.symbol}
                  </span>
                  <div className="text-left">
                    <p className="text-sm font-medium text-[#09090b] dark:text-white">
                      {t.settings.currencyNames[opt.code]}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {t.settings.currencyExample(opt.sample)}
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

      <footer className="text-center pb-2">
        <p className="text-[11px] text-zinc-400 dark:text-zinc-500">{t.settings.footer}</p>
      </footer>
    </div>
  )
}
