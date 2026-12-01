import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  amountLine,
  bookAsOf,
  denLine,
  goalLine,
  goalText,
  hasWeek,
  hatchedThisWeek,
  isYourWeekDay,
  lastGoalMet,
  shopLine,
  weekDates,
  weekGoal,
  weekShareSpec,
  yourWeek,
} from './yourWeek'

/** Your week (T-0137, D-0105 §1–5). 23–29 November 2026 is Monday to Sunday. */

const SUN = '2026-11-29'
const SAT = '2026-11-28'
const MON = '2026-11-23'

let n = 0
const book = (over: Partial<Book>): Book =>
  ({
    id: `b${++n}`,
    title: `Book ${n}`,
    authors: ['A'],
    color: '#123456',
    status: 'reading',
    addedAt: 1,
    ...over,
  }) as Book

describe('the week', () => {
  it('for a Sunday, a week with reading on Mon, Wed and Sun: 3 reading days, pages from the shares, and a book finished on Wednesday', () => {
    const hobbit = book({ title: 'The Hobbit', pages: 300, color: '#aa0000', readingLog: { '2026-11-23': 0.1, '2026-11-25': 0.2 } })
    const done = book({
      title: 'Babel',
      pages: 500,
      status: 'read',
      color: '#00aa00',
      progress: 1,
      readingLog: { '2026-11-25': 0.1, '2026-11-29': 0.04 },
      finished: ['2026-11-25'],
    })
    const w = yourWeek([hobbit, done], SUN)
    expect(w.readingDays).toBe(3)
    expect(w.days.filter((d) => d.read).map((d) => d.label)).toEqual(['M', 'W', 'S'])
    // 0.1×300 + 0.2×300 + 0.1×500 + 0.04×500 = 30 + 60 + 50 + 20
    expect(w.pages).toBe(160)
    expect(w.finished.map((b) => b.title)).toEqual(['Babel'])
    // the colour of the book read most that day: Wednesday 0.2 of The Hobbit
    expect(w.days[2].color).toBe('#aa0000')
    expect(amountLine(w)).toBe('3 reading days · 160 pages')
  })

  it('counts time listened for books she only listens to, and leaves out parts that are 0', () => {
    const audio = book({ minutes: 600, formats: ['audiobook'], readingLog: { '2026-11-24': 0.13 } } as Partial<Book>)
    const w = yourWeek([audio], SUN)
    expect(w.minutes).toBe(78)
    expect(amountLine(w)).toBe('1 reading day · ~45 pages listened (1 h 18 min)')
  })

  it('a day with only a sleep read is a reading day, but adds no pages or time, has no book colour, and a sleep read finished is not in the finished books', () => {
    const sleep = book({
      title: 'Goodnight',
      pages: 100,
      sleepRead: true,
      status: 'read',
      readingLog: { '2026-11-24': 0.5 },
      finished: ['2026-11-24'],
    })
    const w = yourWeek([sleep], SUN)
    expect(w.readingDays).toBe(1)
    expect(w.days[1].read).toBe(true)
    expect(w.days[1].color).toBeUndefined()
    expect(w.pages).toBe(0)
    expect(w.minutes).toBe(0)
    expect(w.finished).toEqual([])
    expect(hasWeek(w)).toBe(true)
  })

  it('the card shows on a Sunday and not on a Saturday or a Monday (a function of the day)', () => {
    expect(isYourWeekDay(SUN)).toBe(true)
    expect(isYourWeekDay(SAT)).toBe(false)
    expect(isYourWeekDay('2026-11-30')).toBe(false)
  })

  it('an empty week has nothing to look back on', () => {
    expect(hasWeek(yourWeek([book({ readingLog: { '2026-11-20': 0.1 } })], SUN))).toBe(false)
  })

  it('a book finished twice in one week (a re-read) shows once; wishes are left out', () => {
    const again = book({ status: 'read', finished: ['2026-11-24', '2026-11-27'] })
    const wish = book({ status: 'read', finished: ['2026-11-24'], wish: true })
    expect(yourWeek([again, wish], SUN).finished).toEqual([again])
  })
})

