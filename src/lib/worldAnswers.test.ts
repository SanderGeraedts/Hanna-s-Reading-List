import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from './library'
import { ANSWERS_FROM, comesUp, fits, heavy, light, sandWords, shortTitle, villagersOn, worldAnswer } from './worldAnswers'
import { NO_MARK, answersToday, markSeen, readMark, writeMark } from './worldAnswersMark'
import type { AnswerMark } from './worldAnswersMark'

/** Her worlds answer a book she just finished (T-0295, D-0175). Made-up books. */

const DAY_MS = 86_400_000
const plus = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10)
const read = (id: string, title: string, day: string, extra: Partial<Book> = {}): Book =>
  ({ id, title, authors: ['A'], color: '#5f8f8b', status: 'read', addedAt: 1, pages: 200, genres: ['Fiction'], started: [day], finished: [day], readingLog: { [day]: 1 }, ...extra }) as Book
/** A year of books that builds a street of shops; none of them fits a world. */
const STREET = Array.from({ length: 60 }, (_, i) => read(`s${i}`, `Plain ${i}`, plus('2026-01-05', i * 5), { addedAt: i }))
/** An id whose roll comes up on this day, or one whose roll doesn't. */
const idFor = (day: string, up = true, from = 0) => {
  for (let i = from; ; i++) if (comesUp(`b${i}`, day) === up) return `b${i}`
}
const D = '2027-02-10'
const lucky = (title: string, day = D, extra: Partial<Book> = {}, from = 0) => read(idFor(day, true, from), title, day, extra)
const look = (books: Book[], today = D, mark: AnswerMark = NO_MARK, more = {}) => worldAnswer({ books, today, mark, ...more })
const worldOf = (b: Book, books = STREET) => look([...books, b])?.answer.world ?? null

describe('which world answers', () => {
  it('an animal of the village: its neighbour reads it aloud at its own door, to another one', () => {
    const { answer, waiting } = look([...STREET, lucky('The Fox in the Snow')])!
    expect(waiting).toBe(true)
    expect(answer.world).toBe('village')
    expect(answer.reader?.animal).toBe('fox')
    expect(answer.listener!.animal).not.toBe('fox')
    expect(answer.words).toBe(`${answer.reader!.first} is reading The Fox in the Snow to ${answer.listener!.first}. They take their time.`)
    const playful = look([...STREET, lucky('The Fox in the Snow', D, { genres: ["Children's stories"] })])!.answer
    expect(playful.words).toBe(`${playful.reader!.first} is reading The Fox in the Snow to ${playful.listener!.first}. The fox is his favourite.`)
    expect(villagersOn(STREET, undefined, D).map((v) => v.stop)).toContain(answer.reader!.stop)
    expect(answer.colour).toBe('#5f8f8b')
  })
  it('the sea lies in the aquarium, a cosy one in the nook, anything else gives nothing', () => {
    expect(look([lucky('The Salt Island')])!.answer.words).toBe('The Salt Island lies open on the sand. The fish came to look.')
    expect(look([lucky('The Tea Garden')])!.answer.words).toBe('The cat fell asleep beside The Tea Garden. It is warm there.')
    expect(look([lucky('The Tea Garden', D, { genres: ['Cosy fantasy'] })])!.answer.words).toBe('The cat fell asleep on page 12 of The Tea Garden. It is warm there.')
    expect(worldOf(lucky('Letters'))).toBeNull()
  })
  it('without a fox’s house: the next that fits, or none', () => {
    expect(villagersOn([], undefined, D)).toEqual([])
    expect(worldOf(lucky('The Fox in the Snow'), [])).toBeNull()
    expect(worldOf(lucky('The Fox and the Lighthouse'), [])).toBe('aquarium')
    expect(worldOf(lucky('The Fox in the Tea Room', D, { genres: ['Cosy fantasy'] }), [])).toBe('nook')
    // another animal of the title that does live there
    const there = villagersOn(STREET, undefined, D).map((v) => v.animal)
    const gone = ['owl', 'hedgehog', 'mouse', 'seal', 'rabbit', 'badger', 'bear', 'cat', 'fox', 'squirrel'].find((a) => !there.includes(a))!
    expect(gone).toBeTruthy()
    expect(look([...STREET, lucky(`The ${gone} and the fox`)])!.answer.reader!.animal).toBe('fox')
  })
  it('a house built afterwards doesn’t move what waits', () => {
    const b = lucky('The Fox in the Snow')
    const first = look([...STREET, b])!.answer
    const more = Array.from({ length: 50 }, (_, i) => read(`n${i}`, `Newer ${i}`, plus(D, 1 + i), { addedAt: 100 + i }))
    expect(look([...STREET, b, ...more], plus(D, 60))!.answer).toEqual(first)
  })
  it('the nook only from 1 January 2027', () => {
    const b = read('x', 'The Tea Garden', '2026-12-31')
    expect(look([b], '2026-12-31', NO_MARK, { all: true })).toBeNull()
    expect(look([b], '2027-01-01', NO_MARK, { all: true })!.answer.world).toBe('nook')
  })
})

