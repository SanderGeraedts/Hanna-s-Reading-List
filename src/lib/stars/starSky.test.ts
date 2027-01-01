import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { CONSTELLATIONS, constellationsOf } from './constellations'
import type { SkyRegion } from './constellations'
import { layoutSky } from './projection'
import {
  BONUS_EVERY,
  constellationBooks,
  fillingLine,
  finishedLastNight,
  litStars,
  nightBooks,
  seasonJustEnded,
  skyNow,
  starSky,
  yearSkies,
} from './starSky'

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** `n` nights in a row from `from`. */
const nightsFrom = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

let next = 0
const sleepBook = (days: string[], over: Partial<Book> = {}): Book => ({
  id: `s${next++}`,
  title: `Sleep ${next}`,
  authors: [],
  color: '#335',
  status: 'reading',
  addedAt: next,
  sleepRead: true,
  readingLog: Object.fromEntries(days.map((d) => [d, 0.1])),
  ...over,
})

const starsIn = (region: SkyRegion) => constellationsOf(region).reduce((n, c) => n + c.stars.length, 0)

describe('the constellations (real data)', () => {
  it('has six to eight constellations per season, and a southern sky', () => {
    for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) {
      const list = constellationsOf(season)
      expect(list.length, season).toBeGreaterThanOrEqual(6)
      expect(list.length, season).toBeLessThanOrEqual(8)
    }
    expect(constellationsOf('southern').map((c) => c.name)).toEqual(['Triangulum Australe', 'Crux', 'Centaurus', 'Scorpius'])
  })

  it('puts the easy, small ones first in every season', () => {
    for (const region of ['winter', 'spring', 'summer', 'autumn', 'southern'] as const) {
      const counts = constellationsOf(region).map((c) => c.stars.length)
      expect(counts, region).toEqual([...counts].sort((a, b) => a - b))
    }
    expect(constellationsOf('winter')[0].name).toBe('Canis Minor')
    expect(constellationsOf('autumn')[0].name).toBe('Triangulum')
  })

  it('has the stars and lines each figure really has', () => {
    const count = Object.fromEntries(CONSTELLATIONS.map((c) => [c.name, c.stars.length]))
    expect(count).toMatchObject({ Orion: 8, Cassiopeia: 5, 'Ursa Major': 7, 'Ursa Minor': 7, Crux: 5, Triangulum: 3, Lyra: 6, Leo: 9, Cygnus: 7 })
    // Orion's belt: Alnitak, Alnilam and Mintaka nearly in a straight line
    const orion = CONSTELLATIONS.find((c) => c.id === 'orion')!
    const belt = ['Alnitak', 'Alnilam', 'Mintaka'].map((n) => orion.stars.find((st) => st.name === n)!)
    const angle = (a: (typeof belt)[0], b: (typeof belt)[0]) => (Math.atan2(b.dec - a.dec, (b.ra - a.ra) * 15) * 180) / Math.PI
    expect(Math.abs(angle(belt[0], belt[1]) - angle(belt[1], belt[2]))).toBeLessThan(12)
    // and about three degrees long, end to end
    expect(Math.hypot(belt[0].dec - belt[2].dec, (belt[0].ra - belt[2].ra) * 15)).toBeCloseTo(2.7, 0)
    // Polaris is the pole star
    expect(CONSTELLATIONS.find((c) => c.id === 'ursa-minor')!.stars[0].dec).toBeGreaterThan(89)
  })

  it('keeps every line on its own stars, every figure in one piece, and the data sane', () => {
    const ids = new Set<string>()
    for (const c of CONSTELLATIONS) {
      expect(ids.has(c.id), c.id).toBe(false)
      ids.add(c.id)
      expect(c.lines.length, c.name).toBeGreaterThan(0)
      for (const st of c.stars) {
        expect(st.ra, st.name).toBeGreaterThanOrEqual(0)
        expect(st.ra, st.name).toBeLessThan(24)
        expect(Math.abs(st.dec), st.name).toBeLessThanOrEqual(90)
        expect(st.mag, st.name).toBeLessThan(5.5)
      }
      for (const [a, b] of c.lines) {
        expect(a, c.name).not.toBe(b)
        expect(c.stars[a], `${c.name} ${a}`).toBeDefined()
        expect(c.stars[b], `${c.name} ${b}`).toBeDefined()
      }
      // the myth: two or three sentences
      const sentences = c.myth.split(/(?<=[.!?])\s+/).length
      expect(sentences, c.name).toBeGreaterThanOrEqual(2)
      expect(sentences, c.name).toBeLessThanOrEqual(3)
    }
  })

  it('only puts constellations in a season that rise high enough over the Netherlands', () => {
    // at 52° north a star with a declination under -38° never rises; seasonal ones stay well above it
    for (const c of CONSTELLATIONS.filter((x) => x.region !== 'southern'))
      for (const st of c.stars) expect(st.dec, `${c.name} ${st.name}`).toBeGreaterThan(-31)
    // and the southern sky really is the one she can't see from home
    for (const id of ['crux', 'centaurus', 'triangulum-australe']) for (const st of CONSTELLATIONS.find((c) => c.id === id)!.stars) expect(st.dec).toBeLessThan(-36)
  })

  it('draws a constellation in its real shape: Cassiopeia is a W, wider than tall', () => {
    const [cas] = layoutSky([CONSTELLATIONS.find((c) => c.id === 'cassiopeia')!])
    const xs = cas.map((p) => p.x)
    const ys = cas.map((p) => p.y)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(Math.max(...ys) - Math.min(...ys))
    // seen from the ground, east is on the left: Caph (smallest RA, the west end) is right of Segin
    expect(cas[0].x).toBeGreaterThan(cas[4].x)
    for (const p of cas) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(1)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(1)
    }
  })
})