describe('the goal', () => {
  // read 0.1 a day on 5 of the last 14 days: 0.5 / 14 a day; 0.15 left → 5 days
  const pace = { '2026-11-17': 0.1, '2026-11-19': 0.1, '2026-11-23': 0.1, '2026-11-25': 0.1, '2026-11-27': 0.1 }

  it('a reading book daysToFinish puts within 7 days: "Finish <title>"', () => {
    const hobbit = book({ title: 'The Hobbit', pages: 300, progress: 0.85, readingLog: pace })
    const goal = weekGoal([hobbit], SUN)
    expect(goal).toEqual({ kind: 'finish', book: hobbit })
    expect(goalText(goal)).toBe('finish The Hobbit')
  })

  it('none, with 3 reading days: read on 4 days; 7 reading days: 7; 0 reading days: 1', () => {
    const three = book({ progress: 0.1, readingLog: { '2026-11-23': 0.01, '2026-11-25': 0.01, '2026-11-29': 0.01 } })
    expect(weekGoal([three], SUN)).toEqual({ kind: 'days', days: 4 })
    expect(goalText(weekGoal([three], SUN))).toBe('read on 4 days')
    const seven = book({
      progress: 0.07,
      readingLog: Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`2026-11-${23 + i}`, 0.01])),
    })
    expect(weekGoal([seven], SUN)).toEqual({ kind: 'days', days: 7 })
    expect(weekGoal([], SUN)).toEqual({ kind: 'days', days: 1 })
    expect(goalText({ kind: 'days', days: 1 })).toBe('read on 1 day')
  })

  it('a sleep read is never the goal\'s book, and neither is a paused one', () => {
    const sleep = book({ sleepRead: true, progress: 0.85, readingLog: pace })
    const paused = book({ status: 'paused', progress: 0.85, readingLog: pace })
    expect(weekGoal([sleep, paused], SUN).kind).toBe('days')
  })

  it('cuts a long title at a space before 40 characters', () => {
    const long = book({ title: 'The Extraordinarily Long Title of a Book That Goes On', progress: 0.85, readingLog: pace })
    expect(goalText(weekGoal([long], SUN))).toBe('finish The Extraordinarily Long Title of a…')
  })

  it('works last week\'s goal out from the book as it was then, before this week\'s reading', () => {
    // finished on Tuesday this week; on last Sunday it was being read, 0.85 done
    const hobbit = book({
      title: 'The Hobbit',
      status: 'read',
      progress: 1,
      started: ['2026-11-01'],
      readingLog: { '2026-11-23': 0.1, '2026-11-25': 0.1, '2026-11-26': 0.1, '2026-11-28': 0.1, '2026-12-01': 0.15 },
      finished: ['2026-12-01'],
    })
    expect(bookAsOf(hobbit, SUN)).toMatchObject({ status: 'reading', finished: [] })
    expect(bookAsOf(hobbit, SUN).progress).toBeCloseTo(0.85)
    expect(weekGoal([hobbit], SUN)).toMatchObject({ kind: 'finish' })
    // and during that week, Reading today shows it, ticked once she finished it
    expect(goalLine([hobbit], '2026-11-30')).toBe('This week: finish The Hobbit')
    expect(goalLine([hobbit], '2026-12-01')).toBe('✓ This week: finish The Hobbit')
  })

  it('last week\'s goal met → next Sunday\'s "met" line; not met → no line at all', () => {
    // last week (16–22 Nov): 2 reading days → this week's goal: read on 3 days
    const lastWeek = { '2026-11-16': 0.01, '2026-11-18': 0.01 }
    const met = book({ progress: 0.1, readingLog: { ...lastWeek, '2026-11-23': 0.01, '2026-11-25': 0.01, '2026-11-29': 0.01 } })
    expect(lastGoalMet([met], SUN)).toBe(true)
    const notMet = book({ progress: 0.1, readingLog: { ...lastWeek, '2026-11-23': 0.01 } })
    expect(lastGoalMet([notMet], SUN)).toBe(false)
  })

  it('the goal line shows Monday to Saturday, ✓ once met, never on a Sunday, and not after an empty week', () => {
    const lastWeek = { '2026-11-16': 0.01, '2026-11-18': 0.01 }
    const b = book({ progress: 0.1, readingLog: { ...lastWeek, '2026-11-23': 0.01, '2026-11-24': 0.01 } })
    expect(goalLine([b], '2026-11-24')).toBe('This week: read on 3 days')
    expect(goalLine([{ ...b, readingLog: { ...b.readingLog, '2026-11-25': 0.01 } }], '2026-11-25')).toBe('✓ This week: read on 3 days')
    expect(goalLine([b], SUN)).toBeNull()
    // an empty week gives no goal: no line during the next week
    expect(goalLine([book({ readingLog: { '2026-11-02': 0.1 } })], MON)).toBeNull()
    expect(lastGoalMet([book({ readingLog: { '2026-11-29': 0.1 } })], SUN)).toBe(false)
  })
})

