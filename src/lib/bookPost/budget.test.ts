import { describe, expect, it } from 'vitest'
import { EXTRAS_BUDGET, byteSize, cleanExtras, extrasEntry } from '../extras'
import type { Extras } from '../extras'
import { FRIENDS, MAX_ARG, MAX_NAME, MAX_POSTCARDS, cleanPost, complete, packPostcard } from './store'
import type { Post } from './store'

/**
 * Book post rides in the extras entry (D-0107), which stays under EXTRAS_BUDGET (5 kB) as a whole
 * and where only the treats are trimmed. This fills Book post to its very most and puts it next to
 * Bookbinding (T-0167, built at the same time: about 250 bytes at its most) and her other keys as
 * estimated for a year ahead (about 4.2 kB, Hanna and the coordinator, 5 December 2026), so the two
 * new games are known to fit before they ship (T-0168 Done when).
 */

const pad = (s: string, n: number) => s.padEnd(n, 'x').slice(0, n)

/** Book post at its most: 12 postcards, 16 named friends with the longest names, everything unlocked, 3 of the longest wishes, every Got it. */
export const FULLEST_POST: Post = {
  n: 9999,
  k: 99999,
  f: Array.from({ length: FRIENDS }, (_, i) => pad(`Name${i}`, MAX_NAME)),
  w: ['ag' + pad('Fantasy', MAX_ARG), 'Bt' + pad('Enemies to lovers', MAX_ARG), 'fm' + pad('winter', MAX_ARG)],
  s: '2026-12-05',
  c: Array.from({ length: MAX_POSTCARDS }, (_, i) => packPostcard({ who: 'abcdefghijklmnop'[i % 16], paper: i % 16, ribbon: i % 6, stamp: i % 24, seal: i % 6, day: '2026-12-05', book: `b${String(i).padStart(7, '0')}` })),
  g: 15,
}

/** Bookbinding (T-0167) at its most: about 250 bytes, its key and a comma included. */
const BIND_AT_MOST = 250 + ',"bind":'.length

/** Her other keys a year ahead: about 4.2 kB for the whole entry without the two new games. */
const OTHERS_TARGET = 4200

/**
 * Her other keys at realistic sizes (what a year of daily use gives): the walled garden board,
 * a year of packed months, villagers' suggestions, kept and repaired days, darts, the dog,
 * practice ticks, Sinterklaas, goals, podcast listening and the treehouse, topped up with a few
 * concerts to the estimated 4.2 kB. Shapes are only size stand-ins: extrasEntry passes the keys
 * through as they are.
 */
const BASE = {
  treatEvery: 5,
  treatsFrom: Date.UTC(2026, 10, 1),
  garden: { s: 1764950400000, o: 42, g: 'f2s1t0e1b0'.repeat(6), p: Array.from({ length: 14 }, (_, i) => `f5@${10 + i},${20 + i}`) },
  pack: Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`),
  village: Array.from({ length: 12 }, (_, i) => `2612${String(i + 1).padStart(2, '0')}|${i % 5}|abcd${String(i).padStart(4, '0')}`),
  keptDays: { '2026': 'A'.repeat(62) },
  repaired: { '2026': 'A'.repeat(62) },
  darts: { n: 'Hanna', o: 'Bookworm', b: { '2026': '0123456789abcdefghijk' }, t: { '2026': 'a0a3'.repeat(16) }, w: { '2026': 'x'.repeat(36) } },
  dog: { n: 'Biscuit', b: 'golden', m: 1, w: { d: 120, t: 'x'.repeat(40), p: Array.from({ length: 8 }, (_, i) => `town${i}`) } },
  practice: { '2026': 'A'.repeat(62) },
  sint: { y: 2026, e: 1023, p: '3333333', b: 1 },
  goals: { m: 4, p: 12000, h: 10 },
  listen: { '2026': 'x'.repeat(240) },
  treehouse: { b: 12, l: 'x'.repeat(40), d: ['2026-11-01', '2026-11-20'] },
}
const topUp = OTHERS_TARGET - byteSize(extrasEntry({ ...BASE, concerts: [{ x: '' }] } as unknown as Extras, 2026))
const OTHERS = { ...BASE, concerts: [{ x: 'c'.repeat(Math.max(0, topUp)) }] } as unknown as Extras

describe('Book post fits in her saved extras (T-0168)', () => {
  it('Book post at its most is cleaned unchanged and stays small', () => {
    expect(cleanPost(FULLEST_POST)).toEqual(FULLEST_POST)
    expect(complete(FULLEST_POST)).toEqual({ friends: true, stamps: true, papers: true, ribbons: true })
    const post = byteSize(FULLEST_POST)
    console.info(`Book post at its most: ${post} bytes`)
    expect(post).toBeLessThanOrEqual(700)
  })

  it('with Bookbinding at its most (about 250 B) and her other keys a year ahead (about 4.2 kB), the entry stays under the budget', () => {
    const without = byteSize(extrasEntry(OTHERS, 2026))
    expect(without).toBe(OTHERS_TARGET)
    const withPost = byteSize(extrasEntry({ ...OTHERS, post: FULLEST_POST }, 2026))
    const total = withPost + BIND_AT_MOST
    console.info(`extras: others ${without} B + Book post ${withPost - without} B + Bookbinding ${BIND_AT_MOST} B = ${total} B of ${EXTRAS_BUDGET} B (${EXTRAS_BUDGET - total} B to spare)`)
    expect(total).toBeLessThan(EXTRAS_BUDGET)
  })

  it('cleaning the full entry keeps Book post whole (only treats are trimmed)', () => {
    const back = cleanExtras(extrasEntry({ ...OTHERS, post: FULLEST_POST }, 2026) as unknown as Record<string, unknown>, 2026)
    expect(back.post).toEqual(FULLEST_POST)
  })
})
