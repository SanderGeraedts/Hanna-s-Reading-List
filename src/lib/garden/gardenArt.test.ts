import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { GARDEN_ART, GARDEN_PICTURES } from './gardenArt'
import { gardenPicture } from './gardenPictures'
import { PLANT_KIND_IDS } from './plants'
import { MAP, OWN_SEASONS, groundName } from './mapShape'
import { SEASONS } from './seasons'

/** The garden's pictures (T-0288, D-0154 §5): all there, measured, and within what a phone may fetch. */

const root = join(__dirname, '..', '..', '..')
const folder = join(root, 'public', 'garden')
const kB = (file: string) => statSync(join(folder, file)).size / 1024
const fileOf = (name: string, season: (typeof SEASONS)[number]) => gardenPicture(name, season)?.src.replace(/^\/garden\/|\?.*$/g, '') ?? ''

const KINDS = [...PLANT_KIND_IDS]
const SHARED = ['sprout', 'moonflower', 'tuft']
/** what stands in the garden, and the seasons it is there in (all four when nothing is said) */
const THINGS: Record<string, string[]> = Object.fromEntries(
  ['readingtree', 'treebook', 'pond', 'fountain', 'bench', 'lantern', 'paperlantern', 'greenhouse', 'vane', 'shed', 'posts', 'gate', 'arch', 'gatelanterns', 'birdhouse', 'dovecote', 'beehive', 'birdbath', 'swing', 'stones', 'fence', 'seedflower', 'seedbud', 'mound', 'brook-tall', 'brook-wide'].map((n) => [n, [...SEASONS]]),
)
Object.assign(THINGS, { snowman: ['winter'], wreath: ['winter'], leafheap: ['autumn'], acornlantern: ['autumn'], parasol: ['summer'], garland: ['summer'], seedtray: ['spring'], chime: ['spring'] })
/** what a day may bring (T-0289): the jobs, the visitors, her dog */
const LIFE: Record<string, string[]> = Object.fromEntries(['robin', 'deer', 'frost', 'dug-bone', 'dug-ball', 'dug-key', 'openbook', 'feeder', 'feederfull', 'sweepings', 'drop', 'posy', 'tussock', 'dog-sit', 'dog-lie', 'dog-nap', 'dog-roll'].map((n) => [n, [...SEASONS]]))
Object.assign(LIFE, { butterfly: ['spring', 'summer', 'autumn'], bee: ['summer'], puddle: ['spring', 'summer', 'autumn'], can: ['spring', 'summer', 'autumn'], crust: ['spring', 'summer', 'autumn'], litter: ['autumn'], drift: ['winter'] })
const DOGS = ['dog-sit', 'dog-lie', 'dog-nap', 'dog-roll']
/** the most one day brings of them: every job, the visitors, a surprise, a find or a deer, one dog, the book on the bench */
const dayOf = (s: (typeof SEASONS)[number]) => {
  const one = (n: string) => (LIFE[n].includes(s) ? kB(fileOf(n, s)) : 0)
  const most = (names: string[]) => Math.max(...names.map(one))
  return ['openbook', 'feeder', 'feederfull', 'sweepings', 'drop', 'tussock', 'robin', 'butterfly', 'bee'].reduce((n, k) => n + one(k), 0) + most(['can', 'crust', 'posy', 'litter', 'drift']) + most(['puddle', 'frost']) + most(['deer', 'dug-bone', 'dug-ball', 'dug-key']) + most(DOGS)
}
const GROUNDS = ['ground-block', ...Object.values(MAP).flatMap((m) => [groundName(m.id, false), ...(OWN_SEASONS ? [groundName(m.id, true)] : [])])]
/** these hang on another thing and share its foot */
const HANGING = ['vane', 'gatelanterns', 'chime', 'garland', 'acornlantern', 'wreath', 'swing', 'brook-tall', 'brook-wide', ...GROUNDS]

/** width and height of a WebP file, from its header */
function size(file: string): [number, number] {
  const b = readFileSync(join(folder, file))
  const kind = b.toString('latin1', 12, 16)
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
  if (kind === 'VP8L') return [1 + (b.readUInt32LE(21) & 0x3fff), 1 + ((b.readUInt32LE(21) >> 14) & 0x3fff)]
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
}