describe('the den, the shop and the picture', () => {
  it('the den line: eggs hatched this week and cookies, each only when more than 0', () => {
    expect(hatchedThisWeek([{ hatchDay: '2026-11-22' }, { hatchDay: '2026-11-24' }], SUN)).toBe(1)
    expect(denLine(1, 23)).toBe('🥚 1 hatched · 🍪 23 cookies')
    expect(denLine(0, 1)).toBe('🍪 1 cookie')
    expect(denLine(2, 0)).toBe('🥚 2 hatched')
    expect(denLine(0, 0)).toBeNull()
  })

  it('the shop line: copies sold and coins, none when nothing sold; room for orders', () => {
    expect(shopLine(12, 40)).toBe('📚 12 sold · 🪙 40 coins')
    expect(shopLine(1, 1)).toBe('📚 1 sold · 🪙 1 coin')
    expect(shopLine(0, 0)).toBeNull()
    expect(shopLine(12, 40, 3)).toBe('📚 12 sold · 3 orders · 🪙 40 coins')
  })

  it('the dates: one month, or across two', () => {
    expect(weekDates('2026-11-23', '2026-11-29')).toBe('23–29 November')
    expect(weekDates('2026-11-30', '2026-12-06')).toBe('30 November – 6 December')
  })

  it('the picture: My week in books, the dates and numbers, seven days, the finished covers; no sleep read', () => {
    const b = book({ title: 'Babel', pages: 100, status: 'read', readingLog: { '2026-11-23': 0.5 }, finished: ['2026-11-23'] })
    const sleep = book({ title: 'Goodnight', sleepRead: true, status: 'read', readingLog: { '2026-11-24': 0.5 }, finished: ['2026-11-24'] })
    const spec = weekShareSpec(yourWeek([b, sleep], SUN))
    expect(spec.title).toBe('My week in books')
    expect(spec.subtitle).toBe('23–29 November · 2 reading days · 50 pages')
    expect(spec.days?.map((d) => d.on)).toEqual([true, true, false, false, false, false, false])
    expect(spec.days?.[0].color).toBe(b.color)
    expect(spec.tiles.map((t) => t.caption)).toEqual(['Babel'])
    expect(JSON.stringify(spec)).not.toContain('Goodnight')
  })
})

describe('kept days in Your week (T-0153: T-0143 with T-0137, D-0110 §5)', () => {
  it('a kept day is a reading day with no colour, pages or time', () => {
    const w = yourWeek([], SUN, new Set([MON, '2026-11-16']))
    expect(w.readingDays).toBe(1)
    expect(w.days[0]).toMatchObject({ read: true, color: undefined })
    expect(w.pages).toBe(0)
    expect(w.minutes).toBe(0)
  })
})
