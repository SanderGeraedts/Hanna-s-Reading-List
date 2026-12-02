import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { LETTERS, alphabetRounds, alphabetYear, pickLetter } = await import('./alphabet')
const { partyItems, partyNow } = await import('./challengeParty')

const read = (id: string, title: string, day: string, extra: Partial<Book> = {}): Book => ({
  id,
  title,
  authors: ['Someone'],
  color: '#888888',
  status: 'read',
  finished: [day],
  readCount: 1,
  addedAt: 0,
  ...extra,
})
const day = (month: number, d: number) => `2026-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
/** One book per letter, A on 1 Jan … Z on 26 Jan (or in the given month). */
const alphabet = (tag: string, month = 1) => LETTERS.map((l, i) => read(`${tag}${l}`, `${l} ${tag}`, day(month, i + 1)))

describe('A–Z rounds (29 Nov 2026)', () => {
  it('starts a fresh round once all 26 letters are done, counting only later books', () => {
    const shelf = [
      ...alphabet('one'),
      // the same day as Z, but before it in the fixed order: still round 1's (a second A)
      read('early-a', 'Again A', day(1, 26)),
      // the same day as Z, after it: round 2's
      read('zz', 'Zz top', day(1, 26)),
      read('extra-a', 'Another A', day(1, 27)),
      read('b2', 'Bees', day(2, 3)),
    ]
    const r = alphabetRounds(shelf, 2026, '2026-12-02')
    expect(r.finished).toHaveLength(1)
    expect(r.finished[0].done.size).toBe(26)
    expect(r.finished[0].completedOn).toBe('2026-01-26')
    expect(r.finished[0].options.get('A')?.map((b) => b.id)).toEqual(['oneA', 'early-a'])
    expect(r.current.round).toBe(2)
    expect([...r.current.done.keys()]).toEqual(['A', 'B', 'Z'])
    expect(r.current.pace).toBe('Round 2 · 3 of 26')
    expect(r.current.onTrack).toBe(true)
    // round 1 is what the rings and badges have always read
    expect(alphabetYear(shelf, 2026, '2026-12-02').done.size).toBe(26)
  })

  it('has one round, no kept ones, before the alphabet is full', () => {
    const r = alphabetRounds(alphabet('one').slice(0, 20), 2026, '2026-12-02')
    expect(r.finished).toEqual([])
    expect(r.current.round).toBe(1)
    expect(r.current.completedOn).toBeUndefined()
  })

  it('never counts a sleep read', () => {
    const shelf = alphabet('one').map((b) => (b.title.startsWith('Q') ? { ...b, sleepRead: true } : b))
    const r = alphabetRounds(shelf, 2026, '2026-12-02')
    expect(r.finished).toHaveLength(0)
    expect(r.current.done.has('Q')).toBe(false)
  })

  it('keeps a pick per round, so round 1 picks stay as they were', () => {
    const shelf = [...alphabet('one'), read('a2', 'Apples', day(3, 1)), read('a3', 'Acorns', day(3, 2))]
    const patch = pickLetter(shelf, 'title', 2026, 'A', 'a3', 2)
    expect(patch.get('a3')).toEqual({ alphabetPicks: ['title:2026-2:A'] })
    const picked = shelf.map((b) => ({ ...b, ...patch.get(b.id) }))
    const r = alphabetRounds(picked, 2026, '2026-12-02')
    expect(r.current.done.get('A')?.book.id).toBe('a3')
    expect(r.finished[0].done.get('A')?.book.id).toBe('oneA')
    expect(pickLetter(shelf, 'title', 2026, 'A', 'oneA').get('oneA')).toEqual({ alphabetPicks: ['title:2026:A'] })
  })

  it('parties for every finished alphabet, once', () => {
    const shelf = [...alphabet('one'), ...alphabet('two', 3)]
    const r = alphabetRounds(shelf, 2026, '2026-12-02')
    expect(r.finished.map((x) => x.completedOn)).toEqual(['2026-01-26', '2026-03-26'])
    expect(r.current.round).toBe(3)
    const items = partyItems(shelf, '2026-12-02').filter((i) => i.id.startsWith('az:title'))
    expect(items.map((i) => i.id)).toEqual(['az:title:2026:1', 'az:title:2026:2'])
    expect(partyNow(items, ['az:title:2026:1']).show[0].text).toMatch(/round 2.*fresh A–Z round/)
  })
})
