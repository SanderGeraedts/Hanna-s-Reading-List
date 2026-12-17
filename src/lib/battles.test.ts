import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  BATTLES_BUDGET,
  FOES,
  FX,
  GIFT,
  MAX_LEVEL,
  SEASON,
  battlesBytes,
  blocked,
  buyOutfit,
  canReset,
  cleanBattles,
  foeAt,
  heroOf,
  levelUp,
  mergeBattles,
  newBattles,
  nextArrival,
  phaseOf,
  playTurn,
  pointsEarned,
  pointsSpent,
  resetTree,
  startFight,
} from './battles'
import type { Battles, Move } from './battles'

const DAY = '2026-12-17' // a Thursday

/** A sensible way to play: defend when warned, tea when low, the helper and spells when there. */
function choose(b: Battles): Move {
  const f = b.f!
  const hero = heroOf(b)
  const foe = foeAt(b.n)
  if (f.e & FX.warn) return 'defend'
  if (!blocked(b, 'tea') && f.h <= Math.max(1, foe.atk * 2 - hero.def)) return 'tea'
  if (!blocked(b, 'helper')) return 'helper'
  if (!blocked(b, 'cliff')) return 'cliff'
  if (!blocked(b, 'twist') && !(f.e & FX.nibbled)) return 'twist'
  return 'attack'
}

function fight(b: Battles, today = DAY): { outcome: 'won' | 'lost'; turns: number; b: Battles } {
  let s = startFight(b, today, 1)
  for (let turns = 1; turns < 60; turns++) {
    const r = playTurn(s, choose(s), today, 1 + turns)
    s = r.b
    if (r.outcome) return { outcome: r.outcome, turns, b: s }
  }
  throw new Error('a fight that never ends')
}

/** spends points evenly over the four branches, then outfits */
function spend(b: Battles, points: number): Battles {
  let s = b
  for (let round = 0; round < 40; round++) {
    const before = s
    for (const i of [0, 1, 3, 2]) s = levelUp(s, i, points, 1)
    if (s === before) for (const i of [0, 1, 2]) s = buyOutfit(s, i, points, 1)
    if (s === before) break
  }
  return s
}

const hero = (n = 0) => ({ ...newBattles(DAY, [0, 0, 0], 1), n })

