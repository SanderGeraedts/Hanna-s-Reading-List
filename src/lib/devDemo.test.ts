import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { DEV_DEMO_MARKER, demoCreatureLog, demoShelf } from './devDemo'
import { applyPreviewIfAsked, demoRequested, loadDemoIfAsked, SIGNED_OUT_SHELF_KEY } from './devDemoLoader'
import { cleanLog } from './creatures/choices'

/** The dev-only demo shelf (T-0153): rich enough to show every page, and never in production. */

const TODAY = '2026-11-29'
const books = demoShelf(TODAY)
const inYear = (d: string) => d.startsWith('2026')

describe('the demo shows the Someday shelf (D-0133)', () => {
  it('has a Storytel save asking "Still want it?", books on the pile and on Someday, and today’s finish', async () => {
    const { isSomeday, onThePile, stillWantIt } = await import('./someday')
    const today = '2026-12-10'
    const shelf = demoShelf(today).filter((b) => !b.wish)
    expect(stillWantIt(shelf, today).map((b) => b.title)).toEqual(['The Saltwater Letters'])
    expect(shelf.filter(isSomeday).length).toBeGreaterThanOrEqual(4)
    expect(shelf.filter(onThePile).map((b) => b.title)).toEqual(expect.arrayContaining(['The Velvet Harbour', 'Paper Stars']))
  })
})

describe('the demo shelf', () => {
  it('has 60 to 80 books, about 40 finished this year, a few re-reads, wishes, a lent and a Storytel-only book', () => {
    expect(books.length).toBeGreaterThanOrEqual(60)
    // 80 more since 2 December (Hanna: a fuller bookcase to test with), and the A–Z scarf's 40-odd (T-0249)
    expect(books.length).toBeLessThanOrEqual(200)
    expect(new Set(books.map((b) => b.id)).size).toBe(books.length)
    const finishes = books.flatMap((b) => (b.finished ?? []).filter(inYear))
    expect(finishes.length).toBeGreaterThanOrEqual(35)
    expect(finishes.length).toBeLessThanOrEqual(50)
    expect(new Set(finishes.map((d) => d.slice(5, 7))).size).toBeGreaterThanOrEqual(11)
    expect(books.filter((b) => (b.readCount ?? 0) > 1).length).toBeGreaterThanOrEqual(2)
    expect(books.filter((b) => b.wish).length).toBeGreaterThanOrEqual(3)
    expect(books.some((b) => b.lent)).toBe(true)
    expect(books.some((b) => b.formats?.length === 1 && b.formats[0] === 'storytel')).toBe(true)
    expect(new Set(books.map((b) => b.language)).size).toBeGreaterThanOrEqual(3)
    expect(new Set(books.flatMap((b) => b.genres ?? [])).size).toBeGreaterThanOrEqual(6)
  })

  it('reads on most days of the year, with a few gaps, some sleep-read-only days, and every one of the last ten days', () => {
    const sleepIds = new Set(books.filter((b) => b.sleepRead).map((b) => b.id))
    const days = new Map<string, string[]>()
    for (const b of books) for (const d of Object.keys(b.readingLog ?? {})) days.set(d, [...(days.get(d) ?? []), b.id])
    const year = [...days.keys()].filter(inYear)
    expect(year.length).toBeGreaterThan(280)
    expect(year.length).toBeLessThan(333)
    expect(year.filter((d) => days.get(d)!.every((id) => sleepIds.has(id))).length).toBeGreaterThanOrEqual(5)
    for (let i = 0; i < 10; i++) expect(days.has(new Date(Date.UTC(2026, 10, 29 - i)).toISOString().slice(0, 10))).toBe(true)
    expect([...days.keys()].every((d) => d <= TODAY)).toBe(true)
  })

  it('has series in every state, books on Reading (one near the end, one thick) and a series egg today', () => {
    const of = (name: string) => books.filter((b) => b.series === name)
    expect(of('The Lantern Isles').every((b) => b.status === 'read')).toBe(true)
    expect(of('Moonfall Academy').every((b) => b.status === 'read')).toBe(true)
    const reading = books.filter((b) => b.status === 'reading' && !b.sleepRead)
    expect(reading.some((b) => (b.progress ?? 0) >= 0.9)).toBe(true)
    expect(reading.some((b) => (b.pages ?? 0) >= 800)).toBe(true)
    const saga = of('Dragon Saga')
    expect(saga[0]).toMatchObject({ status: 'read', started: [TODAY], finished: [TODAY] })
    expect(saga[1].status).toBe('reading')
    // five finishes since the creatures began (23 November): a milestone egg
    expect(books.flatMap((b) => b.finished ?? []).filter((d) => d >= '2026-11-23').length).toBeGreaterThanOrEqual(5)
  })

  it('gives a hatched fox on the shelf, as a log the app accepts', () => {
    const log = cleanLog(demoCreatureLog(TODAY))
    expect(log.some((e) => e.kind === 'hatch' && e.egg === 'welcome')).toBe(true)
    expect(log.some((e) => e.kind === 'shelf')).toBe(true)
  })
})

