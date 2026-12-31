import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { JAR_SIZES, SLEEP_LID } from '../sweetShop'
import { SHOP_PIECES, dotsOf, frameOf, jarFiles, jarSrc, shadowSrc, twinklesOf } from './pictures'
import { SWEET_ART } from './sweetArt'

/** The Sweet shop's pictures (T-0279, D-0169): all there, light enough, and one for every jar. */

const root = join(__dirname, '..', '..', '..')
const folder = join(root, 'public', 'sweets')
const fileOf = (src: string) => src.replace(/^\/sweets\/|\?.*$/g, '')
const kB = (f: string) => statSync(join(folder, f)).size / 1000
const jar = (id: string, size = 'M' as (typeof JAR_SIZES)[number], sleep = false) => ({ book: { id } as Book, size, sleep })

describe('the pictures of the Sweet shop', () => {
  it('every picture has its file, and no file is left over', () => {
    const heaps = (['day', 'sleep'] as const).flatMap((kind) => JAR_SIZES.flatMap((s) => Array.from({ length: SWEET_ART.HEAPS[kind] }, (_, i) => jarSrc(`${kind}-${s}-${i}`))))
    const wanted = [...Object.values(SHOP_PIECES), ...JAR_SIZES.map(shadowSrc), ...heaps].map(fileOf)
    expect(readdirSync(folder).sort()).toEqual(wanted.sort())
  })

  it('is within the budgets: 35 kB for the shop, 36 kB a jar, 520 kB for every picture there is', () => {
    expect(Object.values(SHOP_PIECES).reduce((n, s) => n + kB(fileOf(s)), 0)).toBeLessThanOrEqual(35)
    const all = readdirSync(folder)
    for (const f of all) expect(kB(f), f).toBeLessThanOrEqual(36)
    expect(all.reduce((n, f) => n + kB(f), 0)).toBeLessThanOrEqual(520)
  })

  it('works without a signal: the offline worker keeps the folder', () => {
    expect(readFileSync(join(root, 'public', 'sw.js'), 'utf8')).toContain("url.pathname.startsWith('/sweets/')")
  })

  it('a sleep read’s lid is rendered in the shop’s own dark blue', () => {
    expect(readFileSync(join(root, 'scripts', 'render-sweets.mjs'), 'utf8')).toContain(`const LID = '${SLEEP_LID}'`)
  })

  it('a book keeps its heap of sweets, a jar beside one of its own size has another, and later books change nothing', () => {
    const jars = Array.from({ length: 100 }, (_, i) => jar(`book ${i}`, JAR_SIZES[(i * 7) % 4], i % 9 === 4))
    const files = jarFiles(jars)
    expect(jarFiles(jars)).toEqual(files)
    for (const [id, file] of jarFiles(jars.slice(0, 60))) expect(files.get(id)).toBe(file)
    const last = new Map<string, string>()
    for (const j of jars) {
      const kind = `${j.sleep ? 'sleep' : 'day'}-${j.size}`
      expect(files.get(j.book.id)).toMatch(new RegExp(`^${kind}-\\d$`))
      expect(files.get(j.book.id)).not.toBe(last.get(kind))
      last.set(kind, files.get(j.book.id)!)
    }
    expect(new Set(files.values()).size).toBe(4 * 5)
  })

  it('is painted as large as it is shown, never larger than its picture', () => {
    for (const s of JAR_SIZES) {
      expect(dotsOf(s, 2)).toBe(Math.round(frameOf(s, false).w * 2))
      expect(dotsOf(s, 9)).toBe(frameOf(s, false).w * SWEET_ART.PX)
    }
  })

  it('a few stars twinkle in every sleep read’s jar, inside its picture; none in a day read’s', () => {
    for (const s of JAR_SIZES) {
      for (let i = 0; i < SWEET_ART.HEAPS.sleep; i++) {
        const spots = twinklesOf(`sleep-${s}-${i}`)
        expect(spots.length).toBeGreaterThan(0)
        expect(spots.length).toBeLessThanOrEqual(4)
        for (const v of spots.flat()) expect(v > 0.05 && v < 0.97).toBe(true)
      }
      expect(twinklesOf(`day-${s}-0`)).toEqual([])
    }
  })
})
