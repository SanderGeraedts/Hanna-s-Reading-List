import type { Book } from './library'
import { BOOKCASES, START_VIEW, applyView } from './shelfFilter'
import type { BookcaseId } from './shelfFilter'

/**
 * The book list PDF (Hanna, 5 December 2026): the books of the bookcases she ticks, one
 * heading per bookcase, title and author per line, by title A–Z.
 *
 * The PDF is written here by hand, with no package: text only, in the two fonts every PDF
 * reader has built in (Helvetica and Helvetica-Bold, WinAnsi encoding), on A4 pages. A
 * character those fonts can't show becomes its plain letter (ő → o) or, failing that, "?".
 */

/** The bookcases she can tick: every one but All. */
export const PDF_BOOKCASES = BOOKCASES.filter((b) => b.id !== 'all').map((b) => ({
  id: b.id,
  // the PDF fonts have no emoji: "🌙 Sleep" is "Sleep" there
  label: b.label.replace(/[^\p{L}\p{N} ]/gu, '').trim(),
}))

export interface BookListSection {
  label: string
  books: Book[]
}

const byTitle = (a: Book, b: Book) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true }) || a.id.localeCompare(b.id)

/** One section per ticked bookcase, in the bar's order, each with its books by title A–Z. */
export function bookListSections(allBooks: Book[], ticked: readonly BookcaseId[]): BookListSection[] {
  return PDF_BOOKCASES.filter((c) => ticked.includes(c.id)).map((c) => ({
    label: c.label,
    books: [...applyView(allBooks, { ...START_VIEW, bookcase: c.id })].sort(byTitle),
  }))
}

/** "5 December 2026" */
export function longDate(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** The file's name: hannas-books-2026-12-05.pdf */
export function bookListFileName(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `hannas-books-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.pdf`
}

// ---- WinAnsi text ----

const WIN_ANSI_EXTRA: Record<string, number> = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89,
  'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95,
  '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f,
}
const LOOKALIKE: Record<string, string> = { 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ı': 'i', 'ß': 'ß', '′': "'", '″': '"', ' ': ' ' }

function winAnsiByte(ch: string): number | undefined {
  const c = ch.codePointAt(0)!
  if ((c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff)) return c
  return WIN_ANSI_EXTRA[ch]
}

/** The text as WinAnsi bytes; what can't be shown becomes its plain letter or "?". */
export function toWinAnsi(text: string): number[] {
  const out: number[] = []
  for (const ch of text.replace(/[\r\n\t]+/g, ' ')) {
    let b = winAnsiByte(ch)
    if (b === undefined) {
      const plain = LOOKALIKE[ch] ?? ch.normalize('NFD').replace(/\p{M}/gu, '')
      const bytes = [...plain].map(winAnsiByte)
      if (plain && bytes.every((x) => x !== undefined)) {
        out.push(...(bytes as number[]))
        continue
      }
      // emoji and other symbols are left out; any other letter shows as "?"
      if (/\p{L}|\p{N}/u.test(ch)) b = 0x3f
      else continue
    }
    out.push(b)
  }
  return out
}

// Helvetica and Helvetica-Bold widths (per 1000) for the characters 32–126, from their AFM files
const REGULAR = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556,
  556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
]
const BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611,
  611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
]

type Font = 'F1' | 'F2'

function textWidth(bytes: number[], font: Font, size: number): number {
  const table = font === 'F2' ? BOLD : REGULAR
  // accented letters and the rest of WinAnsi: close enough to an average letter
  return (bytes.reduce((w, b) => w + (b >= 32 && b <= 126 ? table[b - 32] : 580), 0) * size) / 1000
}

function pdfString(bytes: number[]): string {
  let s = '('
  for (const b of bytes) {
    if (b === 0x28 || b === 0x29 || b === 0x5c) s += '\\' + String.fromCharCode(b)
    else if (b >= 32 && b <= 126) s += String.fromCharCode(b)
    else s += '\\' + b.toString(8).padStart(3, '0')
  }
  return s + ')'
}

// ---- layout ----

const PAGE_W = 595.28
const PAGE_H = 841.89
const MARGIN = 56
const BOTTOM = 64
const SIZE = 11
const LEAD = 15
const GREY = '0.42 0.42 0.42'
const INK = '0.12 0.12 0.12'

interface Run {
  bytes: number[]
  font: Font
  color: string
}

