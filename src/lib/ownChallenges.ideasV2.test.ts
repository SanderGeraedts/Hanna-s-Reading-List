import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  ALL_RULES,
  CHALLENGE_IDEAS,
  IDEA_GROUPS,
  RULES,
  RULE_LABELS,
  challengeBooks,
  challengeDone,
  cleanChallenges,
  ideaPreset,
  needsValue,
  ruleOptions,
  ruleText,
  titleHas,
} from './ownChallenges'
import type { OwnChallenge } from './ownChallenges'
import { ownFits } from './challengeFits'

/** Challenge ideas v2 (Hanna, 2 December 2026): only what the app can check by itself. */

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
const ids = (books: Book[]) => books.map((b) => b.id).sort()

describe('the ideas list', () => {
  it('has her four groups and no cover colours', () => {
    expect(IDEA_GROUPS.map((g) => g.label)).toEqual(['About the book', 'About my pile', 'About how I read', 'Fun & seasonal'])
    expect(CHALLENGE_IDEAS.some((i) => i.preset.rule === 'colour')).toBe(false)
    expect(RULES).not.toContain('colour')
  })

  it('every new rule has a label, and its value comes from its options', () => {
    for (const r of RULES) expect(RULE_LABELS[r]).toBeTruthy()
    for (const idea of CHALLENGE_IDEAS) {
      const { rule, value } = idea.preset
      if (needsValue(rule) && value && ['quick', 'before', 'titleword', 'short', 'long'].includes(rule))
        expect(ruleOptions(rule, []).map((o) => o.value), idea.label).toContain(value)
    }
  })

  it('"in one month" ideas take the month they are picked in', () => {
    const pile = CHALLENGE_IDEAS.find((i) => i.label === '3 books from my pile in one month')!
    expect(ideaPreset(pile, '2026-12-02')).toMatchObject({ rule: 'pile', target: 3, month: '12' })
    const hours = CHALLENGE_IDEAS.find((i) => i.label === 'Listen to 10 hours in one month')!
    expect(ideaPreset(hours, '2027-03-15')).toMatchObject({ unit: 'hours', target: 10, month: '03' })
  })
})

describe('an old cover-colour challenge', () => {
  it('still saves and counts, though the form no longer offers it', () => {
    const blue = challenge({ rule: 'colour', value: 'blue', and: 'rating4' })
    const pinkAnd = challenge({ id: 'c2', rule: 'rating4', and: 'colour', andValue: 'pink' })
    expect(cleanChallenges([blue, pinkAnd])).toEqual([blue, pinkAnd])
    expect(ALL_RULES).toContain('colour')
    const books = [book('blue', { color: '#2050d0', rating: 5 }), book('red', { color: '#d02020', rating: 5 })]
    expect(ids(challengeBooks(blue, books))).toEqual(['blue'])
  })
})

describe('one month only', () => {
  it('counts only finishes in that month, and says so', () => {
    const c = challenge({ rule: 'any', month: '12' })
    const books = [book('dec', { finished: ['2027-12-03'] }), book('nov', { finished: ['2027-11-30'] }), book('lastDec', { finished: ['2026-12-10'] })]
    expect(ids(challengeBooks(c, books))).toEqual(['dec'])
    expect(ruleText(c, books)).toBe('Any book you finish, in December')
  })

  it('counts hours listened in that month only', () => {
    const c = challenge({ rule: 'any', unit: 'hours', target: 10, month: '03' })
    const audio = book('a', { minutes: 600, readingLog: { '2027-03-02': 0.5, '2027-04-02': 0.5 }, finished: ['2027-04-02'] })
    expect(challengeDone(c, challengeBooks(c, [audio]), [audio])).toBe(5)
  })

  it('is kept by the cleaner, but not on a book a month or until the goal, and not a bad month', () => {
    expect(cleanChallenges([challenge({ month: '07' })])[0].month).toBe('07')
    expect(cleanChallenges([challenge({ month: '13' })])[0]).not.toHaveProperty('month')
    expect(cleanChallenges([challenge({ month: '07', untilDone: true })])[0]).not.toHaveProperty('month')
    expect(cleanChallenges([challenge({ month: '07', kind: 'monthly', months: {} })])[0]).not.toHaveProperty('month')
    // a challenge without it stays byte for byte what it was
    expect(JSON.stringify(cleanChallenges([challenge({})]))).toBe(JSON.stringify([challenge({})]))
  })
})

describe('an author new to me', () => {
  const c = challenge({ rule: 'newauthor' })
  const books = [
    book('old', { authors: ['Jane Austen'], finished: ['2025-01-01'] }),
    book('again', { authors: ['Jane Austen'], finished: ['2027-02-01'] }),
    book('first', { authors: ['Ali Smith'], finished: ['2027-03-01'] }),
    book('second', { authors: ['Ali Smith'], finished: ['2027-04-01'] }),
    book('undated', { authors: ['Old Friend'], readCount: 1, finished: undefined }),
    book('friendAgain', { authors: ['Old Friend'], finished: ['2027-05-01'] }),
    book('pile', { authors: ['Brand New'], status: 'reading', finished: undefined }),
    book('pileKnown', { authors: ['Ali Smith'], status: 'reading', finished: undefined }),
  ]
  it('counts only the first book she finished by that author', () => {
    expect(ids(challengeBooks(c, books))).toEqual(['first'])
    expect(ruleText(c, books)).toBe('Books by an author new to you')
  })
  it('suggests a pile book by an author she has never finished', () => {
    expect(ownFits(books, c, '2027-06-01').map((f) => f.book.id)).toEqual(['pile'])
  })
})

