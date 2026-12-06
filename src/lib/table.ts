// Shared helpers for pasted or uploaded tables (Excel clipboard, CSV exports).
// Excel puts tab-separated text on the clipboard; its CSV exports use a comma, or a semicolon in
// many European locales, and often start with a UTF-8 byte order mark. All of those are accepted.

export type Delimiter = '\t' | ';' | ','

/** Remove a UTF-8 byte order mark (U+FEFF) from the start of the text. */
export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

/** Quote-aware split into rows and cells. Excel quotes cells that contain a delimiter, a quote or a line break. */
export function parseDelimited(text: string, delim: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuote = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuote) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++ } else inQuote = false
      } else cell += ch
    } else if (ch === '"' && cell === '') inQuote = true
    else if (ch === delim) { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += ch
  }
  row.push(cell)
  rows.push(row)
  return rows
}

/**
 * Pick the delimiter that splits the first rows into the same number of columns (at least two).
 * Tab wins whenever it gives a consistent split, because that is what Excel copies. Falls back to a comma.
 */
export function detectDelimiter(text: string): Delimiter {
  const sample = stripBom(text).split(/\r?\n/).filter((l) => l.trim() !== '' && !l.startsWith('#')).slice(0, 20).join('\n')
  const score = (d: Delimiter) => {
    const rows = parseDelimited(sample, d).filter((r) => r.some((c) => c.trim() !== ''))
    if (!rows.length) return { frac: 0, width: 0 }
    const wide = rows.filter((r) => r.length >= 2)
    const widths = wide.map((r) => r.length).sort((x, y) => x - y)
    return { frac: wide.length / rows.length, width: widths.length ? widths[Math.floor(widths.length / 2)] : 0 }
  }
  // Rows may be ragged (hand-typed, trailing cells missing), so only the share of rows that split is required.
  const tab = score('\t')
  if (tab.frac >= 0.6) return '\t'
  const semi = score(';')
  const comma = score(',')
  const sv = semi.frac >= 0.6 ? semi.frac * semi.width : 0
  const cv = comma.frac >= 0.6 ? comma.frac * comma.width : 0
  return sv > cv ? ';' : ','
}

export const DELIMITER_NAME: Record<Delimiter, 'tab' | 'semicolon' | 'comma'> = { '\t': 'tab', ';': 'semicolon', ',': 'comma' }

export interface Table {
  delimiter: Delimiter
  rows: string[][]
}

/** Read pasted text into trimmed rows, without blank rows or "#" comment rows. */
export function readTable(raw: string, delimiter?: Delimiter): Table {
  const text = stripBom(raw)
  const d = delimiter ?? detectDelimiter(text)
  const rows = parseDelimited(text, d)
    .map((r) => r.map((c) => c.replace(/ /g, ' ').trim()))
    .filter((r) => r.some((c) => c !== '') && !r[0].startsWith('#'))
  return { delimiter: d, rows }
}

function csvCell(s: string, d: string): string {
  return s.includes(d) || /["\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** CSV text that Excel opens correctly: UTF-8 with a byte order mark and CRLF line breaks. */
export function toExcelCsv(rows: string[][], delimiter: ',' | ';' = ','): string {
  return '﻿' + rows.map((r) => r.map((c) => csvCell(c, delimiter)).join(delimiter)).join('\r\n') + '\r\n'
}

/** Turn a tab-separated template into an Excel-friendly CSV (UTF-8 with BOM). */
export function tsvToExcelCsv(tsv: string): string {
  return toExcelCsv(parseDelimited(tsv, '\t').filter((r) => r.some((c) => c !== '')))
}
