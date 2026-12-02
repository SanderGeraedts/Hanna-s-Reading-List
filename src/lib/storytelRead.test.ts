import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

/**
 * Storytel split in two (Hanna, 30 November): "Storytel 🎧 listen" (the old 'storytel':
 * listening time, a CD case, the Storytel import's default) and "Storytel 📖 read" (an e-book
 * on Storytel: pages, the fabric e-reader). Both ticked go by pages and show the e-reader.
 */

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
vi.mock('#/server/openLibrary', () => ({ searchBooks: async () => [], getWorkDetails: async () => null }))

const { FORMAT_LABELS, formatsOf, primaryFormat, withFormats } = await import('./library')
const { hasAudio, hasEbook, lengthPatch, listenOnly, onStorytel, thicknessPages } = await import('./listening')
const { bookKind } = await import('./bookLooks')
const { bookKinds } = await import('./pileHeight')
const { leftText } = await import('./reminder')
const { amountUnit } = await import('./readingLog')
const { periodStats } = await import('./stats')
const { inBookcase } = await import('./shelfFilter')
const { storytelOnly } = await import('./pile')
const { importStorytelBooks } = await import('./storytelImport')

const book = (id: string, extra: Partial<Book> = {}): Book =>
  ({ id, title: 'Tintenherz', authors: ['Cornelia Funke'], color: '#888888', status: 'want', addedAt: 0, pileFrom: '2026-12-01', ...extra }) as Book

const listen = (x: Partial<Book> = {}) => book('listen', { formats: ['storytel'], minutes: 600, pages: 600, ...x })
const read = (x: Partial<Book> = {}) => book('read', { formats: ['storytel-read'], pages: 320, ...x })
const mixed = (x: Partial<Book> = {}) => book('mixed', { formats: ['storytel', 'storytel-read'], pages: 320, minutes: 600, ...x })
const hardRead = (x: Partial<Book> = {}) => book('hard', { formats: ['hardcover', 'storytel-read'], pages: 410, ...x })

describe('the two Storytel choices', () => {
  it('are labelled 🎧 listen and 📖 read, side by side', () => {
    expect(FORMAT_LABELS.storytel).toBe('Storytel 🎧 listen')
    expect(FORMAT_LABELS['storytel-read']).toBe('Storytel 📖 read')
    const keys = Object.keys(FORMAT_LABELS)
    expect(keys.indexOf('storytel-read')).toBe(keys.indexOf('storytel') + 1)
  })

  it('old Storytel books stay listen: a stored storytel, or only a Storytel id', () => {
    expect(formatsOf(book('a', { formats: ['storytel'] }))).toEqual(['storytel'])
    expect(formatsOf(book('b', { storytelId: 'st-1' }))).toEqual(['storytel'])
    expect(listenOnly(book('b', { storytelId: 'st-1' }))).toBe(true)
  })

  it('keeps the new value when formats are set, in label order', () => {
    expect(withFormats(['storytel-read', 'paperback', 'storytel'])).toEqual({ formats: ['paperback', 'storytel', 'storytel-read'], format: undefined })
    expect(formatsOf(read())).toEqual(['storytel-read'])
    expect(primaryFormat(hardRead())).toBe('hardcover')
  })
})

describe('what stands on the shelf', () => {
  it('listen is a CD case, read an e-reader, both an e-reader, hardcover + read the hardcover', () => {
    expect(bookKind(listen())).toBe('cd')
    expect(bookKind(read())).toBe('ereader')
    expect(bookKind(mixed())).toBe('ereader')
    expect(bookKind(hardRead())).toBe('paper')
  })

  it('says which books have a listen copy, for a slim CD case beside them', () => {
    expect(hasAudio(listen())).toBe(true)
    expect(hasAudio(mixed())).toBe(true)
    expect(hasAudio(read())).toBe(false)
    expect(hasAudio(hardRead())).toBe(false)
    expect(hasEbook(read())).toBe(true)
    expect(hasEbook(mixed())).toBe(true)
    expect(hasEbook(listen())).toBe(false)
    expect(onStorytel(read()) && onStorytel(listen()) && onStorytel(mixed())).toBe(true)
  })
})

