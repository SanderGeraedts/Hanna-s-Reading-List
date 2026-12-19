import { describe, expect, it } from 'vitest'
import { BIKE, FOLD, POSITIONS, ROOM_JOBS, SORT, WASH, jobAt } from './jobs'
import {
  DEFAULT_PER_DAY,
  answerOboe,
  fewerCouldComeUp,
  dayNum,
  growthLine,
  homeToday,
  isoOf,
  laundryRows,
  moveTargets,
  moveWash,
  nameKoala,
  oboeCard,
  setPerDay,
  stageOf,
  switchJob,
  tick,
  tickLaundry,
  todayRows,
  undoTick,
  washDays,
  weekday,
} from './day'
import type { Home } from './store'
import { B64, emptyDone, listOf } from './store'

const SAT = dayNum('2026-12-19')
const MON = dayNum('2026-12-21')
const TUE = dayNum('2026-12-22')
const WED = dayNum('2026-12-23')
const started = (w = '3333333', extra: Partial<Home> = {}): Home => ({ n: 'Gumnut', w, d: emptyDone(), ...extra })
/** a year of days from Monday 4 May 2026 (mowing season) to have many draws */
const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => dayNum(from) + i)

describe('days', () => {
  it('counts from 1 January 2026, Monday first', () => {
    expect(dayNum('2026-01-01')).toBe(0)
    expect(isoOf(SAT)).toBe('2026-12-19')
    expect(weekday(SAT)).toBe(5)
    expect(weekday(MON)).toBe(0)
    expect(weekday(dayNum('2025-12-29'))).toBe(0)
  })
})