describe('whole words, in three languages', () => {
  const animals = (title: string, genres: string[] = []) => fits(read('x', title, D, { genres })).animals
  it.each([
    ['The Fox in the Snow', 'fox'], ['De vos en het meisje', 'vos→fox'], ['Der Fuchs', 'fox'], ['Een beer op reis', 'bear'], ['Der Bär', 'bear'], ['DE UIL', 'owl'],
    ['Die Eule und ich', 'owl'], ['Het eekhoorntje', 'squirrel'], ['Das Eichhörnchen', 'squirrel'], ['Der Igel', 'hedgehog'], ['Fox’s Garden', 'fox'], ['Der Ba\u0308r', 'bear'],
  ])('%s', (title, animal) => expect(animals(title)).toEqual([animal.split('→').at(-1)]))
  it.each(['Foxglove Summer', 'Das Haus am Ende', 'A Beer in Berlin', 'The Bar', 'Beary', 'Catch', 'The Catcher', 'Navy Seals', 'Maus im Haus?'.replace('Maus im ', '')])('no animal in %s', (title) => expect(animals(title)).toEqual([]))
  it('in their order, the title before the genres', () => {
    expect(animals('The Owl and the Bear', ['Foxes'])).toEqual(['owl', 'bear', 'fox'])
  })
  it('the sea and the cosy ones', () => {
    const f = (title: string, genres: string[] = []) => fits(read('x', title, D, { genres }))
    for (const t of ['The Sea Keeper', 'De vuurtoren', 'Die Insel', 'Het eiland', 'Ein Haus am Meer', 'Mermaids']) expect(f(t).sea, t).toBe(true)
    for (const t of ['Nooit meer', 'Season', 'Leadership', 'Friendship', 'Seasick']) expect(f(t).sea, t).toBe(false)
    for (const t of ['The Tea Shop', 'De theetuin en de thee', 'Winter', 'Ein Garten', 'Gemütlich']) expect(f(t).cosy, t).toBe(true)
    for (const t of ['Team', 'Steam', 'Gardenia']) expect(f(t).cosy, t).toBe(false)
    expect(f('Plain', ['Cozy mystery']).cosy).toBe(true)
  })
})