describe('set in a new country', () => {
  const c = challenge({ rule: 'newcountry' })
  it('counts a book that brought a country no earlier book had', () => {
    const books = [
      book('fr1', { places: ['France'], finished: ['2026-01-01'] }),
      book('fr2', { places: ['France'], finished: ['2027-02-01'] }),
      book('pe', { places: ['Peru', 'France'], finished: ['2027-03-01'] }),
      book('nowhere', { places: [], finished: ['2027-03-02'] }),
    ]
    expect(ids(challengeBooks(c, books))).toEqual(['pe'])
    expect(ruleText(c, books)).toBe('Books set in a country new to you')
  })
})

describe('from my Someday shelf', () => {
  const c = challenge({ rule: 'someday', year: 2026 })
  it('counts a book started while it rested on Someday, not one from the pile', () => {
    const books = [
      // added before the big move, not in Up next: on Someday, then started
      book('someday', { addedAt: new Date(2026, 5, 1).getTime(), started: ['2026-12-05'], finished: ['2026-12-09'] }),
      // moved to the pile first
      book('moved', { addedAt: new Date(2026, 5, 1).getTime(), pileFrom: '2026-12-03', started: ['2026-12-05'], finished: ['2026-12-09'] }),
      // read before Someday began
      book('before', { addedAt: new Date(2026, 5, 1).getTime(), started: ['2026-10-01'], finished: ['2026-10-09'] }),
    ]
    expect(ids(challengeBooks(c, books))).toEqual(['someday'])
    expect(ruleText(c, books)).toBe('Books from your Someday shelf')
  })
})

describe('read quickly', () => {
  const c = challenge({ rule: 'quick', value: '3' })
  it('counts a finish less than 3 days after its start', () => {
    const books = [
      book('two', { started: ['2027-05-01'], finished: ['2027-05-03'] }),
      book('three', { started: ['2027-05-01'], finished: ['2027-05-04'] }),
      book('noStart', { finished: ['2027-05-04'] }),
      // a slow first read, a quick re-read this year
      book('reread', { started: ['2026-01-01', '2027-06-01'], finished: ['2026-03-01', '2027-06-02'] }),
    ]
    expect(ids(challengeBooks(c, books))).toEqual(['reread', 'two'])
    expect(ruleText(c, books)).toBe('Books read in under 3 days')
  })
})

describe('published before', () => {
  it('counts books from before that year', () => {
    const c = challenge({ rule: 'before', value: '1950' })
    const books = [book('old', { year: 1813 }), book('edge', { year: 1950 }), book('pub', { published: '1937-09-21' }), book('none')]
    expect(ids(challengeBooks(c, books))).toEqual(['old', 'pub'])
    expect(ruleText(c, books)).toBe('Books published before 1950')
  })
})

describe('a word in the title', () => {
  it('matches whole words, plurals and -y, any case', () => {
    expect(titleHas('The Snowy Day', 'winter')).toBe(true)
    expect(titleHas('A Christmas Carol', 'winter')).toBe(true)
    expect(titleHas('Icebreaker', 'winter')).toBe(false)
    expect(titleHas('Practice', 'winter')).toBe(false)
    expect(titleHas('Beach Read', 'summer')).toBe(true)
    expect(titleHas('Heartstopper', 'love')).toBe(false)
    expect(titleHas('Hearts and Bones', 'love')).toBe(true)
    expect(titleHas('Anything', 'nonsense')).toBe(false)
  })
  it('counts the winter idea only in December', () => {
    const idea = CHALLENGE_IDEAS.find((i) => i.preset.value === 'winter')!
    const c = { ...idea.preset, id: 'w1', year: 2027 }
    const books = [book('dec', { title: 'Winter Garden', finished: ['2027-12-20'] }), book('jan', { title: 'Winter Garden 2', finished: ['2027-01-20'] })]
    expect(ids(challengeBooks(c, books))).toEqual(['dec'])
    expect(ruleText(c, books)).toBe('Books with a winter word in the title, in December')
  })
})

describe('spooky', () => {
  it('counts Horror, and ghostly or gothic tropes', () => {
    const c = challenge({ rule: 'spooky', month: '10' })
    const books = [
      book('horror', { genres: ['Horror'], finished: ['2027-10-02'] }),
      book('gothic', { tropes: ['Gothic manor'], finished: ['2027-10-03'] }),
      book('cosy', { genres: ['Romance'], finished: ['2027-10-04'] }),
      book('june', { genres: ['Horror'], finished: ['2027-06-04'] }),
    ]
    expect(ids(challengeBooks(c, books))).toEqual(['gothic', 'horror'])
    expect(ruleText(c, books)).toBe('Spooky books, in October')
  })
})
