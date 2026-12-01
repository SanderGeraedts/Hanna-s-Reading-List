import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { isWet, weatherOf } from '../garden/weather'
import {
  CARE_ACTIONS,
  MAX_POINTS_A_DAY,
  care,
  isMuddy,
  levelName,
  levelOf,
  moodOf,
  paceOf,
  rainyOn,
  settle,
  towardNext,
  towardWords,
  trickOfLevel,
  tricksKnown,
  walkDays,
} from './friendship'
import type { CareAction } from './friendship'
import type { Dog } from './store'

/** Friendship with her dog (T-0154, D-0122). Today is Sunday 29 November 2026. */

const TODAY = '2026-11-29'
let n = 0
const book = (over: Partial<Book>): Book => ({ id: `b${++n}`, title: `Book ${n}`, authors: ['A'], color: '#123', status: 'reading', addedAt: 1, ...over }) as Book
const readOn = (days: string[], over: Partial<Book> = {}) => book({ readingLog: Object.fromEntries(days.map((d) => [d, 0.05])), ...over })
const dayAdd = (d: string, k: number) => new Date(Date.parse(`${d}T00:00:00Z`) + k * 86_400_000).toISOString().slice(0, 10)
/** a day of the garden's rain and one without, near today */
const RAINY = Array.from({ length: 200 }, (_, i) => dayAdd(TODAY, -i)).find((d) => isWet(weatherOf(d)))!
const DRY = Array.from({ length: 200 }, (_, i) => dayAdd(TODAY, -i)).find((d) => !isWet(weatherOf(d)))!

const ACTIONS = CARE_ACTIONS.filter((a): a is Exclude<CareAction, 'walk'> => a !== 'walk')

describe('care and its daily caps', () => {
  it('gives each action its points only up to its cap: 13 a day at most', () => {
    expect(MAX_POINTS_A_DAY).toBe(13)
    const days = walkDays([readOn([RAINY])])
    let dog: Dog = { d: RAINY }
    dog = settle(dog, days, RAINY)
    expect(dog.p).toBe(3)
    for (let i = 0; i < 5; i++) for (const a of ACTIONS) dog = care(dog, a, days, RAINY, true).dog
    expect(dog.p).toBe(13)
    expect(dog.a).toBe('131122')
    // past the cap she is still happy, but nothing grows
    const again = care(dog, 'pet', days, RAINY, true)
    expect(again.grew).toBe(false)
    expect(again.dog.p).toBe(13)
  })

  it('starts the counts again on a new day', () => {
    const days = new Set<string>()
    let dog: Dog = { d: '2026-11-28' }
    for (let i = 0; i < 4; i++) dog = care(dog, 'pet', days, '2026-11-28', false).dog
    expect(dog).toMatchObject({ p: 3, a: '030000' })
    const next = care(dog, 'pet', days, TODAY, false)
    expect(next.grew).toBe(true)
    expect(next.dog).toMatchObject({ p: 4, d: TODAY, a: '010000' })
  })

  it('counts a walk once per reading day, never for only sleep reads or none', () => {
    const days = walkDays([readOn([TODAY]), readOn(['2026-11-27'], { sleepRead: true })])
    expect(days.has('2026-11-27')).toBe(false)
    const once = settle({ d: TODAY }, days, TODAY)
    expect(once.p).toBe(3)
    expect(settle(once, days, TODAY)).toEqual(once)
    // a day of only kept days is not in the books at all, so no walk
    expect(settle({ d: TODAY }, new Set(), TODAY).p).toBeUndefined()
  })

  it('counts missed reading days the next time, and never twice', () => {
    const days = walkDays([readOn(['2026-11-25', '2026-11-26', '2026-11-28'])])
    // last counted on the 25th with its walk; the 26th and 28th come in now
    const dog = settle({ d: '2026-11-25', a: '100000', p: 3 }, days, TODAY)
    expect(dog).toMatchObject({ p: 9, d: TODAY })
    expect(dog.a).toBeUndefined()
    expect(settle(dog, days, TODAY).p).toBe(9)
    // pages logged on the counted day after the app was closed: counted once, the next time
    const late = settle({ d: '2026-11-25', p: 0 }, days, '2026-11-26')
    expect(late.p).toBe(6)
  })

  it('washing gives points only while muddy; muddy only on a rainy reading day', () => {
    const rainyRead = walkDays([readOn([RAINY])])
    expect(isMuddy({ d: RAINY }, rainyRead, RAINY, true)).toBe(true)
    expect(isMuddy({ d: DRY }, walkDays([readOn([DRY])]), DRY, false)).toBe(false)
    expect(isMuddy({ d: RAINY }, new Set(), RAINY, true)).toBe(false)
    const washed = care(settle({ d: RAINY }, rainyRead, RAINY), 'wash', rainyRead, RAINY, true)
    expect(washed.grew).toBe(true)
    expect(washed.dog.p).toBe(5)
    expect(isMuddy(washed.dog, rainyRead, RAINY, true)).toBe(false)
    // a bath while clean: happy, no points
    const clean = care({ d: DRY }, 'wash', walkDays([readOn([DRY])]), DRY, false)
    expect(clean.grew).toBe(false)
  })

  it('takes the town’s real weather when there is one, else the garden’s', () => {
    expect(rainyOn(RAINY)).toBe(true)
    expect(rainyOn(RAINY, () => 'sun')).toBe(false)
    expect(rainyOn(DRY, () => 'rain')).toBe(true)
    expect(rainyOn(DRY, () => undefined)).toBe(false)
  })

  it('never takes points away', () => {
    const dog = settle({ d: '2026-01-01', p: 500 }, new Set(), TODAY)
    expect(dog.p).toBe(500)
  })
})

