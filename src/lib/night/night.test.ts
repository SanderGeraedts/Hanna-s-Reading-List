import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { skyNow, starSky } from '../stars/starSky'
import {
  isSheepMilestone,
  isStarMilestone,
  listeningLine,
  milestonesOn,
  milestonesToday,
  nightMilestones,
  nightNumbers,
  numbersLine,
  seasonSteps,
  stepLabel,
  tonightsRead,
  topLine,
  viewDay,
} from './night'

const nights = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

let next = 0
const sleepy = (days: string[], over: Partial<Book> = {}): Book => ({
  id: `s${next++}`,
  title: `Sleep ${next}`,
  authors: [],
  color: '#335',
  status: 'read',
  addedAt: 0,
  sleepRead: true,
  readingLog: Object.fromEntries(days.map((d) => [d, 0.1])),
  ...over,
})

describe('the season switch', () => {
  it('goes from the season of the first sleep-read night to today’s, a year’s winter after its autumn', () => {
    const books = [sleepy(['2026-07-10', '2026-10-02', '2026-12-01'])]
    const steps = seasonSteps(books, '2026-12-04')
    expect(steps.map(stepLabel)).toEqual(['Summer 2026', 'Autumn 2026', 'Winter 2026'])
    expect(viewDay(steps[0], '2026-12-04')).toBe('2026-08-31')
    expect(viewDay(steps[2], '2026-12-04')).toBe('2026-12-04')
  })

  it('in February, the winter of the year before comes just before Now', () => {
    const steps = seasonSteps([sleepy(['2025-11-20'])], '2026-02-10')
    expect(steps.map(stepLabel)).toEqual(['Autumn 2025', 'Winter 2025', 'Winter 2026'])
  })

  it('goes back from December to the spring after a first night in January or February (T-0310)', () => {
    const steps = seasonSteps([sleepy(['2026-02-10', '2026-04-02'])], '2026-12-30')
    expect(steps.map(stepLabel)).toEqual(['Spring 2026', 'Summer 2026', 'Autumn 2026', 'Winter 2026'])
  })

  it('has the winter she started in before spring, as it stood at the end of February (T-0310)', () => {
    for (const first of ['2026-01-05', '2026-02-10', '2026-02-28']) {
      const steps = seasonSteps([sleepy([first, '2026-04-02'])], '2026-05-10')
      expect(steps.map(stepLabel)).toEqual(['Winter 2026', 'Spring 2026'])
      expect(viewDay(steps[0], '2026-05-10')).toBe('2026-02-28')
    }
    expect(viewDay({ year: 2028, season: 'winter' }, '2028-07-01')).toBe('2028-02-29')
    // Now is always the last one, also for who listened long before
    expect(seasonSteps([sleepy(['2025-11-20'])], '2026-10-10').map(stepLabel)).toEqual(['Autumn 2025', 'Winter 2025', 'Winter 2026', 'Spring 2026', 'Summer 2026', 'Autumn 2026'])
    // a first night in spring has no winter before it
    expect(seasonSteps([sleepy(['2026-04-02'])], '2026-07-10').map(stepLabel)).toEqual(['Spring 2026', 'Summer 2026'])
  })

  it('is only Now without any sleep-read nights', () => {
    expect(seasonSteps([], '2026-12-04').map(stepLabel)).toEqual(['Winter 2026'])
  })
})

describe("tonight's listening", () => {
  it('is the sleep read she is on, with its series, number and how far', () => {
    const a = sleepy(['2026-12-01'], { title: 'Bedtime Fox 2', series: 'Bedtime Fox', seriesIndex: 2, status: 'reading', progress: 0.4 })
    const b = sleepy(['2026-11-01'], { title: 'Bedtime Fox 1', series: 'Bedtime Fox', seriesIndex: 1, status: 'read' })
    const l = tonightsRead([a, b])!
    expect(l.book.id).toBe(a.id)
    expect(listeningLine(l)).toBe('Bedtime Fox · book 2 · 40% listened')
    expect(tonightsRead([b])).toBeNull()
  })

  it('counts this month’s nights, the longest run this year and the sleep reads finished this year', () => {
    const books = [
      sleepy([...nights('2026-11-01', 12), ...nights('2026-12-01', 3)], { finished: ['2026-11-12', '2025-12-30'] }),
      sleepy([], { finished: ['2026-12-02'] }),
    ]
    const n = nightNumbers(books, '2026-12-04')
    expect(n).toEqual({ monthNights: 3, longestRun: 12, finishedThisYear: 2 })
    expect(numbersLine(n)).toBe('This month: 3 nights · longest run: 12 nights in a row · 2 sleep reads finished this year')
    expect(numbersLine({ monthNights: 1, longestRun: 1, finishedThisYear: 1 })).toBe('This month: 1 night · longest run: 1 night in a row · 1 sleep read finished this year')
  })

  it('says tonight’s sleep read, the filling constellation and the sheep in the top line', () => {
    const books = [sleepy(nights('2026-12-01', 5), { title: 'Bedtime Fox 2', status: 'reading' })]
    const now = skyNow(starSky(books, '2026-12-05'), '2026-12-05')
    expect(topLine({ listening: tonightsRead(books), now, sheep: 5 })).toBe('Tonight: Bedtime Fox 2 · Auriga 3 of 5 · 5 sheep this year')
    expect(topLine({ listening: null, now, sheep: 1 })).toBe('Auriga 3 of 5 · 1 sheep this year')
  })
})

describe('golden milestones', () => {
  it('has sheep at 50/100/250/500/1000 and stars at 25/50/100/200', () => {
    expect([1, 49, 50, 100, 250, 500, 999, 1000, 2000].filter(isSheepMilestone)).toEqual([50, 100, 250, 500, 1000, 2000])
    expect([10, 25, 50, 75, 100, 150, 200, 400].filter(isStarMilestone)).toEqual([25, 50, 100, 200, 400])
  })

  it('shows a milestone on the day after its night, and keeps it on that night', () => {
    const days = nights('2026-01-01', 60)
    const books = [sleepy(days)]
    const list = nightMilestones(books, starSky(books, '2026-03-02'), '2026-03-02')
    const fifty = list.find((m) => m.text === '50 sheep counted!')!
    expect(fifty.night).toBe(days[49])
    expect(list.find((m) => m.text === '25 stars lit!')?.night).toBe(days[24])
    expect(list.find((m) => m.kind === 'instrument')?.night).toBe(days[29])
    expect(milestonesToday(list, addDays(days[49], 1))).toContainEqual(fifty)
    expect(milestonesToday(list, addDays(days[49], 2))).not.toContainEqual(fifty)
    expect(milestonesOn(list, [days[49]], ['sheep'])).toEqual([fifty])
  })

  it('says when all four rare sheep are found in a year', () => {
    const days = nights('2026-01-01', 200)
    const books = [sleepy(days, { finished: ['2026-01-03'] })]
    const list = nightMilestones(books, starSky(books, '2026-12-31'), '2026-12-31')
    const all = list.filter((m) => m.kind === 'rare')
    expect(all).toHaveLength(1)
    expect(all[0].text).toBe('All four rare sheep found!')
  })
})
