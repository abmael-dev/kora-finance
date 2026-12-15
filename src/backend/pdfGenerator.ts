import { getTranslations } from '../i18n/translations'
import type { CurrencyCode, Expense, LanguageCode } from '../types/finance'
import { formatCurrency } from '../utils/formatters'

/**
 * Lightweight zero-dependency PDF 1.4 generator for Kora closed-month statements.
 * Uses built-in Helvetica / Helvetica-Bold with WinAnsiEncoding so Portuguese
 * characters (á, é, í, ó, ú, ã, õ, ç, â, ê, ô, €) render crisply everywhere.
 */

const PAGE_W = 595.28 // A4 width in pt
const PAGE_H = 841.89 // A4 height in pt
const MARGIN_X = 42

// Encode Unicode string to WinAnsi single-byte escaped PDF literal string
function encodePdfText(input: string): string {
  let out = ''
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i)
    if (code === 0x20ac) {
      // Euro sign in WinAnsiEncoding is 0x80
      out += '\\200'
    } else if (code === 0x2013) {
      out += '\\226'
    } else if (code === 0x2014) {
      out += '\\227'
    } else if (code === 0x2022 || code === 0x00b7) {
      out += '\\225'
    } else if (code === 0x5c || code === 0x28 || code === 0x29) {
      out += `\\${input[i]}`
    } else if (code >= 0x20 && code <= 0x7e) {
      out += input[i]
    } else if (code >= 0xa0 && code <= 0xff) {
      out += `\\${code.toString(8).padStart(3, '0')}`
    } else {
      out += ' '
    }
  }
  return `(${out})`
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text
  return `${text.slice(0, Math.max(1, maxChars - 3))}...`
}

function rgbFill(r: number, g: number, b: number): string {
  return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)} rg`
}

function rgbStroke(r: number, g: number, b: number): string {
  return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)} RG`
}

function drawText(
  x: number,
  y: number,
  text: string,
  font: 'F1' | 'F2',
  size: number,
  color: [number, number, number]
): string {
  return [
    'BT',
    rgbFill(color[0], color[1], color[2]),
    `/${font} ${size} Tf`,
    `1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm`,
    `${encodePdfText(text)} Tj`,
    'ET',
  ].join('\n')
}

export interface ClosedMonthPdfData {
  monthLabel: string
  generatedAtLabel: string
  currency: CurrencyCode
  language?: LanguageCode
  totalAmount: number
  expenses: Array<{
    expense: Expense
    categoryName: string
  }>
}