describe('picking the day’s jobs (T-0247)', () => {
  it('Monday to Friday bring only S and M; B only on Saturday and Sunday', () => {
    for (const n of days('2026-05-04', 140)) {
      const h = homeToday(started('9999999'), n)
      const sizes = todayRows(h).map((r) => r.job.size)
      expect(sizes.length).toBe(9)
      if (weekday(n) < 5) expect(sizes).not.toContain('B')
    }
    const weekendSizes = days('2026-05-02', 140)
      .filter((n) => weekday(n) >= 5)
      .flatMap((n) => todayRows(homeToday(started('9999999'), n)).map((r) => r.job.size))
    expect(weekendSizes).toContain('B')
  })

  it('never mows from November to March', () => {
    const mow = ROOM_JOBS.findIndex((j) => j.summer)
    const winter = [...days('2026-11-01', 151)].filter((n) => weekday(n) >= 5)
    for (const n of winter) expect(todayRows(homeToday(started('9999999'), n)).map((r) => r.p)).not.toContain(mow)
    const summer = days('2026-04-04', 200).filter((n) => weekday(n) >= 5)
    expect(summer.some((n) => todayRows(homeToday(started('9999999'), n)).some((r) => r.p === mow))).toBe(true)
  })

  it('never shows more than the day’s number, and 0 is a rest day', () => {
    const h = homeToday(started('2222130'), SAT)
    expect(todayRows(h)).toHaveLength(3)
    const sun = homeToday(h, SAT + 1)
    expect(todayRows(sun)).toHaveLength(0)
    // the three unticked ones wait for Monday (2), the oldest first
    const mon = homeToday(sun, MON)
    expect(todayRows(mon)).toHaveLength(2)
    expect(todayRows(mon).every((r) => r.from === SAT)).toBe(true)
  })

  it('draws the same list for the same day and saved state (phone and computer agree)', () => {
    expect(homeToday(started(), SAT).t).toBe(homeToday(started(), SAT).t)
    expect(homeToday(started(), SAT).t).not.toBe(homeToday(started(), SAT + 7).t)
  })

  it('nudges a job that is long overdue to come up more often than one just done', () => {
    // the toilet bowl (twice a week) done 60 days ago vs the car wash (every 2 months) done yesterday
    const bowl = ROOM_JOBS.findIndex((j) => j.room === 'Toilet' && j.text.includes('bowl'))
    const counts = { overdue: 0, fresh: 0 }
    for (const n of days('2026-03-02', 300)) {
      if (weekday(n) >= 5) continue
      const d = emptyDone().split('')
      // every job just done, except the bowl
      for (let p = 0; p < 62; p++) d[p] = 'B'
      d[bowl] = 'z'
      const h = homeToday({ ...started('1111111'), a: n - 1, d: d.join('') }, n)
      const p = todayRows(h)[0].p
      if (p === bowl) counts.overdue++
      else counts.fresh++
    }
    expect(counts.overdue).toBeGreaterThan(counts.fresh)
  })

  it('a switched-off job leaves today’s list at once (not replaced) and never comes up', () => {
    const h = homeToday(started('3333333'), MON)
    const first = todayRows(h)[0].p
    const off = switchJob(h, first, false)
    expect(todayRows(off).map((r) => r.p)).not.toContain(first)
    expect(todayRows(off)).toHaveLength(2)
    let x = off
    for (const n of days('2026-12-22', 60)) {
      x = homeToday(x, n)
      expect(todayRows(x).map((r) => r.p)).not.toContain(first)
    }
    const back = switchJob(off, first, true)
    expect(back.o).toBeUndefined()
  })

  it('leftovers come first the next day, tagged with the day they came up, and count in its number', () => {
    const mon = homeToday(started('2222222'), MON)
    const [a, b] = todayRows(mon)
    const [ticked] = tick(mon, a.p)
    const tue = homeToday(ticked, TUE)
    const rows = todayRows(tue)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ p: b.p, from: MON, ticked: false })
    expect(rows[1].from).toBeUndefined()
    // and the one from Monday is still "From Monday" on Wednesday
    const wed = homeToday(tue, WED)
    expect(todayRows(wed).find((r) => r.p === b.p)?.from).toBe(MON)
  })

  it('a B job left on Saturday and Sunday waits for the next weekend', () => {
    const big = ROOM_JOBS.findIndex((j) => j.size === 'B' && !j.summer)
    // a big job on Saturday's list
    const h: Home = { ...started('1111111'), a: SAT, t: `${B64[big]}A` }
    expect(todayRows(h).map((r) => r.p)).toEqual([big])
    const mon = homeToday(homeToday(h, SAT + 1), MON)
    expect(todayRows(mon).map((r) => r.p)).not.toContain(big)
    expect(listOf(mon.t).map((e) => e.p)).toContain(big)
    const nextSat = [MON + 1, MON + 2, MON + 3, MON + 4, MON + 5].reduce(homeToday, mon)
    expect(todayRows(nextSat)[0]).toMatchObject({ p: big, from: SAT })
  })
})

describe('ticks and leaves', () => {
  it('S 1, M 2, B 4 leaves; Undo takes them back', () => {
    const h = homeToday(started(), MON)
    const r = todayRows(h)[0]
    const [t, undo] = tick(h, r.p)
    expect(t.l).toBe({ S: 1, M: 2, B: 4 }[r.job.size])
    expect(todayRows(t)[0].ticked).toBe(true)
    const back = undoTick(t, undo)
    expect(back.l).toBeUndefined()
    expect(back.d).toBe(h.d)
  })

  it('grows from baby to young at 40 and grown-up at 150, and never back', () => {
    expect([0, 39, 40, 149, 150, 5000].map(stageOf)).toEqual(['baby', 'baby', 'young', 'young', 'grown', 'grown'])
    expect(growthLine(23)).toBe('Baby koala · 23 of 40 leaves to grow up a little')
    expect(growthLine(87)).toBe('Young koala · 87 of 150 leaves to be all grown up')
    expect(growthLine(212)).toBe('Grown-up koala · 212 leaves on the tree')
  })
})