describe('a sad or heavy book never gets a jolly line', () => {
  it.each([
    ['The Bear', { genres: ['Horror'] }], ['The Island', { genres: ['Historical fiction', 'World War, 1939-1945'] }], ['A Fox I Knew', { genres: ['Memoir'] }], ['The Garden', { genres: ['Grief'] }],
    ['The Cat', { genres: ['Oorlog'] }], ['Der Fuchs', { genres: ['Krieg'] }], ['Murder on the Island', {}], ['De dood van een vos', {}], ['Der tote Fuchs', {}], ['Maus', { genres: ['Comics'] }],
    ['Of Mice and Men', {}], ['The Fox', { genres: ['Thriller'] }], ['The Sea House', { description: 'After her mother is terminally ill, she returns.' }], ['Het eiland', { description: 'Een verhaal over de oorlog.' }],
    ...['The Island of Sea Women', 'The Travelling Cat Chronicles', 'If Cats Disappeared from the World', 'Sea Prayer', 'The Island of Missing Trees: A Novel', 'Shutter Island', 'The Winter Soldier', 'De wintersoldaat', 'Der Wintersoldat', 'Migrations', 'Das Meer der Flüchtlinge', 'Begrafenis op het eiland'].map((t) => [t, {}]),
    ['The Lighthouse', { description: 'She has three months to live.' }], ['Het eiland', { description: 'Hij is stervende.' }], ['Die Insel', { description: 'Ein Soldat kehrt heim.' }],
    ['The Tea Garden', { reactions: ['cried'] }], ['The Tea Garden', { reactions: ['heartbreak'] }],
  ] as Array<[string, Partial<Book>]>)('%s %o', (title, extra) => {
    const b = read('x', title, D, extra)
    expect(heavy(b)).toBe(true)
    expect(fits(b)).toEqual({ animals: [], sea: false, cosy: false })
  })
  it('but a cosy crime may, and "warm", "award" and "toddler" are no war or Tod', () => {
    for (const [t, genres] of [['The Cat Next Door', ['Cosy crime']], ['A Warm Fox', ['Award winners']], ['The Toddler and the Owl', ['Fiction']]] as const) expect(heavy(read('x', t, D, { genres: [...genres] })), t).toBe(false)
  })
  it('a children’s book with a sad word in what it is about gets the gentle line, a happy one keeps the playful one (T-0315)', () => {
    const kid = (description?: string) => read('x', 'The Fox and the Island', D, { genres: ["Children's fiction"], ...(description && { description }) })
    for (const d of [
      'The old cat is dead tired and says goodbye.', 'War is coming, and the boy must leave his fox behind.', 'They flee from the destruction of their burrow.', 'Then the fox dies.', 'After she lost her best friend she runs away.',
      'De vos neemt afscheid.', 'Opa is overleden.', 'Ein Abschied am Meer.', 'Der Fuchs ist gestorben.',
    ]) {
      expect(heavy(kid(d)), d).toBe(false)
      expect(light(kid(d)), d).toBe(false)
    }
    for (const d of [undefined, 'A fox finds a warm scarf and a friend.', 'Der Fuchs war müde. Dies ist ein lustiges Buch, das die Kinder lieben.', 'De vos is in de war en zoekt tot de avond.', 'An award for a toddler who studies.']) expect(light(kid(d)), d ?? 'none').toBe(true)
    expect(look([lucky('The Salt Island', D, { genres: ["Children's fiction"], description: 'A last goodbye.' })])!.answer.words).toBe('The Salt Island lies open on the sand. The fish came to look.')
    // known ones, also without anything written about them
    for (const t of ['Goodbye, Mog', 'Goodbye Mog', 'Pax', 'Watership Down']) expect(heavy(read('x', t, D, { genres: ["Children's fiction"] })), t).toBe(true)
  })
  it('one whose genres nobody looked up yet waits with its answer', () => {
    expect(worldOf(lucky('The Salt Island', D, { genres: undefined }))).toBeNull()
    expect(worldOf(lucky('The Salt Island', D, { genres: [] }))).toBe('aquarium')
  })
})

