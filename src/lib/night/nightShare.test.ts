import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { SHARE_SCENE, SHARE_SIZE, nightShareSpec } from './nightShare'

const nights = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

const sleepy = (title: string, days: string[]): Book => ({
  id: title,
  title,
  authors: ['A Secret Author'],
  color: '#335',
  status: 'reading',
  addedAt: 0,
  sleepRead: true,
  readingLog: Object.fromEntries(days.map((d) => [d, 0.1])),
})

describe('📤 Share sky (Night page, 4 Dec 2026)', () => {
  it('says the season, its finished constellations and the sheep, from numbers only', () => {
    // 5 winter nights: Canis Minor (2 stars) finished, Auriga filling
    const books = [sleepy('Bedtime Fox and the Very Private Title', nights('2026-12-01', 5))]
    const spec = nightShareSpec(books, { year: 2026, season: 'winter' }, '2026-12-05')
    expect(spec).toEqual({ title: 'Winter sky 2026', line: 'Winter sky 2026 · 1 constellation · 5 sheep' })
  })

  it('never puts a book title, an author or anyone’s name in the words', () => {
    const books = [sleepy('Hanna Goes To Sleep', nights('2026-09-01', 40))]
    const spec = nightShareSpec(books, { year: 2026, season: 'autumn' }, '2026-12-05')
    const words = `${spec.title} ${spec.line}`
    for (const secret of ['Hanna', 'Goes To Sleep', 'Secret Author', 'Biscuit']) expect(words).not.toContain(secret)
    expect(spec.line).toMatch(/^Autumn sky 2026 · \d+ constellations? · 40 sheep$/)
  })

  it('is square or tall, with the scene drawn at half size in the same shape', () => {
    expect(SHARE_SIZE.square).toEqual({ w: 1080, h: 1080 })
    expect(SHARE_SIZE.tall).toEqual({ w: 1080, h: 1920 })
    for (const s of ['square', 'tall'] as const) expect(SHARE_SCENE[s].w / SHARE_SCENE[s].h).toBeCloseTo(SHARE_SIZE[s].w / SHARE_SIZE[s].h)
  })
})