export function buildClosedMonthPdf(data: ClosedMonthPdfData): Uint8Array {
  const t = getTranslations(data.language ?? 'pt')
  const pagesOps: string[][] = []
  let ops: string[] = []
  let y = PAGE_H

  const drawHeader = (isFirstPage: boolean) => {
    // Obsidian header bar
    const headerH = isFirstPage ? 96 : 56
    ops.push(rgbFill(9, 9, 11))
    ops.push(`0 ${(PAGE_H - headerH).toFixed(2)} ${PAGE_W.toFixed(2)} ${headerH} re f`)

    // Volt-lime accent bar at bottom of header
    ops.push(rgbFill(207, 255, 4))
    ops.push(`0 ${(PAGE_H - headerH).toFixed(2)} ${PAGE_W.toFixed(2)} 3 re f`)

    // Brand badge
    ops.push(rgbFill(207, 255, 4))
    ops.push(`${MARGIN_X} ${(PAGE_H - 40).toFixed(2)} 24 24 re f`)
    ops.push(drawText(MARGIN_X + 7.5, PAGE_H - 33, 'K', 'F2', 14, [9, 9, 11]))

    ops.push(drawText(MARGIN_X + 34, PAGE_H - 29, 'Kora', 'F2', 16, [255, 255, 255]))
    ops.push(
      drawText(
        MARGIN_X + 34,
        PAGE_H - 42,
        t.exports.pdfSubtitle,
        'F1',
        9.5,
        [161, 161, 170]
      )
    )

    // Right side month + closed month badge
    ops.push(drawText(PAGE_W - MARGIN_X - 140, PAGE_H - 30, data.monthLabel, 'F2', 13, [255, 255, 255]))
    ops.push(
      drawText(
        PAGE_W - MARGIN_X - 140,
        PAGE_H - 43,
        t.exports.pdfClosedBadge,
        'F2',
        8,
        [207, 255, 4]
      )
    )

    if (isFirstPage) {
      ops.push(
        drawText(
          MARGIN_X,
          PAGE_H - 74,
          t.exports.pdfSummaryLine(
            formatCurrency(data.totalAmount, data.currency),
            data.expenses.length,
            data.generatedAtLabel
          ),
          'F1',
          9.5,
          [228, 228, 231]
        )
      )
    }

    y = PAGE_H - headerH - 26
  }

  const drawTableHeader = () => {
    ops.push(rgbFill(244, 244, 245))
    ops.push(
      `${MARGIN_X} ${(y - 6).toFixed(2)} ${(PAGE_W - MARGIN_X * 2).toFixed(2)} 22 re f`
    )
    ops.push(drawText(MARGIN_X + 8, y + 2, t.exports.pdfColDate, 'F2', 8.5, [82, 82, 91]))
    ops.push(drawText(MARGIN_X + 84, y + 2, t.exports.pdfColDescription, 'F2', 8.5, [82, 82, 91]))
    ops.push(drawText(MARGIN_X + 275, y + 2, t.exports.pdfColCategory, 'F2', 8.5, [82, 82, 91]))
    ops.push(drawText(MARGIN_X + 382, y + 2, t.exports.pdfColType, 'F2', 8.5, [82, 82, 91]))
    ops.push(drawText(MARGIN_X + 440, y + 2, t.exports.pdfColValue, 'F2', 8.5, [82, 82, 91]))
    y -= 24
  }

  const startNewPage = (isFirst: boolean) => {
    if (ops.length > 0) pagesOps.push(ops)
    ops = []
    drawHeader(isFirst)
    drawTableHeader()
  }

  startNewPage(true)

  data.expenses.forEach(({ expense, categoryName }, idx) => {
    if (y < 72) {
      startNewPage(false)
    }

    // Subtle alternating row fill
    if (idx % 2 === 1) {
      ops.push(rgbFill(250, 250, 250))
      ops.push(
        `${MARGIN_X} ${(y - 6).toFixed(2)} ${(PAGE_W - MARGIN_X * 2).toFixed(2)} 21 re f`
      )
    }

    // Bottom hairline
    ops.push(rgbStroke(228, 228, 231))
    ops.push('0.5 w')
    ops.push(
      `${MARGIN_X} ${(y - 6).toFixed(2)} m ${(PAGE_W - MARGIN_X).toFixed(2)} ${(y - 6).toFixed(2)} l S`
    )

    ops.push(drawText(MARGIN_X + 8, y + 1, expense.dueDate, 'F1', 9, [82, 82, 91]))
    ops.push(
      drawText(MARGIN_X + 84, y + 1, truncateText(expense.name, 30), 'F2', 9.5, [9, 9, 11])
    )
    ops.push(
      drawText(MARGIN_X + 275, y + 1, truncateText(categoryName, 18), 'F1', 9, [82, 82, 91])
    )
    ops.push(
      drawText(
        MARGIN_X + 382,
        y + 1,
        expense.type === 'fixed' ? t.exports.pdfTypeFixed : t.exports.pdfTypeVariable,
        'F1',
        9,
        [113, 113, 122]
      )
    )
    ops.push(
      drawText(
        MARGIN_X + 440,
        y + 1,
        formatCurrency(expense.amount, data.currency),
        'F2',
        9.5,
        [9, 9, 11]
      )
    )

    y -= 21
  })

  // Summary total bar at the end
  if (y < 86) {
    startNewPage(false)
  }
  y -= 8
  ops.push(rgbFill(9, 9, 11))
  ops.push(
    `${MARGIN_X} ${(y - 8).toFixed(2)} ${(PAGE_W - MARGIN_X * 2).toFixed(2)} 28 re f`
  )
  ops.push(
    drawText(MARGIN_X + 12, y + 3, t.exports.pdfTotalLabel(data.monthLabel.toUpperCase()), 'F2', 9.5, [
      207,
      255,
      4,
    ])
  )
  ops.push(
    drawText(
      MARGIN_X + 420,
      y + 3,
      formatCurrency(data.totalAmount, data.currency),
      'F2',
      11,
      [255, 255, 255]
    )
  )

  pagesOps.push(ops)

  // Add footer page numbers to every page
  pagesOps.forEach((pageOps, idx) => {
    pageOps.push(
      drawText(
        MARGIN_X,
        28,
        t.exports.pdfFooter(idx + 1, pagesOps.length),
        'F1',
        8,
        [161, 161, 170]
      )
    )
  })

  // Assemble PDF objects
  // 1: Catalog, 2: Pages, 3: Helvetica (F1), 4: Helvetica-Bold (F2)
  // Then for each page i: (5 + i*2) = Page, (6 + i*2) = Contents stream
  const objects: string[] = []
  const pageObjNums: number[] = []
  const baseObj = 5

  for (let i = 0; i < pagesOps.length; i++) {
    pageObjNums.push(baseObj + i * 2)
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`
  )
  objects.push(
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n'
  )
  objects.push(
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n'
  )

  pagesOps.forEach((pageOps, i) => {
    const pageNum = baseObj + i * 2
    const contentNum = pageNum + 1
    const stream = pageOps.join('\n')
    objects.push(
      `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`
    )
    objects.push(
      `${contentNum} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    )
  })

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]

  for (const obj of objects) {
    offsets.push(pdf.length)
    pdf += obj
  }

  const xrefStart = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`

  const bytes = new Uint8Array(pdf.length)
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff
  }
  return bytes
}