describe('now and then', () => {
  it('about one in three, the same every time', () => {
    const n = Array.from({ length: 6000 }, (_, i) => comesUp(`id-${i}`, plus(D, i % 200))).filter(Boolean).length
    expect(n / 6000).toBeGreaterThan(0.31)
    expect(n / 6000).toBeLessThan(0.36)
    const b = read(idFor(D, false), 'The Salt Island', D)
    expect(look([b])).toBeNull()
  })
  it('books finished before it goes live give nothing, however long ago they were noted', () => {
    expect(ANSWERS_FROM).toBe('2027-01-01')
    for (const day of ['2026-12-31', '2026-06-01', '2020-01-01']) expect(look([lucky('The Salt Island', day)], '2027-01-05'), day).toBeNull()
    expect(look([lucky('The Salt Island', '2027-01-01')], '2027-01-01')).not.toBeNull()
  })
  it('a day that is still to come waits for it', () => expect(look([lucky('The Salt Island', plus(D, 3))])).toBeNull())
  it('the same with her books in any order', () => {
    const books = [...STREET, lucky('The Salt Island'), lucky('The Tea Garden', plus(D, 1))]
    expect(look([...books].reverse(), plus(D, 5))).toEqual(look(books, plus(D, 5)))
  })
})

describe('nothing is missed, nothing repeats', () => {
  const sea = lucky('The Salt Island')
  const key = look([sea])!.answer.key
  it('sixty days unopened: the same, with no number or day in it', () => {
    const now = look([sea], plus(D, 60))!
    expect(now).toEqual(look([sea]))
    expect(`${now.answer.words}${now.answer.name}`).not.toMatch(/\d/)
  })
  it('seen: it stays that day and then the world is as before, for good', () => {
    const mark = markSeen(NO_MARK, key, plus(D, 2))
    expect(look([sea], plus(D, 2), mark)).toEqual({ answer: look([sea])!.answer, waiting: false })
    for (const n of [3, 4, 400]) expect(look([sea], plus(D, n), mark), `${n}`).toBeNull()
  })
  it('the same reading not even after she corrects its day, on any day', () => {
    const mark = markSeen(NO_MARK, key, D)
    for (let i = -20; i < 20; i++) expect(look([{ ...sea, finished: [plus(D, i)] }], plus(D, 30), mark)).toBeNull()
  })
  it('a reread may give another one', () => {
    let day = plus(D, 40)
    while (!comesUp(sea.id, day)) day = plus(day, 1)
    const again = look([{ ...sea, finished: [D, day] }], day, markSeen(NO_MARK, key, D))!
    expect(again.waiting).toBe(true)
    expect(again.answer.key).not.toBe(key)
  })
  it('one waits at most: what she finishes meanwhile gives none, and never pushes it aside', () => {
    const tea = lucky('The Tea Garden', plus(D, 3))
    const early = lucky('The Pirate', plus(D, -3), {}, 500)
    const mark: AnswerMark = { wait: key, seen: [] }
    expect(look([sea, tea, early], plus(D, 5), mark)!.answer.key).toBe(key)
    const seen = markSeen(mark, key, plus(D, 5))
    expect(look([sea, tea, early], plus(D, 5), seen)!.answer.key).toBe(key)
    expect(look([sea, tea, early], plus(D, 6), seen)).toBeNull()
    // one she finishes later has its own again
    const later = lucky('Mermaids', plus(D, 9), {}, 900)
    expect(look([sea, tea, early, later], plus(D, 9), seen)!.answer.title).toBe('Mermaids')
  })
  it('deleted, no longer finished or changed: no scene and no dot stays behind', () => {
    const mark: AnswerMark = { wait: key, seen: [] }
    expect(look([], D, mark)).toBeNull()
    expect(look([{ ...sea, status: 'reading', finished: [] }], D, mark)).toBeNull()
    // the app leaves the finish day in a book she sets back
    for (const status of ['reading', 'want', 'paused', 'dnf'] as const) {
      expect(look([{ ...sea, status }], D, mark), status).toBeNull()
      expect(look([{ ...sea, status }], D, markSeen(mark, key, D)), status).toBeNull()
    }
    expect(look([{ ...sea, finished: undefined }], D, mark)).toBeNull()
    expect(look([{ ...sea, title: 'Letters' }], D, mark)).toBeNull()
    expect(look([{ ...sea, genres: ['Horror'] }], D, mark)).toBeNull()
    // the next one takes its turn then
    expect(look([lucky('The Tea Garden', D, {}, 300)], D, mark)!.answer.world).toBe('nook')
    // and one she had seen today goes with its book
    expect(look([], D, markSeen(mark, key, D))).toBeNull()
    expect(look([{ ...sea, genres: ['Horror'] }], D, markSeen(mark, key, D))).toBeNull()
  })
  it('odd days in a book are left alone', () => {
    expect(look([{ ...sea, finished: ['', 'x', null as unknown as string, '2027-2-1'] }])).toBeNull()
  })
  it('a clock that once ran years ahead doesn’t hold the next one back', () => {
    const mark: AnswerMark = { seen: ['["old",0]'], on: '2031-01-01' }
    expect(look([sea], D, mark)!.waiting).toBe(true)
  })
})