describe('the demo loader', () => {
  it('only answers ?demo=1 on the dev server', () => {
    expect(demoRequested(true, '?demo=1')).toBe(true)
    expect(demoRequested(false, '?demo=1')).toBe(false)
    expect(demoRequested(true, '?view=garden')).toBe(false)
  })

  it('outside dev it writes nothing and stays', async () => {
    const storage = { setItem: vi.fn() }
    const reload = vi.fn()
    expect(await loadDemoIfAsked({ dev: false, search: '?demo=1', storage, today: TODAY, reload })).toBe(false)
    expect(storage.setItem).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })

  it('in dev it writes only the signed-out shelf, the local creatures, a demo dog and the Pop-up book demo mark, and reloads without demo', async () => {
    const storage = { setItem: vi.fn() }
    const reload = vi.fn()
    expect(await loadDemoIfAsked({ dev: true, search: '?demo=1&view=garden', storage, today: TODAY, reload })).toBe(true)
    expect(new Set(storage.setItem.mock.calls.map((c) => c[0]))).toEqual(new Set([SIGNED_OUT_SHELF_KEY, 'hannas-reading-list:creatures:local', 'hannas-reading-list:own-challenges:local', 'hannas-reading-list:own-challenges:local:extras', 'hannas-reading-list:popup-demo']))
    expect(reload).toHaveBeenCalledWith('?view=garden')
  })
})

describe('a production build', () => {
  // runs against dist/ when a build is there (`pnpm run build` first); CI and the developer build before
  const dist = join(process.cwd(), 'dist')
  it.skipIf(!existsSync(dist))('contains neither the demo shelf, its loader nor the darts-night preview', () => {
    const files: string[] = []
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.(js|mjs|html)$/.test(f)) files.push(p)
      }
    }
    walk(dist)
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) {
      const text = readFileSync(f, 'utf8')
      expect(text.includes(DEV_DEMO_MARKER), f).toBe(false)
      expect(text.includes('Bedtime Fox'), f).toBe(false)
      expect(text.includes('devDemoLoader'), f).toBe(false)
      expect(text.includes('hrl-dev-preview'), f).toBe(false)
    }
  })
})

describe('the darts-night preview (dev only)', () => {
  const store = () => {
    const m = new Map<string, string>()
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }
  }
  it('makes 15 October a darts day, the look on, and a game kicked off before it', async () => {
    const { previewDarts, DARTS_NIGHT_DAY } = await import('./devPreview')
    const { dartsDays } = await import('./darts/store')
    const d = previewDarts({})
    expect(d.l).toBe(1)
    expect(d.k! <= DARTS_NIGHT_DAY).toBe(true)
    expect(dartsDays(d).has(DARTS_NIGHT_DAY)).toBe(true)
  })
  it('outside dev it does nothing', async () => {
    const s = store()
    const reload = vi.fn()
    expect(await applyPreviewIfAsked({ dev: false, search: '?preview=darts-night', storage: s, reload })).toBe(false)
    expect(s.m.size).toBe(0)
    expect(reload).not.toHaveBeenCalled()
  })
  it('on and off again gives her darts settings back as they were', async () => {
    const s = store()
    const { extrasOf, listToSave } = await import('./extras')
    const key = 'hannas-reading-list:own-challenges:local'
    const before = listToSave([], { darts: { n: 'Hanna' }, treatEvery: 5 }, 2026, 50)
    s.setItem(key, JSON.stringify(before))
    const reload = vi.fn()
    await applyPreviewIfAsked({ dev: true, search: '?preview=darts-night', storage: s, reload })
    expect(extrasOf(JSON.parse(s.getItem(key)!)).darts).toMatchObject({ n: 'Hanna', l: 1, k: '2026-09-01' })
    expect(reload).toHaveBeenLastCalledWith('')
    await applyPreviewIfAsked({ dev: true, search: '?preview=off&view=dashboard', storage: s, reload })
    expect(extrasOf(JSON.parse(s.getItem(key)!))).toEqual(extrasOf(before))
    expect(reload).toHaveBeenLastCalledWith('?view=dashboard')
  })
})