describe('one star per sleep-read night', () => {
  it('lights the next star of the season’s first constellation each night', () => {
    const books = [sleepBook(['2026-01-05', '2026-01-06', '2026-01-07'])]
    const sky = starSky(books, '2026-01-31')
    const winter = sky.years[0].seasons.winter
    expect(winter.constellations[0].c.name).toBe('Canis Minor')
    expect(winter.constellations[0].nights).toEqual(['2026-01-05', '2026-01-06'])
    expect(winter.constellations[0].doneOn).toBe('2026-01-06')
    expect(winter.constellations[1].c.name).toBe('Auriga')
    expect(winter.constellations[1].nights).toEqual(['2026-01-07'])
    expect(sky.finished.map((l) => l.c.name)).toEqual(['Canis Minor'])
  })

  it('counts a night once, however many sleep reads she heard, and only nights up to today', () => {
    const books = [sleepBook(['2026-04-01', '2026-04-02']), sleepBook(['2026-04-02']), sleepBook(['2026-04-03'], { sleepRead: false })]
    const sky = starSky(books, '2026-04-02')
    expect(litStars(sky.years[0].seasons.spring)).toBe(2)
    expect(starSky(books, '2026-04-01').years[0].seasons.spring.constellations[0].nights).toEqual(['2026-04-01'])
  })

  it('counts a sleep read finished that night, and not a book that isn’t a sleep read', () => {
    const books = [sleepBook([], { status: 'read', finished: ['2026-07-10'] }), { ...sleepBook(['2026-07-11']), sleepRead: false }]
    const sky = starSky(books, '2026-07-31')
    expect(sky.years[0].seasons.summer.constellations[0].nights).toEqual(['2026-07-10'])
  })

  it('picks the sky by the night’s season, December starting a new winter', () => {
    const books = [sleepBook(['2026-02-27', '2026-02-28', '2026-03-01', '2026-06-01', '2026-09-01', '2026-12-01'])]
    const sky = starSky(books, '2026-12-31')
    const y = sky.years[0].seasons
    expect(y.winter.constellations[0].nights).toEqual(['2026-02-27', '2026-02-28'])
    expect(y.winter.constellations[1].nights).toEqual([])
    expect(sky.years[1].seasons.winter.constellations[0].nights).toEqual(['2026-12-01'])
    expect(y.spring.constellations[0].nights).toEqual(['2026-03-01'])
    expect(y.summer.constellations[0].nights).toEqual(['2026-06-01'])
    expect(y.autumn.constellations[0].nights).toEqual(['2026-09-01'])
  })

  it('keeps one winter in one sky over New Year (D-0176)', () => {
    const books = [sleepBook(['2026-12-30', '2026-12-31', '2027-01-01'])]
    const sky = starSky(books, '2027-01-02')
    expect(sky.years.map((y) => y.year)).toEqual([2027])
    const [first, second] = sky.years[0].seasons.winter.constellations
    expect(first.nights).toEqual(['2026-12-30', '2026-12-31'])
    expect(second.nights).toEqual(['2027-01-01'])
    // the same sky on New Year's Eve, on New Year's Day and as "Your winter sky" on 1 March
    expect(litStars(skyNow(starSky(books, '2026-12-31'), '2026-12-31').sky)).toBe(2)
    expect(litStars(skyNow(starSky(books, '2027-01-01'), '2027-01-01').sky)).toBe(3)
    expect(litStars(seasonJustEnded(starSky(books, '2027-03-01'), '2027-03-01')!)).toBe(3)
    expect(yearSkies(sky, 2027).map(litStars)).toEqual([3, 0, 0, 0])
  })

  it('can finish a whole winter sky from December to February, leap years too, and starts fresh the next December', () => {
    const books = [sleepBook([...nightsFrom('2026-12-01', starsIn('winter')), '2027-12-01', '2028-02-29'])]
    const sky = starSky(books, '2028-03-01')
    expect(sky.years.map((y) => y.year)).toEqual([2027, 2028])
    expect(sky.years[0].seasons.winter.completedOn).toBe(addDays('2026-12-01', starsIn('winter') - 1))
    expect(sky.seasonDone.winter).toBeDefined()
    expect(sky.years[1].seasons.winter.constellations[0].nights).toEqual(['2027-12-01', '2028-02-29'])
  })

  it('is the same on every device: the order of her books changes nothing', () => {
    const a = sleepBook(nightsFrom('2026-09-01', 20))
    const b = sleepBook(nightsFrom('2026-10-05', 30))
    const one = starSky([a, b], '2026-11-30')
    const two = starSky([b, a], '2026-11-30')
    expect(JSON.stringify(two)).toBe(JSON.stringify(one))
  })
})

