import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { PDF_BOOKCASES, bookListFileName, bookListSections, buildBookListPdf, longDate, toWinAnsi } from './bookListPdf'

const book = (over: Partial<Book> = {}): Book => ({
  id: over.id ?? 'b',
  title: 'A Book',
  authors: ['A. Author'],
  color: '#334455',
  status: 'want',
  addedAt: 1,
  pileFrom: '2026-12-01',
  ...over,
})

const latin1 = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join('')

describe('the book list PDF (Hanna, 5 December 2026)', () => {
  const shelf = [
    book({ id: '1', title: 'the Zebra', status: 'read' }),
    book({ id: '2', title: 'Apple', status: 'read' }),
    book({ id: '3', title: 'Middle', status: 'want' }),
    book({ id: '4', title: 'Wanted', wish: true }),
  ]

  it('offers every bookcase but All, without the emoji', () => {
    expect(PDF_BOOKCASES.map((c) => c.label)).toEqual(['Read', 'To read', 'Someday', 'Sleep', 'Digital', 'Wishlist'])
  })

  it('gives one section per ticked bookcase, in the bar order, by title A–Z', () => {
    const s = bookListSections(shelf, ['wish', 'read'])
    expect(s.map((x) => x.label)).toEqual(['Read', 'Wishlist'])
    expect(s[0].books.map((b) => b.title)).toEqual(['Apple', 'the Zebra'])
    expect(s[1].books.map((b) => b.id)).toEqual(['4'])
  })

  it('writes a PDF with the headings, titles and authors', () => {
    const pdf = latin1(buildBookListPdf(bookListSections(shelf, ['read', 'want']), { title: "Hanna's books", date: '5 December 2026' }))
    expect(pdf.startsWith('%PDF-1.4')).toBe(true)
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true)
    for (const t of ["(Hanna's books)", '(Read)', '(To read)', '(Apple)', '(the Zebra)', '(Middle)', 'A. Author']) expect(pdf).toContain(t)
    expect(pdf).toContain('/Count 1')
  })

  it('points the cross-reference table at every object', () => {
    const pdf = latin1(buildBookListPdf(bookListSections(shelf, ['read']), { title: 'T', date: 'd' }))
    const xref = Number(pdf.match(/startxref\n(\d+)/)![1])
    expect(pdf.slice(xref, xref + 4)).toBe('xref')
    const offsets = [...pdf.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]))
    offsets.forEach((off, i) => expect(pdf.slice(off).startsWith(`${i + 1} 0 obj`)).toBe(true))
  })

  it('goes on to more pages for a long list, with page numbers', () => {
    const many = Array.from({ length: 120 }, (_, i) => book({ id: `m${i}`, title: `Book ${i}`, status: 'read' }))
    const pdf = latin1(buildBookListPdf(bookListSections(many, ['read']), { title: 'T', date: 'd' }))
    const pages = Number(pdf.match(/\/Count (\d+)/)![1])
    expect(pages).toBeGreaterThan(2)
    expect(pdf).toContain(`(${pages} / ${pages})`)
  })

  it('shows accents, turns other letters plain and leaves emoji out', () => {
    expect(toWinAnsi('Café – “ok”')).toEqual([67, 97, 102, 0xe9, 32, 0x96, 32, 0x93, 111, 107, 0x94])
    expect(String.fromCharCode(...toWinAnsi('Łódź ő'))).toBe('Lódz o')
    expect(String.fromCharCode(...toWinAnsi('Moon 🌙'))).toBe('Moon ')
    expect(String.fromCharCode(...toWinAnsi('東京'))).toBe('??')
  })

  it('escapes brackets in titles', () => {
    const pdf = latin1(buildBookListPdf([{ label: 'Read', books: [book({ title: 'A (b) \\ c' })] }], { title: 'T', date: 'd' }))
    expect(pdf).toContain('(A \\(b\\) \\\\ c)')
  })

  it('names the file and the date', () => {
    const d = new Date(2026, 11, 5)
    expect(bookListFileName(d)).toBe('hannas-books-2026-12-05.pdf')
    expect(longDate(d)).toBe('5 December 2026')
  })
})