describe('the laundry, on top of the day’s number', () => {
  it('two washes a week, never on Tuesday or Friday; sort just before each wash', () => {
    const mon = homeToday(started('1111111'), MON)
    expect(todayRows(mon)).toHaveLength(1)
    expect(laundryRows(mon).map((r) => r.p)).toEqual([SORT, WASH])
    expect(washDays(mon)).toEqual([0, 3])
    // nothing washes on a Tuesday, not even the one left from Monday
    const tue = homeToday(mon, TUE)
    expect(laundryRows(tue)).toEqual([])
    // the unticked Monday wash waits for Wednesday
    const wed = homeToday(tue, WED)
    expect(laundryRows(wed).map((r) => [r.p, r.slot, r.from])).toEqual([
      [SORT, 0, MON],
      [WASH, 0, MON],
    ])
  })

  it('a ticked wash stays ticked today, and the second wash comes on its day', () => {
    let h = homeToday(started('1111111'), MON)
    for (const r of laundryRows(h)) h = tickLaundry(h, r)[0]
    expect(laundryRows(h).every((r) => r.ticked)).toBe(true)
    expect(h.l).toBe(1 + 2)
    const wed = homeToday(h, WED)
    expect(laundryRows(wed)).toEqual([])
    const thu = homeToday(wed, WED + 1)
    expect(laundryRows(thu).map((r) => [r.p, r.slot, r.ticked])).toEqual([
      [SORT, 1, false],
      [WASH, 1, false],
    ])
  })

  it('folds on Saturday, waiting to Sunday', () => {
    const sat = homeToday(started('1111111'), SAT)
    expect(laundryRows(sat).map((r) => r.p)).toContain(FOLD)
    const sun = homeToday(sat, SAT + 1)
    expect(laundryRows(sun).find((r) => r.p === FOLD)?.from).toBe(SAT)
    const [folded] = tickLaundry(sun, laundryRows(sun).find((r) => r.p === FOLD)!)
    expect(laundryRows(folded).find((r) => r.p === FOLD)?.ticked).toBe(true)
  })

  it('a wash moves to an allowed day left this week, never Tuesday, Friday or the other wash day', () => {
    const mon = homeToday(started('1111111'), MON)
    expect(moveTargets(mon, 0)).toEqual([2, 5, 6])
    expect(moveTargets(mon, 1)).toEqual([2, 5, 6])
    const moved = moveWash(mon, 0, 2)
    expect(washDays(moved)).toEqual([2, 3])
    expect(laundryRows(moved)).toEqual([])
    expect(moveWash(mon, 0, 1)).toBe(mon)
    expect(moveWash(mon, 0, 4)).toBe(mon)
    // both may be at the weekend
    expect(washDays(moveWash(moveWash(mon, 0, 5), 1, 6))).toEqual([5, 6])
    // a new week starts with the app's own pick again
    expect(homeToday(moved, MON + 7).x).toBeUndefined()
  })

  it('an undone laundry tick takes its flag back', () => {
    const mon = homeToday(started('1111111'), MON)
    const [t, undo] = tickLaundry(mon, laundryRows(mon)[0])
    expect(t.x).toBeDefined()
    expect(undoTick(t, undo)).toEqual(mon)
  })
})