describe('the holiday preview (dev only)', () => {
  const store = () => {
    const m = new Map<string, string>()
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }
  }
  it('puts a holiday that is on today in, and gives her own back with ?preview=off', async () => {
    const s = store()
    const { extrasOf, listToSave } = await import('./extras')
    const { holidayOn } = await import('./holiday')
    const { localDay } = await import('./library')
    const key = 'hannas-reading-list:own-challenges:local'
    const before = listToSave([], { holiday: { w: ['2026-07-01'] }, treatEvery: 5 }, 2026, 50)
    s.setItem(key, JSON.stringify(before))
    const reload = vi.fn()
    expect(await applyPreviewIfAsked({ dev: false, search: '?preview=holiday', storage: s, reload })).toBe(false)
    await applyPreviewIfAsked({ dev: true, search: '?preview=holiday', storage: s, reload })
    const on = extrasOf(JSON.parse(s.getItem(key)!)).holiday
    expect(holidayOn(on, localDay())).toBe(true)
    expect(on?.w).toEqual(['2026-07-01'])
    await applyPreviewIfAsked({ dev: true, search: '?preview=off', storage: s, reload })
    expect(extrasOf(JSON.parse(s.getItem(key)!))).toEqual(extrasOf(before))
  })
})

describe('the finished-holiday preview for Packing (dev only, T-0182)', () => {
  it('puts in a holiday that just ended around her newest finish, so the suitcase waits; ?preview=off gives hers back', async () => {
    const m = new Map<string, string>()
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
    const { extrasOf, listToSave } = await import('./extras')
    const { localDay } = await import('./library')
    const { addDays } = await import('./creatures/days')
    const { suitcaseWaiting } = await import('./packingHoliday')
    const { SIGNED_OUT_SHELF_KEY } = await import('./devDemoLoader')
    const today = localDay()
    const shelf = [
      { id: 'a', title: 'A', authors: ['x'], color: '#888888', status: 'read', addedAt: 0, finished: [addDays(today, -3)] },
      { id: 'b', title: 'B', authors: ['x'], color: '#888888', status: 'read', addedAt: 0, finished: [addDays(today, -40)] },
    ]
    s.setItem(SIGNED_OUT_SHELF_KEY, JSON.stringify(shelf))
    const key = 'hannas-reading-list:own-challenges:local'
    const before = listToSave([], { holiday: { w: ['2026-07-01'] }, treatEvery: 5 }, 2026, 50)
    s.setItem(key, JSON.stringify(before))
    expect(await applyPreviewIfAsked({ dev: false, search: '?preview=holiday-over', storage: s, reload: vi.fn() })).toBe(false)
    await applyPreviewIfAsked({ dev: true, search: '?preview=holiday-over', storage: s, reload: vi.fn() })
    const h = extrasOf(JSON.parse(s.getItem(key)!)).holiday
    expect(h).toEqual({ w: ['2026-07-01'], f: addDays(today, -10), t: addDays(today, -3) })
    expect(suitcaseWaiting(h, shelf as never, today, undefined)?.books.map((b) => b.id)).toEqual(['a'])
    await applyPreviewIfAsked({ dev: true, search: '?preview=off', storage: s, reload: vi.fn() })
    expect(extrasOf(JSON.parse(s.getItem(key)!))).toEqual(extrasOf(before))
  })
})

describe('the holiday preview in a browser with the demo open (UX review)', () => {
  it('a save from the open page before the reload does not undo it', async () => {
    const m = new Map<string, string>()
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
    const { extrasOf, listToSave } = await import('./extras')
    const { holidayOn } = await import('./holiday')
    const { localDay } = await import('./library')
    const key = 'hannas-reading-list:own-challenges:local'
    const old = JSON.stringify(listToSave([], { treatEvery: 5, treatsFrom: Date.UTC(2026, 0, 2) }, 2026, 50))
    s.setItem(key, old)
    // the open demo page saves the extras it loaded, once, while the preview waits
    setTimeout(() => s.setItem(key, old), 10)
    await applyPreviewIfAsked({ dev: true, search: '?preview=holiday', storage: s, reload: vi.fn() })
    expect(holidayOn(extrasOf(JSON.parse(s.getItem(key)!)).holiday, localDay())).toBe(true)
  })
})

describe('the demo shows author pages (T-0260)', () => {
  it('has J. K. Wren spelled three ways, merged into one author, and a book by Mira Holt and Ada Brennan', async () => {
    const { allAuthors } = await import('./authors')
    const authors = allAuthors(books)
    const wren = authors.filter((a) => a.name.toLowerCase().replace(/[\s.]/g, '') === 'jkwren')
    expect(wren.map((a) => a.name)).toEqual(['J. K. Wren'])
    expect(wren[0].books).toHaveLength(4)
    expect(wren[0].read).toBe(1)
    const duo = books.find((b) => b.authors.length === 2)!
    expect(duo.authors).toEqual(['Mira Holt', 'Ada Brennan'])
    for (const name of duo.authors) expect(authors.find((a) => a.name === name)?.books).toContain(duo)
  })
})
