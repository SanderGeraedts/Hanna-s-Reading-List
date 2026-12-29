import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { panelNumber } from './panelNumber'

const book = (b: Partial<Book>) => ({ id: 'b', title: 'B', authors: [], color: '#333', addedAt: 1, ...b }) as Book

describe('the one big number at the top of the book panel (T-0275)', () => {
  it('reading and paused: how far she is, in pages or in listening time', () => {
    for (const status of ['reading', 'paused'] as const) expect(panelNumber(book({ status, pages: 940, progress: 0.24 }))).toEqual({ value: 24, after: '%', under: 'page 226 of 940' })
    expect(panelNumber(book({ status: 'reading', formats: ['audiobook'], minutes: 750, progress: 0.2533 }))).toEqual({ value: 25, after: '%', under: '3 h 10 of 12 h 30' })
  })
  it('read: her stars and the last day, or Not rated', () => {
    expect(panelNumber(book({ status: 'read', rating: 4.5, finished: ['2026-05-01', '2026-12-03'] }))).toEqual({ stars: '4½', under: 'Finished 3 December 2026' })
    expect(panelNumber(book({ status: 'read', rating: 4 }))).toEqual({ stars: '4', under: undefined })
    expect(panelNumber(book({ status: 'read', finished: ['2026-12-03'] }))).toEqual({ under: 'Not rated · Finished 3 December 2026' })
  })
  it('want to read: the pages or the listening time, softer', () => {
    expect(panelNumber(book({ status: 'want', pages: 940 }))).toEqual({ value: 940, soft: true, under: 'pages' })
    expect(panelNumber(book({ status: 'want', formats: ['audiobook'], minutes: 45 }))).toEqual({ text: '45 min', soft: true, under: 'of listening' })
  })
  it('did not finish: how far, softer, with where she stopped', () => {
    const n = panelNumber(book({ status: 'dnf', pages: 200, progress: 0.24 }))
    expect(n).toMatchObject({ value: 24, after: '%', soft: true })
    expect(n.under).toMatch(/^Stopped at/)
  })
  it('nothing known: no number, or only her percentage', () => {
    expect(panelNumber(book({ status: 'want' }))).toEqual({})
    expect(panelNumber(book({ status: 'reading' }))).toEqual({})
    expect(panelNumber(book({ status: 'reading', progress: 0.3 }))).toEqual({ value: 30, after: '%' })
  })
})