describe('the plants’ pictures', () => {
  it('has all 45 kinds and the three shared ones in every season', () => {
    expect(KINDS).toHaveLength(45)
    for (const name of [...KINDS, ...SHARED]) for (const s of SEASONS) expect(gardenPicture(name, s), `${name} in ${s}`).toBeDefined()
  })

  it('measures each picture right, with its foot inside it', () => {
    for (const name of Object.keys(GARDEN_PICTURES))
      for (const s of SEASONS) {
        const p = gardenPicture(name, s)
        if (!p) continue
        // her dog's file has its colour map beside it
        expect(size(fileOf(name, s)), `${name} ${s}`).toEqual([DOGS.includes(name) ? p.w * 2 : p.w, p.h])
        if (HANGING.includes(name)) continue
        expect(p.ax, name).toBeGreaterThan(0)
        expect(p.ax, name).toBeLessThan(p.w)
        expect(p.ay, name).toBeGreaterThan(0)
        expect(p.ay, name).toBeLessThanOrEqual(p.h)
      }
  })

  it('keeps a plant under 25 kB, and under 9 on average', () => {
    const files = [...new Set([...KINDS, ...SHARED].flatMap((k) => SEASONS.map((s) => fileOf(k, s))))]
    for (const f of files) expect(kB(f), f).toBeLessThan(25)
    expect(files.reduce((n, f) => n + kB(f), 0) / files.length).toBeLessThan(9)
  })

  it('shares one file between seasons that look the same', () => {
    expect(fileOf('pine', 'summer')).toBe('pine-spring.webp')
    expect(fileOf('pine', 'winter')).toBe('pine-winter.webp')
  })

  it('has no other name: a kind that doesn’t exist has no picture', () => {
    expect(gardenPicture('toString', 'spring')).toBeUndefined()
  })
})

describe('the ground and the things', () => {
  it('has each thing in the seasons it stands there, and no name nobody knows', () => {
    for (const [name, seasons] of Object.entries({ ...THINGS, ...LIFE })) expect(SEASONS.filter((s) => gardenPicture(name, s)), name).toEqual(seasons)
    expect(Object.keys(GARDEN_PICTURES).sort()).toEqual([...KINDS, ...SHARED, ...Object.keys(THINGS), ...Object.keys(LIFE), ...GROUNDS].sort())
  })

  it('keeps a thing under 25 kB, a tall ground under 240 and a wide one under 330', () => {
    for (const [name, seasons] of Object.entries({ ...THINGS, ...LIFE })) for (const s of seasons) expect(kB(fileOf(name, s as (typeof SEASONS)[number])), `${name} ${s}`).toBeLessThan(25)
    for (const s of SEASONS) {
      expect(kB(fileOf('ground-tall', s))).toBeLessThan(240)
      expect(kB(fileOf('ground-wide', s))).toBeLessThan(330)
      expect(kB(fileOf('ground-block', s)), `the dashboard's ground in ${s}`).toBeLessThan(30)
    }
  })

  it('lets a phone with 130 plants fetch at most 550 kB, with every item there, a full day and five sheep on the hill', () => {
    const sheep = ['white-awake', 'lilac-awake', 'black-graze', 'pyjamas-awake', 'starry-graze'].reduce((n, f) => n + statSync(join(root, 'public', 'creatures', 'sheep', `day-${f}.webp`)).size / 1024, 0)
    for (const s of SEASONS) {
      // 130 books are about 28 kinds (Design §11); every kind weighs the average here
      const plants = (KINDS.reduce((n, k) => n + kB(fileOf(k, s)), 0) / KINDS.length) * 28 + SHARED.reduce((n, k) => n + kB(fileOf(k, s)), 0)
      const things = Object.entries(THINGS).reduce((n, [name, seasons]) => n + (seasons.includes(s) && name !== 'brook-wide' ? kB(fileOf(name, s)) : 0), 0)
      expect(plants + things + dayOf(s) + kB(fileOf('ground-tall', s)) + sheep, s).toBeLessThan(550)
    }
  })
})

describe('the garden’s files', () => {
  it('holds exactly what the table names, under 4 MB together', () => {
    const named = new Set(Object.keys(GARDEN_PICTURES).flatMap((n) => SEASONS.map((s) => fileOf(n, s))))
    named.delete('')
    const files = readdirSync(folder)
    expect(files.sort()).toEqual([...named].sort())
    expect(files.reduce((n, f) => n + kB(f), 0)).toBeLessThan(4096)
    expect(GARDEN_ART).toMatch(/^[0-9a-f]{10}$/)
  })

  it('never brings the models or three.js into the app', () => {
    const src = join(root, 'src')
    const files = (readdirSync(src, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f))
    for (const f of files) expect(readFileSync(join(src, f), 'utf8').includes('garden-art/'), f).toBe(false)
    for (const f of ['gardenPictures.ts', 'gardenArt.ts', 'mapShape.ts', 'mapLayout.ts']) expect(readFileSync(join(__dirname, f), 'utf8')).not.toMatch(/from ['"](three|.*\.js)/)
  })
})