describe('levels, pace and tricks', () => {
  it('levels from points at each threshold', () => {
    expect(levelOf(0)).toBe(1)
    expect(levelOf(39)).toBe(1)
    expect(levelOf(40)).toBe(2)
    expect(levelOf(99)).toBe(2)
    expect(levelOf(100)).toBe(3)
    expect(levelOf(699)).toBe(8)
    expect(levelOf(899)).toBe(9)
    expect(levelOf(900)).toBe(10)
    expect(levelOf(99_999)).toBe(10)
    expect(levelName(10)).toBe('Best friend')
    expect(levelName(1)).toBe('New friends')
  })
  it('walks 1.00 at level 1 and 1.45 at Best friend', () => {
    expect(paceOf(1)).toBe(1)
    expect(paceOf(5)).toBe(1.2)
    expect(paceOf(10)).toBe(1.45)
  })
  it('knows tricks by level; the last trick only at Best friend', () => {
    expect(tricksKnown(1)).toEqual(['sit', 'paw', 'rollOver'])
    expect(tricksKnown(3)).toEqual(['sit', 'paw', 'rollOver', 'spin'])
    expect(tricksKnown(5)).toEqual(['sit', 'paw', 'rollOver', 'spin', 'highFive'])
    expect(tricksKnown(7)).toEqual(['sit', 'paw', 'rollOver', 'spin', 'highFive', 'wave'])
    expect(tricksKnown(9)).not.toContain('bow')
    expect(tricksKnown(10)).toEqual(['sit', 'paw', 'rollOver', 'spin', 'highFive', 'wave', 'bow'])
    // the first finished walk teaches Play dead (Hanna, 29 Nov)
    expect(tricksKnown(1, 1)).toContain('playDead')
    expect(trickOfLevel(3)).toBe('spin')
    expect(trickOfLevel(4)).toBeUndefined()
    expect(trickOfLevel(10)).toBe('bow')
  })
  it('the heart: share toward the next level, in words', () => {
    expect(towardNext(70)).toBeCloseTo(0.5)
    expect(towardNext(900)).toBe(1)
    expect(towardWords(0.05)).toBe('just started')
    expect(towardWords(0.5)).toBe('about halfway')
    expect(towardWords(0.9)).toBe('almost there')
  })
})

describe('her mood', () => {
  it('happy on a reading day, sleepy without reading yet, longing after two days without', () => {
    expect(moodOf([readOn([TODAY])], TODAY)).toBe('happy')
    expect(moodOf([readOn(['2026-11-28'])], TODAY)).toBe('sleepy')
    expect(moodOf([readOn(['2026-11-27'])], TODAY)).toBe('sleepy')
    expect(moodOf([readOn(['2026-11-26'])], TODAY)).toBe('longing')
    expect(moodOf([], TODAY)).toBe('sleepy')
    // never another mood, whatever the books
    const seen = new Set(Array.from({ length: 60 }, (_, i) => moodOf([readOn([dayAdd(TODAY, -i)])], TODAY)))
    expect([...seen].every((m) => ['happy', 'sleepy', 'longing'].includes(m))).toBe(true)
  })
})

describe('the Best friend badge', () => {
  it('is earned at 900 points, the Best friend threshold, and not before', async () => {
    const { badges } = await import('../badges')
    const { THRESHOLDS } = await import('./friendship')
    const of = (p?: number) => badges([], TODAY, { dogPoints: p }).find((b) => b.id === 'dog-best-friend')!
    expect(THRESHOLDS[9]).toBe(900)
    expect(badges([], TODAY, {}).some((b) => b.id === 'dog-best-friend')).toBe(false)
    expect(of(0).earned).toBe(false)
    expect(of(899).earned).toBe(false)
    expect(of(900)).toMatchObject({ earned: true, name: 'Best friend', icon: '💛' })
  })
})
