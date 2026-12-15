import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useFinance } from '../context/FinanceContext'

export function ToastContainer() {
  const { toasts, t, dismissToast } = useFinance()

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md pointer-events-none grid"
    >
      {toasts.map((toast, index) => {
        const depth = toasts.length - 1 - index // 0 = newest (on top)
        const isTop = depth === 0

        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
              ? AlertCircle
              : Info

        const iconColor =
          toast.tone === 'success'
            ? 'text-[#cfff04]'
            : toast.tone === 'warning'
              ? 'text-orange-400'
              : 'text-zinc-300'

        const translateY = depth === 0 ? 0 : depth === 1 ? -10 : -18
        const scale = depth === 0 ? 1 : depth === 1 ? 0.95 : 0.9
        const opacity = depth === 0 ? 1 : depth === 1 ? 0.72 : 0.45

        return (
          <div
            key={toast.id}
            style={{
              gridArea: '1 / 1',
              zIndex: index + 1,
              transform: `translateY(${translateY}px) scale(${scale})`,
              opacity,
            }}
            className={`transition-all duration-300 ease-out ${
              isTop ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <div className="animate-toast-in relative overflow-hidden flex items-center gap-3 rounded-2xl bg-[#09090b] dark:bg-[#18181b] text-white px-4 py-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.28)] border border-white/10">
              <Icon className={`w-5 h-5 shrink-0 ${iconColor}`} strokeWidth={2} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-snug text-white">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-zinc-400 truncate mt-0.5">{toast.description}</p>
                )}
              </div>
              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick()
                    dismissToast(toast.id)
                  }}
                  className="shrink-0 rounded-full bg-white/12 hover:bg-[#cfff04] hover:text-[#09090b] text-xs font-medium px-3 py-1.5 transition-colors cursor-pointer"
                >
                  {toast.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label={t.toasts.closeNotification}
                className="shrink-0 p-1 rounded-full text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Bottom countdown progress bar */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10"
              >
                <div className="animate-toast-progress h-full w-full bg-[#cfff04]" />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
