import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { HOLIDAY_REMINDER, REMINDER_MESSAGE, amsterdamDay, amsterdamHour, dayVariant, readOn, reminderMessage as wordsOfTheDay, shorten, streakBefore, streakBook } from './reminder'
import type { ReminderExtras } from './reminder'

/** The first wording of each kind (the words from before 2 December 2026); the daily change is tested at the end. */
const reminderMessage = (library: Book[] | null, day: string, extra: ReminderExtras = {}) => wordsOfTheDay(library, day, { variant: 0, ...extra })

const book = (extra: Partial<Book>): Book => ({ id: 'b', title: 'B', authors: [], color: '#888', status: 'reading', addedAt: 0, pileFrom: '2026-12-01', ...extra })

describe('reading reminder (#163)', () => {
  it('uses the day and hour in Amsterdam, summer and winter', () => {
    // 18:30 UTC in July is 20:30 in Amsterdam; in January it's 19:30
    expect(amsterdamHour(new Date(Date.UTC(2026, 6, 1, 18, 30)))).toBe(20)
    expect(amsterdamHour(new Date(Date.UTC(2026, 0, 15, 18, 30)))).toBe(19)
    // 23:30 UTC on 31 Dec is already New Year's Day in Amsterdam
    expect(amsterdamDay(new Date(Date.UTC(2026, 11, 31, 23, 30)))).toBe('2027-01-01')
  })

  it('reminds only when nothing was read or finished that day', () => {
    expect(readOn([book({ readingLog: { '2026-11-19': 0.02 } })], '2026-11-19')).toBe(true)
    expect(readOn([book({ finished: ['2026-11-19'] })], '2026-11-19')).toBe(true)
    expect(readOn([book({ readingLog: { '2026-11-18': 0.5 } })], '2026-11-19')).toBe(false)
    expect(readOn(null, '2026-11-19')).toBe(false)
  })
})

// ---- the words (T-0133, D-0101) ------------------------------------------------------

const TODAY = '2026-11-28'
const LOG3 = { '2026-11-25': 0.05, '2026-11-26': 0.05, '2026-11-27': 0.05 }

/** books 1–3 of a five-book series read, 4 and 5 still to read */
function wheel(over: Record<number, Partial<Book>> = {}): Book[] {
  return [1, 2, 3, 4, 5].map((n) =>
    book({
      id: `wot${n}`,
      title: `Wheel book ${n}`,
      series: 'Wheel of Time',
      seriesIndex: n,
      status: n <= 3 ? 'read' : 'want',
      ...(n <= 3 && { finished: [`2026-0${n}-01`] }),
      ...over[n],
    }),
  )
}