describe('the oboe question (Hanna, 19 Dec 2026)', () => {
  it('asks on Saturday and Sunday; yes puts the bike battery on next Tuesday’s list', () => {
    const sat = homeToday(started('2222222'), SAT)
    expect(oboeCard(sat)).toEqual({ week: MON })
    expect(oboeCard(homeToday(sat, MON))).toBeUndefined()
    const yes = answerOboe(sat, true)
    expect(oboeCard(yes)).toEqual({ week: MON, answer: 'y' })
    const tue = [SAT + 1, MON, TUE].reduce(homeToday, yes)
    const rows = todayRows(tue)
    expect(rows).toHaveLength(2)
    expect(rows.find((r) => r.p === BIKE)?.job.text).toBe('Charge the bike battery')
  })

  it('no, or no answer: no bike battery', () => {
    const sat = homeToday(started('2222222'), SAT)
    for (const h of [answerOboe(sat, false), sat]) {
      const tue = [SAT + 1, MON, TUE].reduce(homeToday, h)
      expect(todayRows(tue).map((r) => r.p)).not.toContain(BIKE)
    }
  })

  it('on a Tuesday rest day it is the only job; unticked it is a leftover on Wednesday', () => {
    const sat = answerOboe(homeToday(started('0010000'), SAT), true)
    const tue = [SAT + 1, MON, TUE].reduce(homeToday, sat)
    expect(todayRows(tue).map((r) => r.p)).toEqual([BIKE])
    const wed = homeToday(tue, WED)
    expect(todayRows(wed)[0]).toMatchObject({ p: BIKE, from: TUE })
  })

  it('is never pushed out by new picks', () => {
    const sat = answerOboe(homeToday(started('1111111'), SAT), true)
    const tue = [SAT + 1, MON, TUE].reduce(homeToday, sat)
    expect(todayRows(tue).map((r) => r.p)).toEqual([BIKE])
  })
})

describe('the first visit', () => {
  it('names the koala (at most 20 characters) and starts with the default numbers', () => {
    const named = nameKoala(undefined, '  Gumnut  ')!
    expect(named).toEqual({ n: 'Gumnut' })
    expect(nameKoala(undefined, '   ')).toBeUndefined()
    expect(Array.from(nameKoala(undefined, '🐨'.repeat(30))!.n!)).toHaveLength(20)
    // nothing is drawn before Start today
    expect(homeToday(named, SAT)).toBe(named)
    const [start] = setPerDay(named, DEFAULT_PER_DAY, SAT)
    expect(start.a).toBe(SAT)
    expect(todayRows(start)).toHaveLength(3)
    expect(start.d).toHaveLength(POSITIONS)
  })

  it('a changed number redraws today while nothing is ticked, else counts from tomorrow', () => {
    const [h] = setPerDay(nameKoala(undefined, 'Gumnut')!, DEFAULT_PER_DAY, MON)
    const [more, said] = setPerDay(h, '5222131', MON)
    expect(said).toBe('redrawn')
    expect(todayRows(more)).toHaveLength(5)
    const [ticked] = tick(h, todayRows(h)[0].p)
    const [later, said2] = setPerDay(ticked, '5222131', MON)
    expect(said2).toBe('tomorrow')
    expect(todayRows(later)).toHaveLength(2)
  })

  it('starting on a Saturday owes no wash from earlier that week; starting on a Monday does', () => {
    const [sat] = setPerDay(nameKoala(undefined, 'Gumnut')!, DEFAULT_PER_DAY, SAT)
    expect(laundryRows(sat).map((r) => r.p)).toEqual([FOLD])
    const [mon] = setPerDay(nameKoala(undefined, 'Gumnut')!, DEFAULT_PER_DAY, MON)
    expect(laundryRows(mon).map((r) => r.p)).toEqual([SORT, WASH])
    // the next week starts fresh
    expect(laundryRows(homeToday(sat, MON)).map((r) => r.p)).toEqual([SORT, WASH])
  })

  it('every job has a size, a rhythm and a room', () => {
    expect(ROOM_JOBS).toHaveLength(62)
    for (let p = 0; p < POSITIONS; p++) expect(jobAt(p)).toBeDefined()
  })
})

