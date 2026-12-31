import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { aquariumTanks } from '#/lib/aquarium'
import type { Book } from '#/lib/library'
import { BUILDINGS, villagerOf } from '#/lib/surprise'
import type { BuildingKind } from '#/lib/surprise'
import { SHOPS } from '#/lib/shops'
import { SHOP_ANIMALS, fishSrc, toyJobs, toySrc, villagerSrc } from './pictures'
import { TOYS_ART } from './toyArt'

/** The toys' pictures (T-0277): every one the pages can ask for is there, and none is too heavy. */

const DIR = join(process.cwd(), 'public', 'toys')
const fileOf = (src: string) => join(DIR, src.replace(/^\/toys\//, '').replace(/\?.*$/, ''))
const weigh = (srcs: Iterable<string>) => [...new Set(srcs)].reduce((n, s) => n + statSync(fileOf(s)).size, 0)

describe('the pictures of the round toys (T-0277)', () => {
  it('are all there, each of at most 10 kB, and nothing else is in the folder', () => {
    const names = toyJobs().map(([name]) => `${name}.webp`)
    expect(new Set(names).size).toBe(names.length)
    expect(readdirSync(DIR).sort()).toEqual([...names].sort())
    for (const n of names) expect(statSync(join(DIR, n)).size, n).toBeLessThanOrEqual(10_240)
  })

  it('carry their version, and the offline worker keeps their folder', () => {
    expect(toySrc('sand')).toBe(`/toys/sand.webp?v=${TOYS_ART}`)
    expect(readFileSync(join(process.cwd(), 'public', 'sw.js'), 'utf8')).toContain('/toys/')
  })

  it('has one for every villager, first and cousin, standing and waving', () => {
    for (const kind of Object.keys(BUILDINGS) as BuildingKind[])
      for (const round of [0, 1, 2, 3]) {
        const { animal } = villagerOf(kind, round)
        // its own picture, not the mouse that stands in for an unknown one
        expect(villagerSrc(animal, round)).toContain(`/${animal}-`)
        for (const wave of [false, true]) expect(existsSync(fileOf(villagerSrc(animal, round, wave))), `${animal} ${round}`).toBe(true)
      }
    for (const { keeper } of SHOPS) expect(villagerSrc(keeper.animal, 0), keeper.animal).toContain(`/${keeper.animal}-`)
    SHOP_ANIMALS.forEach((_, i) => expect(existsSync(fileOf(toySrc(`customer-${i}`)))).toBe(true))
  })

  it('has one for every fish a year of reading can bring, and a full tank stays under 300 kB', () => {
    const books = Array.from({ length: 120 }, (_, i): Book => ({
      id: `b${i}`, title: `Book ${i}`, authors: [], color: `#${((i * 7919) % 0xffffff).toString(16).padStart(6, '0')}`, status: 'read', addedAt: 0, pages: 100 + i * 7, rating: i % 6,
      finished: [`2026-${String((i % 12) + 1).padStart(2, '0')}-10`], ...(i % 5 === 0 && { sleepRead: true }),
    }))
    const [tank] = aquariumTanks(books, { 2026: 50 })
    expect(tank.fish).toHaveLength(120)
    const srcs = tank.fish.flatMap((f) => (f.sleepy ? [fishSrc(f.kind, f)] : [fishSrc(f.kind, f), fishSrc(f.kind, f, true)]))
    for (const s of srcs) expect(s && existsSync(fileOf(s)), s).toBe(true)
    // by day nobody sleeps: those pictures are not asked for
    const day = tank.fish.map((f) => fishSrc(f.kind, f)!)
    const decor = ['plant', 'shell', 'star', 'night'].flatMap((w) => [0, 1, 2, 3].map((n) => toySrc(`${w}-${n}`)))
    expect(weigh([...day, ...decor, ...['chest', 'castle', 'diver', 'sand'].map(toySrc)])).toBeLessThan(300_000)
  })
})