/** Splits runs of words into lines no wider than `width`; later lines start `indent` in. */
function wrap(runs: Run[], width: number, indent: number): Run[][] {
  const words: Run[] = []
  for (const r of runs) {
    let cur: number[] = []
    for (const b of r.bytes) {
      cur.push(b)
      if (b === 0x20) {
        words.push({ ...r, bytes: cur })
        cur = []
      }
    }
    if (cur.length) words.push({ ...r, bytes: cur })
  }
  const lines: Run[][] = []
  let line: Run[] = []
  let used = 0
  for (const w of words) {
    const max = lines.length ? width - indent : width
    const ww = textWidth(w.bytes, w.font, SIZE)
    const trimmed = w.bytes[w.bytes.length - 1] === 0x20 ? textWidth(w.bytes.slice(0, -1), w.font, SIZE) : ww
    if (line.length && used + trimmed > max) {
      lines.push(line)
      line = []
      used = 0
    }
    line.push(w)
    used += ww
  }
  if (line.length) lines.push(line)
  // words next to each other in the same font and colour go out as one piece of text
  return lines.map((l) =>
    l.reduce<Run[]>((out, w) => {
      const last = out[out.length - 1]
      if (last && last.font === w.font && last.color === w.color) last.bytes = [...last.bytes, ...w.bytes]
      else out.push({ ...w })
      return out
    }, []),
  )
}

/** The PDF of these sections, as bytes. */
export function buildBookListPdf(sections: BookListSection[], opts: { title: string; date: string }): Uint8Array {
  const pages: string[][] = [[]]
  let y = PAGE_H - MARGIN
  const page = () => pages[pages.length - 1]
  const newPage = () => {
    pages.push([])
    y = PAGE_H - MARGIN
  }
  const text = (x: number, runs: Run[], size: number) => {
    let op = `BT ${x.toFixed(2)} ${y.toFixed(2)} Td`
    let font = ''
    let color = ''
    for (const r of runs) {
      if (r.font !== font) op += ` /${(font = r.font)} ${size} Tf`
      if (r.color !== color) op += ` ${(color = r.color)} rg`
      op += ` ${pdfString(r.bytes)} Tj`
    }
    page().push(op + ' ET')
  }

  text(MARGIN, [{ bytes: toWinAnsi(opts.title), font: 'F2', color: INK }], 22)
  y -= 20
  const total = sections.reduce((n, s) => n + s.books.length, 0)
  text(MARGIN, [{ bytes: toWinAnsi(`${opts.date} · ${total} ${total === 1 ? 'book' : 'books'}`), font: 'F1', color: GREY }], 10)
  y -= 16

  const width = PAGE_W - 2 * MARGIN
  for (const s of sections) {
    // a heading never stands alone at the foot of a page
    y -= 22
    if (y - 2 * LEAD < BOTTOM) newPage()
    text(MARGIN, [
      { bytes: toWinAnsi(s.label), font: 'F2', color: INK },
      { bytes: toWinAnsi(`  ${s.books.length}`), font: 'F1', color: GREY },
    ], 14)
    y -= 6
    page().push(`${GREY} RG 0.5 w ${MARGIN} ${y.toFixed(2)} m ${(PAGE_W - MARGIN).toFixed(2)} ${y.toFixed(2)} l S`)
    y -= LEAD + 2
    if (!s.books.length) {
      text(MARGIN, [{ bytes: toWinAnsi('No books here yet.'), font: 'F1', color: GREY }], SIZE)
      y -= LEAD
    }
    for (const b of s.books) {
      const runs: Run[] = [{ bytes: toWinAnsi(b.title.trim() || 'Untitled'), font: 'F1', color: INK }]
      const authors = (b.authors ?? []).map((a) => a.trim()).filter(Boolean).join(', ')
      if (authors) runs.push({ bytes: toWinAnsi(` – ${authors}`), font: 'F1', color: GREY })
      const lines = wrap(runs, width, 14)
      lines.forEach((line, i) => {
        if (y < BOTTOM) newPage()
        text(MARGIN + (i ? 14 : 0), line, SIZE)
        y -= LEAD
      })
    }
  }

  // page numbers, now that the count is known
  pages.forEach((ops, i) => {
    const label = toWinAnsi(`${i + 1} / ${pages.length}`)
    const x = PAGE_W / 2 - textWidth(label, 'F1', 9) / 2
    ops.push(`BT ${x.toFixed(2)} 36 Td /F1 9 Tf ${GREY} rg ${pdfString(label)} Tj ET`)
  })

  // the file: catalog, page tree, two fonts, then a page and its contents per page
  const objects: string[] = []
  const kids = pages.map((_, i) => `${5 + 2 * i} 0 R`).join(' ')
  objects.push('<< /Type /Catalog /Pages 2 0 R >>')
  objects.push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`)
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
  pages.forEach((ops, i) => {
    const content = ops.join('\n')
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + 2 * i} 0 R >>`,
    )
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
  })
  // every character above is plain ASCII (pdfString writes the rest as \ooo), so length = bytes
  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((o, i) => {
    offsets.push(out.length)
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const off of offsets) out += `${String(off).padStart(10, '0')} 00000 n \n`
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new TextEncoder().encode(out)
}
