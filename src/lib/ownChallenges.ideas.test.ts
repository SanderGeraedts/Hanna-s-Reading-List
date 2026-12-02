import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  CHALLENGE_IDEAS,
  bookPages,
  challengeBooks,
  cleanChallenges,
  coverColour,
  inYear,
  ruleOptions,
  ruleText,
  showsIn,
} from './ownChallenges'
import type { OwnChallenge } from './ownChallenges'
import { challengeRings } from './challengeRings'

/** Ready-made ideas and "repeat every year" for her own challenges (Hanna, 29 November 2026). */

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A. Writer'],
  color: '#335577',
  status: 'read',
  addedAt: 0,
  finished: ['2027-05-01'],
  ...extra,
})

const challenge = (extra: Partial<OwnChallenge>): OwnChallenge => ({ id: 'c1', name: 'Mine', target: 3, year: 2027, rule: 'any', ...extra })

describe('ready-made ideas', () => {
  it('each one is a challenge the cleaner keeps, with a value its rule offers', () => {
    for (const idea of CHALLENGE_IDEAS) {
      // "finish a series I started" leaves the series for her to pick
      if (idea.preset.rule === 'finishseries') continue
      const c = { ...idea.preset, id: 'idea1', year: 2027 }
      expect(cleanChallenges([c]), idea.label).toEqual([c])
      if (idea.preset.value && idea.preset.rule !== 'format')
        expect(ruleOptions(idea.preset.rule, []).map((o) => o.value), idea.label).toContain(idea.preset.value)
    }
  })

  it('a blue cover counts light and dark blue, not red', () => {
    const c = challenge({ rule: 'colour', value: 'blue' })
    const books = [book('blue', { color: '#2050d0' }), book('navy', { color: '#0a1a50' }), book('red', { color: '#d02020' })]
    expect(coverColour(books[1])).toBe('blue')
    expect(challengeBooks(c, books).map((b) => b.id).sort()).toEqual(['blue', 'navy'])
    expect(ruleText(c, books)).toBe('Books with a blue cover')
  })

  it('under 200 pages counts listening by the page estimate', () => {
    const c = challenge({ rule: 'short', value: '200' })
    // 280 minutes ≈ 160 pages; 420 minutes ≈ 240 pages
    const books = [
      book('thin', { pages: 150 }),
      book('thick', { pages: 400 }),
      book('shortListen', { minutes: 280, formats: ['audiobook'] }),
      book('longListen', { minutes: 420, formats: ['audiobook'] }),
      book('unknown'),
    ]
    expect(bookPages(books[2])).toBe(160)
    expect(challengeBooks(c, books).map((b) => b.id).sort()).toEqual(['shortListen', 'thin'])
    expect(challengeBooks(challenge({ rule: 'long', value: '300' }), books).map((b) => b.id)).toEqual(['thick'])
    expect(ruleText(c, books)).toBe('Books under 200 pages')
  })
})

describe('repeat every year', () => {
  const yearly = challenge({ repeat: true, target: 2 })

  it('is kept by the cleaner, and dropped on a book a month or an until-the-goal one', () => {
    expect(cleanChallenges([yearly])).toEqual([yearly])
    expect(cleanChallenges([{ ...yearly, untilDone: true }])[0]).not.toHaveProperty('repeat')
    expect(cleanChallenges([{ ...yearly, kind: 'monthly', months: {} }])[0]).not.toHaveProperty('repeat')
    expect(cleanChallenges([{ ...challenge({}), repeat: 'yes' }])[0]).not.toHaveProperty('repeat')
  })

  it('shows in its first year and every year after, counting that year only', () => {
    expect(showsIn(yearly, 2026, [], 2028)).toBe(false)
    expect(showsIn(yearly, 2027, [], 2028)).toBe(true)
    expect(showsIn(yearly, 2030, [], 2028)).toBe(true)
    const books = [book('a', { finished: ['2027-02-01'] }), book('b', { finished: ['2028-03-01'] }), book('c', { finished: ['2028-04-01'], sleepRead: true })]
    expect(challengeBooks(inYear(yearly, 2028), books).map((b) => b.id)).toEqual(['b'])
    expect(inYear(challenge({}), 2028).year).toBe(2027)
    const ring = challengeRings({ books, year: 2028, goal: null, own: [yearly], today: '2028-05-01' }).find((r) => r.id === 'own:c1')
    expect(ring).toMatchObject({ done: 1, goal: 2 })
  })
})