describe('the bike battery after its Tuesday (tester send-back, 19 Dec 2026)', () => {
  /** every job but the bike battery ticked, so only the battery is left over */
  const clear = (h: Home) => todayRows(h).filter((r) => r.p !== BIKE && !r.ticked).reduce((x, r) => tick(x, r.p)[0], h)
  const span = (h: Home, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i).reduce((x, n) => clear(homeToday(x, n)), h)
  const yesSat = () => clear(answerOboe(homeToday(started('2222222'), SAT), true))
  const TUE29 = TUE + 7

  it('an old unticked battery does not break a later Tuesday rest day', () => {
    const yes = yesSat()
    const tue = span(yes, SAT + 1, TUE)
    expect(todayRows(tue).map((r) => r.p)).toContain(BIKE)
    // left unticked; Tuesday becomes a rest day; no on Saturday 26
    const sat26 = answerOboe(span({ ...tue, w: '2022222' }, WED, SAT + 7), false)
    const tue29 = span(sat26, SAT + 8, TUE29)
    expect(todayRows(tue29)).toEqual([])
    // it waits as an ordinary leftover, oldest first, within the day's number
    const wed30 = homeToday(tue29, TUE29 + 1)
    expect(todayRows(wed30)[0]).toMatchObject({ p: BIKE, from: TUE })
    const rows = todayRows(wed30)
    expect(rows).toHaveLength(2)
    expect(rows.find((r) => r.p === BIKE)).toMatchObject({ from: TUE })
  })

  it('an old battery waits on every 0 day, not only Tuesdays', () => {
    const yes = yesSat()
    const tue = span(yes, SAT + 1, TUE)
    const rest = span({ ...tue, w: '2200022' }, WED, dayNum('2026-12-25'))
    expect(todayRows(rest)).toEqual([])
    expect(listOf(rest.t).map((e) => e.p)).toContain(BIKE)
    const sat = homeToday({ ...rest, w: '2200012' }, SAT + 7)
    expect(todayRows(sat)).toHaveLength(1)
    expect(todayRows(sat)[0]).toMatchObject({ p: BIKE, from: TUE })
  })

  it('a new Tuesday with a yes brings the battery due that day, not last week’s', () => {
    const yes = yesSat()
    const sat26 = answerOboe(span(yes, SAT + 1, SAT + 7), true)
    const tue29 = span({ ...sat26, w: '2022222' }, SAT + 8, TUE29)
    expect(todayRows(tue29).map((r) => r.p)).toEqual([BIKE])
    expect(todayRows(tue29)[0].from).toBeUndefined()
    expect(listOf(tue29.t).filter((e) => e.p === BIKE)).toHaveLength(1)
  })

  it('comes as a leftover "From Tuesday" when Home is first opened after that Tuesday', () => {
    const yes = yesSat()
    const wed = homeToday(yes, WED)
    expect(todayRows(wed)[0]).toMatchObject({ p: BIKE, from: TUE })
    // a later first open, on a rest day: it waits for the next day above 0
    const restSun = homeToday({ ...yes, w: '2222220' }, SAT + 8)
    expect(todayRows(restSun)).toEqual([])
    const mon = homeToday(restSun, MON + 7)
    expect(todayRows(mon)[0]).toMatchObject({ p: BIKE, from: TUE })
  })

  it('no answer or no: nothing comes after a skipped Tuesday', () => {
    const sat = homeToday(started('2222222'), SAT)
    for (const h of [sat, answerOboe(sat, false)]) expect(listOf(homeToday(h, WED).t).map((e) => e.p)).not.toContain(BIKE)
  })
})

describe('"Only N jobs could come up today."', () => {
  it('not after switching one job off, only when too few jobs are left', () => {
    const h = homeToday(started('3333333'), MON)
    expect(fewerCouldComeUp(h)).toBe(false)
    const off = switchJob(h, todayRows(h)[0].p, false)
    expect(todayRows(off)).toHaveLength(2)
    expect(fewerCouldComeUp(off)).toBe(false)
    // all but one room job switched off
    const few = ROOM_JOBS.reduce((x, _, p) => (p === 0 ? x : switchJob(x, p, false)), h)
    expect(todayRows(few).length).toBeLessThan(3)
    expect(fewerCouldComeUp(few)).toBe(true)
  })
})