describe('the reminder in her own words (T-0133)', () => {
  describe('1. a book nearly done', () => {
    it('a reading book at 80% of 190 pages: 38 pages left, opening that book', () => {
      const m = reminderMessage([book({ id: 'hob', title: 'The Hobbit', pages: 190, progress: 0.8 })], TODAY)
      expect(m).toEqual({ title: '📖 Almost done', body: '38 pages left in The Hobbit. Finish it tonight?', url: '/?book=hob' })
    })

    it('a title longer than 40 characters is shortened without a second full stop (T-0147)', () => {
      const title = 'The Long Title Of A Book That Goes On And On'
      const m = reminderMessage([book({ title, pages: 190, progress: 0.8 })], TODAY)
      expect(m.body).toBe('38 pages left in The Long Title Of A Book That Goes On… Finish it tonight?')
      expect(m.body).not.toContain('….')
    })

    it('one page left says "1 page"', () => {
      const m = reminderMessage([book({ title: 'The Hobbit', pages: 190, progress: 0.999 })], TODAY)
      expect(m.body).toBe('1 page left in The Hobbit. Finish it tonight?')
    })

    it('two nearly-done books: the one with the least left', () => {
      const m = reminderMessage(
        [book({ id: 'a', title: 'A', pages: 100, progress: 0.8 }), book({ id: 'b', title: 'B', pages: 100, progress: 0.9 })],
        TODAY,
      )
      expect(m.url).toBe('/?book=b')
    })

    it('a paused book at 90% is not named', () => {
      expect(reminderMessage([book({ status: 'paused', pages: 100, progress: 0.9 })], TODAY)).toEqual(REMINDER_MESSAGE)
    })

    it('a book under 75%, or finished, is not nearly done', () => {
      expect(reminderMessage([book({ pages: 100, progress: 0.74 })], TODAY)).toEqual(REMINDER_MESSAGE)
      expect(reminderMessage([book({ pages: 100, progress: 1 })], TODAY)).toEqual(REMINDER_MESSAGE)
    })

    it('a book she only listens to, with minutes: the time left, not pages', () => {
      // 400 min × 20% = 80 min
      const m = reminderMessage([book({ title: 'The Hobbit', formats: ['audiobook'], minutes: 400, pages: 400, progress: 0.8 })], TODAY)
      expect(m.body).toBe('~46 pages (1 h 20 min) left in The Hobbit. Finish it tonight?')
    })

    it('neither pages nor a length (or a listen-only book without minutes): the percentage', () => {
      expect(reminderMessage([book({ title: 'The Hobbit', progress: 0.92 })], TODAY).body).toBe('8% left in The Hobbit. Finish it tonight?')
      expect(reminderMessage([book({ title: 'The Hobbit', formats: ['storytel'], pages: 300, progress: 0.92 })], TODAY).body).toBe(
        '8% left in The Hobbit. Finish it tonight?',
      )
    })

    it('a sleep read is never the nearly-done book: the next rule applies', () => {
      const m = reminderMessage([book({ title: 'Comfort', pages: 190, progress: 0.8, sleepRead: true })], TODAY)
      expect(m).toEqual(REMINDER_MESSAGE)
    })
  })

  describe('2. a streak in danger', () => {
    it('reading on the 3 days before today and none today: the streak message with the book', () => {
      const m = reminderMessage([book({ id: 'hob', title: 'The Hobbit', progress: 0.3, readingLog: LOG3 })], TODAY)
      expect(m).toEqual({ title: '🔥 3 days in a row', body: 'Read a little of The Hobbit to make it 4.', url: '/?book=hob' })
    })

    it('a repaired day (skip days) keeps the streak in the words, once the route passes it', () => {
      // read 25 and 27 November, 26 November repaired: 3 days in a row before today
      const gap = { '2026-11-25': 0.05, '2026-11-27': 0.05 }
      const books = [book({ id: 'hob', title: 'The Hobbit', progress: 0.3, readingLog: gap })]
      expect(reminderMessage(books, TODAY)).toEqual(REMINDER_MESSAGE)
      expect(reminderMessage(books, TODAY, { streakDays: new Set(['2026-11-26']) })).toEqual({
        title: '🔥 3 days in a row',
        body: 'Read a little of The Hobbit to make it 4.',
        url: '/?book=hob',
      })
    })

    it('on holiday the words are gentler (holiday mode)', () => {
      const m = reminderMessage([book({ id: 'hob', title: 'The Hobbit', progress: 0.3, readingLog: LOG3 })], TODAY, { holiday: true })
      expect(m).toEqual({ title: '🏖️ 3 days in a row', body: 'No rush on holiday: a few pages of The Hobbit makes it 4, whenever you like.', url: '/?book=hob' })
      expect(reminderMessage([], TODAY, { holiday: true })).toEqual(HOLIDAY_REMINDER)
    })

    it('only 2 days: not the streak message', () => {
      const m = reminderMessage([book({ progress: 0.3, readingLog: { '2026-11-26': 0.05, '2026-11-27': 0.05 } })], TODAY)
      expect(m).toEqual(REMINDER_MESSAGE)
    })

    it('a streak that ended the day before yesterday is not in danger tonight', () => {
      expect(streakBefore([book({ readingLog: { '2026-11-24': 1, '2026-11-25': 1, '2026-11-26': 1 } })], TODAY)).toBe(0)
    })

    it('no book to name (only a finished one was read): the words without a book, and the shelf', () => {
      const m = reminderMessage([book({ status: 'read', readingLog: LOG3 })], TODAY)
      expect(m).toEqual({ title: '🔥 3 days in a row', body: 'Read a little today to make it 4.', url: '/' })
    })

    it('days with only a sleep read count toward the number, but the sleep read is never named', () => {
      const m = reminderMessage(
        [book({ id: 'sleep', title: 'Comfort', sleepRead: true, readingLog: LOG3 }), book({ id: 'new', title: 'New one', progress: 0.1 })],
        TODAY,
      )
      expect(m).toEqual({ title: '🔥 3 days in a row', body: 'Read a little of New one to make it 4.', url: '/?book=new' })
    })

    it('a sleep read as the only book read: the words without a book', () => {
      const m = reminderMessage([book({ title: 'Comfort', sleepRead: true, readingLog: LOG3 })], TODAY)
      expect(m.body).toBe('Read a little today to make it 4.')
      expect(m.url).toBe('/')
    })

    it('a nearly-done book wins over the streak', () => {
      const m = reminderMessage([book({ title: 'The Hobbit', pages: 190, progress: 0.8, readingLog: LOG3 })], TODAY)
      expect(m.title).toBe('📖 Almost done')
    })
  })

  describe("the streak's book, when she reads several", () => {
    it('the one read on the later day', () => {
      const books = [
        book({ id: 'early', title: 'A', progress: 0.5, readingLog: { '2026-11-26': 0.1 } }),
        book({ id: 'late', title: 'B', progress: 0.1, readingLog: { '2026-11-27': 0.1 } }),
      ]
      expect(streakBook(books, TODAY)?.id).toBe('late')
    })

    it('read on the same day: the one with more progress', () => {
      const books = [
        book({ id: 'less', title: 'A', progress: 0.2, readingLog: { '2026-11-27': 0.1 } }),
        book({ id: 'more', title: 'B', progress: 0.6, readingLog: { '2026-11-27': 0.1 } }),
      ]
      expect(streakBook(books, TODAY)?.id).toBe('more')
    })

    it('a paused or sleep-read book is never it', () => {
      const books = [
        book({ id: 'paused', status: 'paused', readingLog: { '2026-11-27': 0.1 } }),
        book({ id: 'sleep', sleepRead: true, readingLog: { '2026-11-27': 0.1 } }),
        book({ id: 'reading', readingLog: { '2026-11-20': 0.1 } }),
      ]
      expect(streakBook(books, TODAY)?.id).toBe('reading')
    })
  })

  describe('3. the next book of a series', () => {
    it('books 1–3 of 5 read and book 4 want: "3 of 5 read. Book 4 is waiting."', () => {
      expect(reminderMessage(wheel(), TODAY)).toEqual({ title: '📚 Wheel of Time', body: '3 of 5 read. Book 4 is waiting.', url: '/?book=wot4' })
    })

    it('without a number: the title instead', () => {
      const books = [
        book({ id: 'one', title: 'The Eye of the World', series: 'Wheel of Time', status: 'read', finished: ['2026-01-01'], year: 1990 }),
        book({ id: 'two', title: 'The Great Hunt', series: 'Wheel of Time', status: 'want', year: 1991 }),
      ]
      expect(reminderMessage(books, TODAY).body).toBe('1 of 2 read. The Great Hunt is waiting.')
    })

    it('book 4 not out yet: no series message', () => {
      expect(reminderMessage(wheel({ 4: { releaseDate: '2027-03-01' } }), TODAY)).toEqual(REMINDER_MESSAGE)
    })

    it('book 3 unread: book 4 is never named (never book 4 before book 3)', () => {
      // book 3 missing from the shelf counts as unread: nothing to offer
      expect(reminderMessage(wheel().filter((b) => b.id !== 'wot3'), TODAY)).toEqual(REMINDER_MESSAGE)
      // book 3 being read: she is in the middle of it, so no series message either
      expect(reminderMessage(wheel({ 3: { status: 'reading', finished: undefined } }), TODAY)).toEqual(REMINDER_MESSAGE)
      // book 3 on the pile: that one is waiting, not book 4
      expect(reminderMessage(wheel({ 3: { status: 'want', finished: undefined } }), TODAY).url).toBe('/?book=wot3')
    })

    it('a series with nothing read yet is not one she is in', () => {
      expect(reminderMessage(wheel({ 1: { status: 'want', finished: undefined }, 2: { status: 'want', finished: undefined }, 3: { status: 'want', finished: undefined } }), TODAY)).toEqual(REMINDER_MESSAGE)
    })

    it('a sleep-read series is never named: book ticked, or the whole series', () => {
      expect(reminderMessage(wheel({ 4: { sleepRead: true } }), TODAY)).toEqual(REMINDER_MESSAGE)
      const marked = wheel(Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, { sleepSeries: 'wheel of time' }])))
      expect(reminderMessage(marked, TODAY)).toEqual(REMINDER_MESSAGE)
    })

    it('several series: the one she finished a book of most recently', () => {
      const other = [1, 2].map((n) =>
        book({ id: `oth${n}`, title: `Other ${n}`, series: 'Other', seriesIndex: n, status: n === 1 ? 'read' : 'want', ...(n === 1 && { finished: ['2026-10-01'] }) }),
      )
      expect(reminderMessage([...wheel(), ...other], TODAY).url).toBe('/?book=oth2')
    })

    it('the streak wins over the series', () => {
      const books = [...wheel(), book({ id: 'r', title: 'Reading', readingLog: LOG3 })]
      expect(reminderMessage(books, TODAY).title).toBe('🔥 3 days in a row')
    })
  })

  describe('4. otherwise', () => {
    it('an empty shelf: exactly the friendly text, opening the shelf', () => {
      expect(reminderMessage([], TODAY)).toEqual({
        title: '📖 A little reading?',
        body: 'Nothing logged for today yet. Even a few pages count.',
        url: '/',
      })
      expect(reminderMessage(null, TODAY)).toEqual(REMINDER_MESSAGE)
    })

    it('wishes are not her shelf and are never named', () => {
      expect(reminderMessage([book({ wish: true, pages: 100, progress: 0.9 })], TODAY)).toEqual(REMINDER_MESSAGE)
    })
  })

  describe('long names', () => {
    it('a book title over 40 characters is cut at a space with "…"', () => {
      const title = 'The Extraordinarily Long Title of a Very Patient Book'
      expect(shorten(title, 40)).toBe('The Extraordinarily Long Title of a…')
      const m = reminderMessage([book({ title, pages: 100, progress: 0.9 })], TODAY)
      expect(m.body).toBe('10 pages left in The Extraordinarily Long Title of a… Finish it tonight?')
    })

    it('a series name over 30 characters the same way, and short names stay', () => {
      expect(shorten('The Stormlight Archive of Roshar Chronicles', 30)).toBe('The Stormlight Archive of…')
      expect(shorten('The Hobbit', 40)).toBe('The Hobbit')
      const books = wheel(Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, { series: 'The Stormlight Archive of Roshar Chronicles' }])))
      expect(reminderMessage(books, TODAY).title).toBe('📚 The Stormlight Archive of…')
    })
  })
})