describe('the words', () => {
  it('are playful only for a clearly light book, in three languages', () => {
    const l = (title: string, genres: string[]) => light(read('x', title, D, { genres }))
    for (const g of ["Children's fiction", 'Picture books', 'Humour', 'Humor', 'Fairy tales', 'Cozy mystery', 'Kinderboeken', 'Prentenboek', 'Sprookjes', 'Kinderbuch', 'Märchen', 'Romantic comedy']) expect(l('The Sea', [g]), g).toBe(true)
    for (const g of ['Fiction', 'Fantasy', 'Literary fiction', 'Young adult', 'Black humor', 'Dark fairy tale', 'Classic']) expect(l('The Sea', [g]), g).toBe(false)
    expect(l('A Cosy Winter', ['Fiction'])).toBe(true)
    expect(l('It’s Kind of a Funny Story', ['Fiction'])).toBe(false)
  })
  it('fit the number of fish that look, by day and at night', () => {
    const say = (light: boolean, n: number, night = false) => sandWords({ title: 'X', light }, n, night).replace('X lies open on the sand.', '').trim()
    expect([0, 1, 2, 3, 5].map((n) => say(false, n))).toEqual(['', 'A fish came to look.', 'Two fish came to look.', 'The fish came to look.', 'The fish came to look.'])
    expect([1, 2, 3].map((n) => say(true, n))).toEqual(['A fish came to see the pictures.', 'Two fish came to see the pictures.', 'Everyone wants to see the pictures.'])
    expect([1, 2, 3].map((n) => say(true, n, true))).toEqual(['A fish stayed up to see the pictures.', 'Two fish stayed up to see the pictures.', 'Some fish stayed up to see the pictures.'])
    expect(say(false, 1, true)).toBe('A fish came to look.')
  })
  it('end a title well: no double full stop, whole words, no ": A Novel"', () => {
    const nook = (title: string) => look([lucky(title, D, { genres: ['Cosy'] })])!.answer
    expect(nook('Who Stole the Tea?').words).toBe('The cat fell asleep on page 12 of Who Stole the Tea? It is warm there.')
    expect(nook('Who Stole the Tea?').name).toBe('Who Stole the Tea, open on the daybed, the cat asleep beside it')
    expect(nook('The Tea Garden of Mrs. Applewood and Her Seven Neighbours').words).toBe('The cat fell asleep on page 12 of The Tea Garden of Mrs. Applewood and Her… It is warm there.')
    for (const t of ['The Whale: A Novel', 'The Whale (a novel)', 'The Whale - A Novel', 'The Whale: Een roman', 'The Whale: roman', 'The Whale. Roman'.replace('.', ':'), 'The Whale – Ein Roman', 'The Whale, a novel']) expect(shortTitle(t), t).toBe('The Whale')
    for (const t of ['A Novel', 'The Roman', 'My First Novel', 'Tea!']) expect(shortTitle(t)).toBe(t)
    expect(shortTitle('The Lighthouse, the Harbour and the Sea, Again')).toBe('The Lighthouse, the Harbour and the Sea…')
    expect(shortTitle('The Lighthouse at the End (The Harbour Series, Book 4)')).toBe('The Lighthouse at the End…')
    for (const t of ['The Tea Garden...', 'Tea!', 'Tea?', 'Tea for Everybody in the Whole of the Wide, Wide World', 'Tea.']) expect(nook(t).words + nook(t).name, t).not.toMatch(/[?!…]\.|\.\.(?!\.)[^.]*\.\.\.\.|[?!…],|,,/)
  })
  it('cut a title after 40 letters, whole letters only', () => {
    expect(shortTitle('x'.repeat(40))).toBe('x'.repeat(40))
    expect(shortTitle(`${'x'.repeat(39)} yz`)).toBe(`${'x'.repeat(39)}…`)
    expect(shortTitle('🦊'.repeat(41))).toBe(`${'🦊'.repeat(40)}…`)
    const { answer } = look([lucky(`The Island of ${'very '.repeat(20)}long names`)])!
    expect(answer.words.length).toBeLessThan(110)
  })
  it('a book without a proper colour still has one', () => {
    for (const color of ['', 'red', undefined, 'url(x)']) expect(look([lucky('The Salt Island', D, { color: color as string })])!.answer.colour).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('today', () => {
  it('is the Dutch day, or the device’s own where that is still the day before, around New Year too', () => {
    const at = (tz: string, iso: string) => {
      const now = new Date(iso)
      const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now).split('-').map(Number)
      // the zone can't be changed inside a test worker on every system: the device's own day is given here
      vi.spyOn(now, 'getFullYear').mockReturnValue(y)
      vi.spyOn(now, 'getMonth').mockReturnValue(m - 1)
      vi.spyOn(now, 'getDate').mockReturnValue(d)
      return answersToday(now)
    }
    expect(at('Europe/Amsterdam', '2026-12-31T22:59:00Z')).toBe('2026-12-31')
    expect(at('Europe/Amsterdam', '2026-12-31T23:00:00Z')).toBe('2027-01-01')
    expect(at('UTC', '2026-12-31T23:30:00Z')).toBe('2026-12-31')
    expect(at('Pacific/Kiritimati', '2026-12-31T11:00:00Z')).toBe('2026-12-31')
    expect(at('America/Los_Angeles', '2027-01-01T06:00:00Z')).toBe('2026-12-31')
  })
})

describe('the mark on this device', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.unstubAllGlobals())
  it('is kept apart for every account, and nonsense in it is read as nothing', () => {
    writeMark('a', markSeen(NO_MARK, 'k', D))
    expect(readMark('a')).toEqual({ seen: ['k'], on: D })
    expect(readMark('b')).toEqual(NO_MARK)
    expect(readMark(null)).toEqual(NO_MARK)
    for (const text of ['{', 'null', '[]', '{"seen":3,"on":"x","wait":4}']) {
      localStorage.setItem('hannas-reading-list:world-answers:c', text)
      expect(readMark('c')).toEqual({ seen: [] })
    }
  })
  it('stays small', () => {
    let mark = NO_MARK
    for (let i = 0; i < 200; i++) mark = markSeen(mark, `k${i}`, D)
    expect(mark.seen).toHaveLength(60)
    expect(mark.seen.at(-1)).toBe('k199')
  })
  it('with blocked storage it holds for this visit', () => {
    // a storage of its own, so the others keep the real one in any order
    const blocked = () => { throw new Error('blocked') }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    expect(readMark('z')).toEqual(NO_MARK)
    writeMark('z', markSeen(NO_MARK, 'k', D))
    expect(readMark('z').seen).toEqual(['k'])
  })
})