describe('Bookish Battles', () => {
  it('the welcome gift buys two or three upgrades and beats the first creature', () => {
    const b = levelUp(levelUp(hero(), 0, GIFT, 1), 1, GIFT, 1)
    expect(pointsSpent(b)).toBe(6)
    expect(levelUp(b, 2, GIFT, 1)).toEqual(levelUp(b, 2, GIFT, 1)) // 3 more fits: a third upgrade
    expect(pointsSpent(levelUp(b, 2, GIFT, 1))).toBe(9)
    const r = fight(b)
    expect(r.outcome).toBe('won')
    expect(r.turns).toBeGreaterThanOrEqual(5)
    expect(r.turns).toBeLessThanOrEqual(10)
    expect(r.b.n).toBe(1)
    expect(r.b.wd).toEqual([DAY])
  })

  it('a hero without new reading loses to a tough creature and rests until tomorrow, losing nothing', () => {
    const b = spend(hero(9), GIFT)
    const r = fight(b)
    expect(r.outcome).toBe('lost')
    expect(r.b.r).toBe(DAY)
    expect(r.b.f).toBeUndefined()
    expect(r.b.n).toBe(9)
    expect(r.b.lv).toEqual(b.lv)
    expect(phaseOf(r.b, DAY)).toBe('resting')
    expect(startFight(r.b, DAY)).toBe(r.b)
    expect(phaseOf(r.b, '2026-12-18')).toBe('ready')
  })

  it('reading about one point a day keeps every creature of the season beatable, in 5 to 12 turns (6-10 for most)', () => {
    for (let i = 0; i < SEASON; i++) {
      const points = GIFT + 9 * i // about 6 reading days and a finished book a week
      const r = fight(spend(hero(i), points))
      expect(r.outcome, `${FOES[i].name} with ${points} points`).toBe('won')
      expect(r.turns).toBeGreaterThanOrEqual(5)
      expect(r.turns).toBeLessThanOrEqual(12)
    }
  })

  it('defending blows a trick away; not defending lets it land', () => {
    let b = startFight(spend(hero(0), GIFT), DAY, 1)
    b = playTurn(b, 'attack', DAY, 2).b
    b = playTurn(b, 'attack', DAY, 3).b
    expect(b.f!.e & FX.warn).toBeTruthy()
    const shielded = playTurn(b, 'defend', DAY, 4)
    expect(shielded.lines.join(' ')).toMatch(/blows it away/)
    expect(shielded.b.f!.e & FX.sneezed).toBe(0)
    const sneezed = playTurn(b, 'attack', DAY, 4).b
    expect(sneezed.f!.e & FX.sneezed).toBeTruthy()
    const next = playTurn(sneezed, 'attack', DAY, 5)
    expect(next.lines[0]).toMatch(/Achoo/)
    expect(next.b.f!.c).toBe(sneezed.f!.c)
  })

  it('a boss changes its trick halfway and leaves an outfit piece', () => {
    let b = startFight(spend(hero(4), GIFT + 9 * 4), DAY, 1)
    const hp = foeAt(4).hp
    let saw = false
    for (let k = 0; k < 40 && b.f; k++) {
      const r = playTurn(b, choose(b), DAY, 2 + k)
      if (r.lines.some((l) => l.includes('Its trick has changed'))) saw = true
      if (r.outcome) {
        expect(r.outcome).toBe('won')
        expect(r.lines.at(-1)).toMatch(/Paper crown/)
        expect(heroOf(r.b).pieces).toBe(1)
      }
      b = r.b
    }
    expect(saw).toBe(true)
    expect(hp).toBeGreaterThan(foeAt(3).hp)
  })

  it('once-per-fight moves and the Plot twist recharge', () => {
    let b = startFight({ ...hero(), lv: [0, 0, 3, 2] }, DAY, 1)
    expect(blocked(b, 'twist')).toBeNull()
    b = playTurn(b, 'twist', DAY, 2).b
    expect(blocked(b, 'twist')).toBe('recharging')
    b = playTurn(b, 'helper', DAY, 3).b
    expect(blocked(b, 'twist')).toBeNull()
    expect(blocked(b, 'helper')).toBe('once per fight')
    expect(blocked({ ...b, lv: [0, 0, 0, 0] }, 'tea')).toBe('Teapot level 1')
    expect(playTurn(b, 'helper', DAY, 4).b).toBe(b)
  })

  it('the next creature comes on Monday, or at once when its own week is over', () => {
    expect(nextArrival('2026-12-14', '2026-12-17')).toBe('2026-12-21')
    expect(nextArrival('2026-12-14', '2026-12-23')).toBe('2026-12-23')
    const won = { ...hero(1), w: '2026-12-21' }
    expect(phaseOf(won, DAY)).toBe('waiting')
    expect(phaseOf(won, '2026-12-21')).toBe('ready')
    expect(phaseOf({ ...hero(), n: SEASON }, DAY)).toBe('season')
  })

  it('points come from reading since the start: day 1, finished book 3, finished series 10', () => {
    const books = [
      { id: 'a', title: 'A', authors: [], readingLog: {}, finished: ['2026-12-01', '2026-12-18'] },
      { id: 'b', title: 'B', authors: [], readingLog: {}, finished: ['2026-12-19'] },
    ] as unknown as Book[]
    expect(pointsEarned(books, ['2026-12-01', DAY, '2026-12-18'], DAY)).toBe(GIFT + 2 + 6)
  })

  it('upgrades cost points, never more than earned, and are frozen during a fight', () => {
    let b = hero()
    for (let k = 0; k < 9; k++) b = levelUp(b, 0, 1000, 1)
    expect(b.lv[0]).toBe(MAX_LEVEL)
    expect(pointsSpent(b)).toBe(45)
    expect(levelUp(hero(), 0, 2, 1).lv[0]).toBe(0)
    const f = startFight(hero(), DAY, 1)
    expect(levelUp(f, 0, 100, 2)).toBe(f)
    expect(heroOf(buyOutfit(hero(), 0, 8, 1)).hp).toBe(36)
  })

  it('a free reset once a week gives every point back', () => {
    const b = levelUp(hero(), 0, GIFT, 1)
    expect(canReset(b, DAY)).toBe(true)
    const r = resetTree(b, DAY, 2)
    expect(pointsSpent(r)).toBe(0)
    expect(canReset(levelUp(r, 0, GIFT, 3), '2026-12-20')).toBe(false)
    expect(canReset(levelUp(r, 0, GIFT, 3), '2026-12-21')).toBe(true)
  })

  it('cleans what it reads, and the newer copy wins', () => {
    expect(cleanBattles(null)).toBeUndefined()
    expect(cleanBattles({ at: 1, st: 'x' })).toBeUndefined()
    const b = startFight(spend(hero(3), 30), DAY, 5)
    expect(cleanBattles(JSON.parse(JSON.stringify(b)))).toEqual(b)
    expect(cleanBattles({ ...b, lv: [9, -1, 2, 'x'], h: [99, 1, 2] })!.lv).toEqual([0, 0, 2, 0])
    const older = { ...b, at: 4, n: 2 }
    expect(mergeBattles(older, b)).toBe(b)
    expect(mergeBattles(b, older)).toBe(b)
    expect(mergeBattles(undefined, b)).toBe(b)
  })

  it('the saved state at its very most stays within its budget (D-0136)', () => {
    const longest = 'x'.repeat(500)
    const worst = {
      at: Number.MAX_SAFE_INTEGER,
      st: DAY,
      h: [4, 5, 7],
      lv: [5, 5, 5, 5],
      o: 7,
      rs: DAY,
      n: SEASON - 1,
      w: DAY,
      r: DAY,
      f: { h: 999, c: 9999, t: 999, e: 255, u: 7, l: [longest, longest, longest, longest] },
      wd: Array.from({ length: 40 }, () => DAY),
      hi: 1,
    }
    const clean = cleanBattles(worst)!
    expect(clean.f!.l).toHaveLength(3)
    expect(battlesBytes(clean)).toBeLessThan(BATTLES_BUDGET)
  })
})