describe('a finished season sky', () => {
  it('finishes when all its constellations are lit, then brings a bonus thing every few nights', () => {
    const total = starsIn('summer')
    const books = [sleepBook(nightsFrom('2026-06-01', total + BONUS_EVERY * 5))]
    const summer = starSky(books, '2026-08-31').years[0].seasons.summer
    expect(summer.constellations.every((l) => l.doneOn)).toBe(true)
    expect(summer.completedOn).toBe(addDays('2026-06-01', total - 1))
    expect(summer.bonus.map((b) => b.kind)).toEqual(['planet', 'shooting-star', 'milky-way', 'moon', 'shooting-star'])
    expect(summer.bonus[0].night).toBe(addDays('2026-06-01', total - 1 + BONUS_EVERY))
  })

  it('moves on to nothing new before the season is done: no bonus while stars are left', () => {
    const books = [sleepBook(nightsFrom('2026-06-01', 10))]
    expect(starSky(books, '2026-08-31').years[0].seasons.summer.bonus).toEqual([])
  })

  it('unlocks the southern sky only when every season’s sky has been finished', () => {
    const three = [...nightsFrom('2026-03-01', 92), ...nightsFrom('2026-06-01', 92), ...nightsFrom('2026-09-01', starsIn('autumn') + 12)]
    const notYet = starSky([sleepBook(three)], '2026-11-30')
    expect(Object.keys(notYet.seasonDone).sort()).toEqual(['autumn', 'spring', 'summer'])
    expect(notYet.southern.unlockedOn).toBeUndefined()
    expect(notYet.southern.constellations.every((l) => l.nights.length === 0)).toBe(true)
    // with January and February's winter finished too, autumn is the last season to be finished
    const all = starSky([sleepBook([...nightsFrom('2026-01-01', 59), ...three])], '2026-11-30')
    const autumnDone = all.years[0].seasons.autumn.completedOn!
    expect(all.southern.unlockedOn).toBe(autumnDone)
    const south = all.southern.constellations
    expect(south.map((l) => l.c.name)).toEqual(['Triangulum Australe', 'Crux', 'Centaurus', 'Scorpius'])
    expect(south[0].nights[0] > autumnDone).toBe(true)
    // the 3rd, 6th… extra night is still a bonus thing, the rest are southern stars
    expect(all.years[0].seasons.autumn.bonus.length).toBe(12 / BONUS_EVERY)
    expect(south.reduce((n, l) => n + l.nights.length, 0)).toBe(8)
    expect(all.finished.filter((l) => l.c.region === 'southern').map((l) => l.c.name)).toEqual(['Triangulum Australe', 'Crux'])
  })

  it('keeps the southern sky across years (it is the reward, not a fresh sky)', () => {
    const nights = [...nightsFrom('2026-01-01', 59), ...nightsFrom('2026-03-01', 92), ...nightsFrom('2026-06-01', 92), ...nightsFrom('2026-09-01', starsIn('autumn') + 12)]
    const next = nightsFrom('2027-01-01', starsIn('winter') + 6)
    const sky = starSky([sleepBook([...nights, ...next])], '2027-02-28')
    const count = (x: ReturnType<typeof starSky>) => x.southern.constellations.reduce((n, l) => n + l.nights.length, 0)
    expect(count(starSky([sleepBook(nights)], '2026-12-31'))).toBe(8)
    // six extra nights in 2027: two bonus things, four more southern stars
    expect(count(sky)).toBe(12)
  })
})