describe('kept days in the reminder (T-0149, D-0115)', () => {
  // reading on 22–25 and 27 November; 26 November was read only in a book she removed
  const LOG = { '2026-11-22': 0.05, '2026-11-23': 0.05, '2026-11-24': 0.05, '2026-11-25': 0.05, '2026-11-27': 0.05 }
  const books = [book({ id: 'hob', title: 'The Hobbit', progress: 0.3, readingLog: LOG })]

  it('a kept day fills the gap: the full streak, as in the app', () => {
    const m = reminderMessage(books, TODAY, { streakDays: new Set(['2026-11-26']) })
    expect(m).toEqual({ title: '🔥 6 days in a row', body: 'Read a little of The Hobbit to make it 7.', url: '/?book=hob' })
  })

  it('without the kept day the streak is broken and not 6', () => {
    expect(reminderMessage(books, TODAY).title).not.toBe('🔥 6 days in a row')
    expect(reminderMessage(books, TODAY, { streakDays: new Set() }).title).not.toBe('🔥 6 days in a row')
  })

  it('a kept day on today counts as read', () => {
    expect(readOn([], TODAY, new Set([TODAY]))).toBe(true)
  })
})

// ---- warmer words that change day to day (Hanna, 29 November 2026) ----------------------

describe('the reminder in warmer, varied words', () => {
  const reading = (extra: Partial<Book> = {}) => book({ id: 'hob', title: 'The Hobbit', pages: 190, progress: 0.3, ...extra })

  it('moves on by one wording every day, and the same day always says the same', () => {
    expect(dayVariant('2026-12-03') - dayVariant('2026-12-02')).toBe(1)
    expect(dayVariant('2027-01-01') - dayVariant('2026-12-31')).toBe(1)
    const shelf = [reading({ readingLog: { '2026-11-30': 0.05 } })]
    expect(wordsOfTheDay(shelf, '2026-12-02')).toEqual(wordsOfTheDay(shelf, '2026-12-02'))
    const week = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'].map((d) => wordsOfTheDay(shelf, d).body)
    expect(new Set(week).size).toBeGreaterThanOrEqual(3)
  })

  it('a book nearly done: always how much is left and the title, in different words', () => {
    const bodies = [0, 1, 2].map((variant) => wordsOfTheDay([reading({ progress: 0.8 })], TODAY, { variant }).body)
    expect(new Set(bodies).size).toBe(3)
    for (const b of bodies) expect(b).toMatch(/38 pages.*The Hobbit/)
    expect(bodies[1]).toBe('Only 38 pages to go in The Hobbit. Tonight could be the night!')
  })

  it('a streak: says what the next day makes it, never that something is lost', () => {
    const books = [reading({ readingLog: LOG3 })]
    const all = [0, 1, 2].map((variant) => wordsOfTheDay(books, TODAY, { variant }))
    for (const m of all) {
      expect(m.title).toContain('3')
      expect(m.body).toMatch(/4/)
      expect(m.body).not.toMatch(/lose|lost|break|danger|miss/i)
      expect(m.url).toBe('/?book=hob')
    }
    expect(all[1].body).toBe('Keep the run going: a few pages of The Hobbit makes it 4.')
    expect(all[2]).toEqual({ title: '✨ 3 days and counting', body: 'Day 4 is waiting for you. A few pages of The Hobbit, maybe?', url: '/?book=hob' })
  })

  it('her dog only when she has one: the name she typed, or "your dog"', () => {
    const plain = [0, 1, 2, 3, 4, 5, 6, 7].map((variant) => wordsOfTheDay([reading({ readingLog: LOG3 })], TODAY, { variant }).body)
    expect(plain.some((b) => /dog|basket/i.test(b))).toBe(false)
    const named = wordsOfTheDay([reading({ readingLog: LOG3 })], TODAY, { variant: 3, dog: 'Biscuit' })
    expect(named.body).toBe('Biscuit is waiting in the basket. A few pages of The Hobbit makes it 4.')
    expect(wordsOfTheDay([], TODAY, { variant: 3, dog: true }).body).toBe('Your dog is already curled up in the basket. Time for a few pages?')
    expect(wordsOfTheDay([reading({ progress: 0.8 })], TODAY, { variant: 3, dog: true }).body).toBe(
      '38 pages left in The Hobbit, and your dog is already waiting in the basket. Finish it together tonight?',
    )
  })

  it('the friendly words: the book she is reading, a short streak, a darts day; holiday stays gentle', () => {
    const yesterday = [reading({ readingLog: { '2026-11-27': 0.05 } })]
    const friendly = [0, 1, 2, 3, 4].map((variant) => wordsOfTheDay(yesterday, TODAY, { variant }))
    expect(friendly[0]).toEqual(REMINDER_MESSAGE)
    expect(friendly[3]).toEqual({ title: '📖 A little reading?', body: 'The Hobbit is right where you left it. A few pages tonight?', url: '/?book=hob' })
    expect(friendly[4]).toEqual({ title: '✨ 1 day in a row', body: 'A few pages tonight makes it 2.', url: '/?book=hob' })
    expect(wordsOfTheDay([], TODAY, { variant: 3, checkout: '121' }).body).toBe('A few pages, then today’s checkout: 121. Can you find it?')
    for (const variant of [0, 1, 2, 3]) expect(wordsOfTheDay([], TODAY, { variant, holiday: true })).toEqual(HOLIDAY_REMINDER)
  })

  it('a series: always how many are read and which one is next', () => {
    const bodies = [0, 1, 2].map((variant) => wordsOfTheDay(wheel(), TODAY, { variant }).body)
    expect(bodies).toEqual(['3 of 5 read. Book 4 is waiting.', '3 of 5 read. Ready for Book 4?', '3 of 5 read. Book 4 is next on your shelf.'])
  })
})
