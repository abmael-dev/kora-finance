import {
  CheckCircle2,
  Circle,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  TrendingUp,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { EvolutionRangeMonths } from '../backend/financeApi'
import { useFinance } from '../context/FinanceContext'
import type { MonthKey } from '../types/finance'
import { getMonthLabel, getShortMonthLabel } from '../utils/formatters'

interface ExportModalProps {
  open: boolean
  initialMonth: MonthKey
  availableMonths: MonthKey[]
  initialEvolutionRange: EvolutionRangeMonths
  onClose: () => void
}

const EVOLUTION_RANGES: EvolutionRangeMonths[] = [3, 6, 12]

export function ExportModal({
  open,
  initialMonth,
  availableMonths,
  initialEvolutionRange,
  onClose,
}: ExportModalProps) {
  const {
    getPdfSelectableMonths,
    getPdfExportStatus,
    exportClosedMonthPdf,
    exportStatement,
    exportMonthlyEvolution,
  } = useFinance()

  const pdfMonths = useMemo(() => getPdfSelectableMonths(), [getPdfSelectableMonths])
  const [selectedStatementMonth, setSelectedStatementMonth] = useState<MonthKey>(initialMonth)
  const [evolutionRange, setEvolutionRange] =
    useState<EvolutionRangeMonths>(initialEvolutionRange)
  const [selectedPdfMonth, setSelectedPdfMonth] = useState<MonthKey>(
    pdfMonths.includes(initialMonth) ? initialMonth : pdfMonths[pdfMonths.length - 1]
  )

  useEffect(() => {
    if (!open) return
    setSelectedStatementMonth(initialMonth)
    setEvolutionRange(initialEvolutionRange)
    setSelectedPdfMonth(
      pdfMonths.includes(initialMonth) ? initialMonth : pdfMonths[pdfMonths.length - 1]
    )
  }, [open, initialMonth, initialEvolutionRange, pdfMonths])

  if (!open) return null

  const pdfStatus = getPdfExportStatus(selectedPdfMonth)
  const statementMonthLabel = getMonthLabel(selectedStatementMonth)
  const pdfMonthLabel = getMonthLabel(selectedPdfMonth)

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        className="animate-sheet-up w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-3xl bg-white dark:bg-[#18181b] border-t sm:border border-black/10 dark:border-[#27272a] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-4" />

        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-5">
          <div>
            <h2
              id="export-modal-title"
              className="text-xl font-medium tracking-tight-display text-[#09090b] dark:text-white"
            >
              Exportar
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Escolha o extrato em CSV, a evolução em Excel ou o relatório em PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar tela de exportação"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:text-[#09090b] dark:hover:text-white hover:bg-[#f7f8fa] dark:hover:bg-[#27272a] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          {/* 1. Statement CSV */}
          <div className="rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a]/80 border border-black/[0.08] dark:border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-white/10 flex items-center justify-center text-[#7c9902] dark:text-[#cfff04] shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#09090b] dark:text-white truncate">
                    Extrato ({statementMonthLabel})
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    CSV limpo · vencimento, título, categoria, status e valor
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => exportStatement(selectedStatementMonth)}
                className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#18181b] border border-black/10 dark:border-white/10 hover:border-[#09090b] dark:hover:border-[#cfff04] px-3 py-1.5 text-[11px] font-semibold text-[#09090b] dark:text-white shrink-0 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
            </div>

            {availableMonths.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                {[...availableMonths].reverse().map((mKey) => {
                  const active = mKey === selectedStatementMonth
                  return (
                    <button
                      key={mKey}
                      type="button"
                      onClick={() => setSelectedStatementMonth(mKey)}
                      className={`shrink-0 h-7 px-2.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#09090b] dark:bg-[#cfff04] border-[#09090b] dark:border-[#cfff04] text-white dark:text-[#09090b]'
                          : 'bg-white dark:bg-[#18181b] border-black/[0.08] dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      {getShortMonthLabel(mKey, true)}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* 2. Monthly Evolution XLSX with 3M / 6M / 12M filter */}
          <div className="rounded-2xl bg-[#f7f8fa] dark:bg-[#27272a]/80 border border-black/[0.08] dark:border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-white/10 flex items-center justify-center text-[#7c9902] dark:text-[#cfff04] shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#09090b] dark:text-white truncate">
                    Evolução mensal ({evolutionRange} meses)
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Excel com tabela formatada e gráfico nativo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => exportMonthlyEvolution(evolutionRange)}
                className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#18181b] border border-black/10 dark:border-white/10 hover:border-[#09090b] dark:hover:border-[#cfff04] px-3 py-1.5 text-[11px] font-semibold text-[#09090b] dark:text-white shrink-0 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                XLSX
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {EVOLUTION_RANGES.map((months) => {
                const active = evolutionRange === months
                return (
                  <button
                    key={months}
                    type="button"
                    onClick={() => setEvolutionRange(months)}
                    className={`h-8 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#09090b] dark:bg-[#cfff04] border-[#09090b] dark:border-[#cfff04] text-white dark:text-[#09090b]'
                        : 'bg-white dark:bg-[#18181b] border-black/[0.08] dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:border-black/25'
                    }`}
                  >
                    {months} meses
                  </button>
                )
              })}
            </div>
          </div>

          {/* 3. Closed-Month PDF (Always current month + 2 months back) */}
          <div
            className={`rounded-2xl border p-4 space-y-3 transition-colors ${
              pdfStatus.unlocked
                ? 'bg-[#cfff04]/12 dark:bg-[#cfff04]/10 border-[#7c9902]/35 dark:border-[#cfff04]/35'
                : 'bg-[#f7f8fa]/60 dark:bg-[#27272a]/40 border-black/[0.06] dark:border-white/[0.07]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    pdfStatus.unlocked
                      ? 'bg-[#cfff04] text-[#09090b]'
                      : 'bg-zinc-200/80 dark:bg-[#27272a] text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {pdfStatus.unlocked ? (
                    <FileText className="w-5 h-5" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-semibold truncate ${
                      pdfStatus.unlocked
                        ? 'text-[#09090b] dark:text-white'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    Relatório ({pdfMonthLabel})
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {pdfStatus.unlocked
                      ? 'Pronto para baixar em PDF'
                      : pdfStatus.reason}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!pdfStatus.unlocked}
                onClick={() => exportClosedMonthPdf(selectedPdfMonth)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold shrink-0 transition-all ${
                  pdfStatus.unlocked
                    ? 'bg-[#09090b] dark:bg-[#cfff04] text-white dark:text-[#09090b] hover:opacity-90 cursor-pointer'
                    : 'bg-zinc-200/70 dark:bg-[#27272a] text-zinc-400 dark:text-zinc-500 cursor-not-allowed'
                }`}
              >
                {pdfStatus.unlocked ? (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3" />
                    PDF
                  </>
                )}
              </button>
            </div>

            {/* Always 3 options: current month + 2 previous months */}
            <div className="grid grid-cols-3 gap-1.5">
              {pdfMonths.map((mKey) => {
                const active = mKey === selectedPdfMonth
                return (
                  <button
                    key={mKey}
                    type="button"
                    onClick={() => setSelectedPdfMonth(mKey)}
                    className={`h-8 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#09090b] dark:bg-[#cfff04] border-[#09090b] dark:border-[#cfff04] text-white dark:text-[#09090b]'
                        : 'bg-white dark:bg-[#18181b] border-black/[0.08] dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:border-black/25'
                    }`}
                  >
                    {getMonthLabel(mKey, false)}
                  </button>
                )
              })}
            </div>

            {!pdfStatus.unlocked && (
              <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-wrap items-center gap-3 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    pdfStatus.monthEnded
                      ? 'text-emerald-600 dark:text-[#cfff04]'
                      : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {pdfStatus.monthEnded ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5" />
                  )}
                  Mês encerrado
                </span>

                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    pdfStatus.allPaid
                      ? 'text-emerald-600 dark:text-[#cfff04]'
                      : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {pdfStatus.allPaid ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5" />
                  )}
                  Tudo pago (100%)
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