describe('what she sees', () => {
  it('says which constellation is filling: "3 of 5 · Auriga"', () => {
    const books = [sleepBook(nightsFrom('2026-12-01', 5))]
    const now = skyNow(starSky(books, '2026-12-05'), '2026-12-05')
    expect(now.season).toBe('winter')
    expect(fillingLine(now)).toBe('3 of 5 · Auriga')
  })

  it('shows the morning card the day after a constellation was finished, with the books of its nights', () => {
    const a = sleepBook(['2026-10-01'], { title: 'Moon tales' })
    const b = sleepBook(['2026-10-02', '2026-10-03'], { title: 'Owl tales' })
    const sky = starSky([a, b], '2026-10-04')
    expect(finishedLastNight(sky, '2026-10-03')).toEqual([])
    const [tri] = finishedLastNight(sky, '2026-10-04')
    expect(tri.c.name).toBe('Triangulum')
    expect(constellationBooks([a, b], tri).map((x) => x.title)).toEqual(['Moon tales', 'Owl tales'])
    expect(finishedLastNight(sky, '2026-10-05')).toEqual([])
    expect(nightBooks([a, b], '2026-10-02').map((x) => x.title)).toEqual(['Owl tales'])
  })

  it('shows "Your autumn sky" on the first day of winter, and nothing on other days or without stars', () => {
    const books = [sleepBook(nightsFrom('2026-09-10', 4))]
    const sky = starSky(books, '2026-12-01')
    expect(seasonJustEnded(sky, '2026-12-01')?.season).toBe('autumn')
    expect(seasonJustEnded(sky, '2026-12-02')).toBeNull()
    expect(seasonJustEnded(sky, '2026-09-01')).toBeNull()
  })

  it('gives the year story its four season skies, winter first', () => {
    const sky = starSky([sleepBook(['2026-01-10', '2026-07-10'])], '2026-12-31')
    const four = yearSkies(sky, 2026)
    expect(four.map((s) => s.season)).toEqual(['winter', 'spring', 'summer', 'autumn'])
    expect(four.map(litStars)).toEqual([1, 0, 1, 0])
    expect(yearSkies(sky, 2025).map(litStars)).toEqual([0, 0, 0, 0])
  })
})

describe('the lines grow star by star (Night page, 4 Dec 2026)', () => {
  it('draws a line only once both its stars are lit, and every line when finished', async () => {
    const { litLines } = await import('./starSky')
    const c = constellationsOf('winter').find((x) => x.lines.length >= 2)!
    expect(litLines({ c, nights: [] })).toEqual([])
    expect(litLines({ c, nights: ['2026-12-01'] })).toEqual([])
    const some = litLines({ c, nights: c.stars.slice(0, 2).map(() => '2026-12-01') })
    for (const [a, b] of some) expect(Math.max(a, b)).toBeLessThan(2)
    expect(litLines({ c, nights: c.stars.map(() => '2026-12-01') })).toEqual(c.lines)
  })
})