describe('counting', () => {
  it('only listen counts by time; read, both and hardcover + read count by pages', () => {
    expect(listenOnly(listen())).toBe(true)
    for (const b of [read(), mixed(), hardRead()]) expect(listenOnly(b)).toBe(false)
  })

  it('stands as thick as its pages, not its minutes, when she reads it', () => {
    expect(thicknessPages(listen({ pages: undefined }))).toBe(600)
    expect(thicknessPages(mixed())).toBe(320)
    expect(thicknessPages(hardRead())).toBe(410)
  })

  it('keeps pages and minutes apart when it is not listen-only', () => {
    expect(lengthPatch(listen(), { minutes: 500 })).toEqual({ pages: 500, minutes: 500 })
    expect(lengthPatch(mixed(), { minutes: 500 })).toEqual({ minutes: 500 })
    expect(lengthPatch(read(), { pages: 200 })).toEqual({ pages: 200 })
  })

  it('progress and the day editor go by pages for read and both', () => {
    expect(amountUnit(listen())).toBe('time')
    expect(amountUnit(read())).toBe('pages')
    expect(amountUnit(mixed())).toBe('pages')
    expect(amountUnit(hardRead())).toBe('pages')
  })

  it('the reminder says pages left for read and both, time left for listen', () => {
    expect(leftText(listen({ progress: 0.5 }))).toMatch(/h|min/)
    expect(leftText(read({ progress: 0.5 }))).toBe('160 pages')
    expect(leftText(mixed({ progress: 0.5 }))).toBe('160 pages')
  })

  it('stats count read and both as pages, listen as minutes', () => {
    const done = (b: Book) => ({ ...b, status: 'read' as const, finishedAt: '2026-11-20' })
    const s = periodStats([done(listen()), done(read()), done(mixed())], { kind: 'all' })
    expect(s.minutes).toBe(600)
    expect(s.pages).toBe(640)
  })

  it('counts in the e-book pile and is digital', () => {
    expect(bookKinds(read())).toEqual(['ebook'])
    expect(bookKinds(mixed())).toEqual(['ebook', 'audio'])
    expect(bookKinds(hardRead())).toEqual(['paper', 'ebook'])
    expect(inBookcase(read(), 'digital')).toBe(true)
    expect(storytelOnly(read())).toBe(true)
    expect(storytelOnly(hardRead())).toBe(false)
  })
})

describe('the Storytel import', () => {
  const run = async (items: unknown[], shelf: Book[]) => {
    const updates: Array<[string, Partial<Book>]> = []
    const added: Partial<Book>[] = []
    await importStorytelBooks(items as never, shelf, {
      updateBook: (id, p) => updates.push([id, p]),
      addBook: (b) => added.push(b),
      onProgress: () => {},
    })
    return { updates, added }
  }

  it('adds new books as Storytel 🎧 listen', async () => {
    const { added } = await run([{ storytelId: 'n', title: 'Neu', authors: ['A'], status: 'want', durationMs: 300 * 60_000 }], [])
    expect(formatsOf(added[0] as Book)).toEqual(['storytel'])
    expect(listenOnly(added[0] as Book)).toBe(true)
  })

  it('puts a new want-to-read save on Someday first, to be asked about later (D-0133); a book she reads does not', async () => {
    const { added } = await run(
      [
        { storytelId: 'w', title: 'Saved', authors: ['A'], status: 'want' },
        { storytelId: 'r', title: 'Reading', authors: ['B'], status: 'reading' },
      ],
      [],
    )
    const saved = added.find((b) => b.storytelId === 'w')!
    expect(saved.someday).toMatchObject({ storytel: true })
    expect(saved.someday!.since).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(added.find((b) => b.storytelId === 'r')!.someday).toBeUndefined()
  })

  it('adds 🎧 listen to a paper book it matches for the first time', async () => {
    const { updates } = await run([{ storytelId: 'st', title: 'Tintenherz', authors: ['Cornelia Funke'], status: 'reading' }], [book('p', { formats: ['paperback'] })])
    expect(updates.at(-1)![1].formats).toEqual(['paperback', 'storytel'])
  })

  it('leaves a book she marked Storytel 📖 read as read, and does not touch its pages', async () => {
    const { updates } = await run(
      [{ storytelId: 'st', title: 'Tintenherz', authors: ['Cornelia Funke'], status: 'reading', durationMs: 600 * 60_000 }],
      [read()],
    )
    for (const [, p] of updates) {
      expect(p.formats).toBeUndefined()
      expect(p.pages).toBeUndefined()
    }
    expect(updates.some(([, p]) => p.storytelId === 'st')).toBe(true)
  })
})
