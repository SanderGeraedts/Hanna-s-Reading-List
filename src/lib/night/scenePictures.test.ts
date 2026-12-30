import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SEASONS } from '../garden/seasons'
import { BLANKETS } from './blankets'
import { nightHill } from './flockSpots'
import { moonPhase } from './moon'
import { SCENE_ART } from './sceneArt'
import { DOG_SIZE, MOONS, blanketSrc, cloudSrc, dogSrc, hillFrom, hillSrc, layoutOf, moonSrc, plankSrc, signSrc, sleepMoonSrc, starSrc, tuftSrc } from './scenePictures'
import type { HillLayout } from './scenePictures'
import { PHONE_SCENE, SHARE_HILL, WIDE_SCENE } from './sceneSizes'

/** The Night scene's pictures (T-0304, D-0167): made for the places the page uses, all there, light enough and readable. */

const root = join(__dirname, '..', '..', '..')
const folder = join(root, 'public', 'night')
const fileOf = (src: string) => src.replace(/^\/night\/|\?.*$/g, '')
const kB = (src: string) => statSync(join(folder, fileOf(src))).size / 1000
const LAYOUTS = { wide: WIDE_SCENE, phone: PHONE_SCENE, ...SHARE_HILL } as const
const layouts = Object.keys(LAYOUTS) as HillLayout[]
const moons = Array.from({ length: MOONS }, (_, i) => moonSrc({ age: (i / MOONS) * 29.530588853 }))
const clouds = [0, 1, 2].map(cloudSrc)
const blankets = BLANKETS.map((_, i) => blanketSrc(i + 1))
const sum = (srcs: readonly string[]) => srcs.reduce((n, s) => n + kB(s), 0)

const luminance = (hex: string) =>
  [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe('the pictures of the Night scene', () => {
  it.each(layouts)('the %s hill was rendered for the places the page uses: after a change in flockSpots.ts, `pnpm run render:night`', (layout) => {
    const { at } = SCENE_ART.hills[layout]
    // the quilt isn't in the picture, so its size makes no difference
    for (const squares of [null, 0, 11]) {
      const hill = nightHill({ ...LAYOUTS[layout], squares })
      const { fence, stage, ground, W, H, top } = hill
      const near = (got: number[], want: number[]) => got.forEach((v, i) => expect(v).toBeCloseTo(want[i], 6))
      near(at.size, [W, H])
      near([at.top], [top])
      near(at.edge, [0, W / 2, W].map(ground))
      near(at.fence, [fence.x, fence.y, fence.scale])
      near(at.stage, [stage.x, stage.y, stage.w])
      expect(layoutOf(hill)).toBe(layout)
      // the fence itself is where the sheep jumps and the button lies, and the shell where the instruments stand
      const [fx, fy, fw, fh] = at.fenceBox
      expect(Math.abs(fx + fw / 2 - fence.x)).toBeLessThan(2)
      expect(Math.abs(fy + fh - fence.y)).toBeLessThan(8)
      expect(fx).toBeGreaterThan(fence.x - 22 * fence.scale)
      expect(fx + fw).toBeLessThan(fence.x + 22 * fence.scale)
      expect(fy).toBeGreaterThan(fence.y - 30 * fence.scale)
      const [sx, sy, sw, sh] = at.shellBox
      expect(Math.abs(sx + sw / 2 - stage.x)).toBeLessThan(2)
      expect(sw).toBeLessThan(stage.w * 1.1)
      expect(sy + sh).toBeGreaterThan(stage.y + 6)
      // and whole: the picture begins above it
      expect(sy).toBeGreaterThan(hillFrom(layout))
    }
  })

  it('has no picture for another size: then the plain hill stays', () => {
    expect(layoutOf(nightHill({ w: 800, h: 1150, squares: 0 }))).toBeNull()
  })

  it('every picture has its file, and no file is left over', () => {
    const wanted = [...layouts.flatMap((l) => SEASONS.map((s) => hillSrc(l, s))), ...moons, ...clouds, ...SEASONS.map(tuftSrc), ...blankets, starSrc, dogSrc, signSrc, sleepMoonSrc, plankSrc].map(fileOf)
    expect(new Set(wanted).size).toBe(wanted.length)
    expect(readdirSync(folder).sort()).toEqual(wanted.sort())
    // the dog has the map of her coat beside her
    expect(SCENE_ART.sizes.dog).toEqual([DOG_SIZE * 2, DOG_SIZE])
  })

  // the scene's own 150 kB is counted on what a visit asks for: src/components/night/nightVisit.test.tsx
  it('is within the budgets: 120 kB for the shelf, 2 MB for everything', () => {
    // a whole year on the shelf
    expect(sum([...blankets, sleepMoonSrc, plankSrc])).toBeLessThanOrEqual(120)
    for (const layout of ['square', 'tall'] as const) for (const s of SEASONS) expect(kB(hillSrc(layout, s)), `${layout} ${s}`).toBeLessThanOrEqual(80)
    expect(readdirSync(folder).reduce((n, f) => n + statSync(join(folder, f)).size, 0) / 1000).toBeLessThanOrEqual(2000)
  })

  it('works without a signal: the offline worker keeps the folder', () => {
    expect(readFileSync(join(root, 'public', 'sw.js'), 'utf8')).toContain("url.pathname.startsWith('/night/')")
  })

  it('shows tonight’s real moon: the picture nearest to its age', () => {
    expect(fileOf(moonSrc({ age: 0 }))).toBe('moon-0.webp')
    expect(fileOf(moonSrc({ age: 14.77 }))).toBe('moon-15.webp')
    // the last half day of the round is a new moon again
    expect(fileOf(moonSrc({ age: 29.4 }))).toBe('moon-0.webp')
    // 30 December 2026: last quarter
    expect(fileOf(moonSrc(moonPhase('2026-12-30')))).toBe('moon-22.webp')
  })

  it('keeps the month readable on every blanket, knitted or plain', () => {
    const css = readFileSync(join(root, 'src', 'styles.css'), 'utf8')
    const ink = /\.sleep-month-stitch \{[^}]*?fill: (#[0-9a-f]{6})/.exec(css)![1]
    expect(SCENE_ART.blankets).toHaveLength(12)
    SCENE_ART.blankets.forEach(([middle, darkest], i) => {
      expect(contrast(ink, middle), `month ${i + 1}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(ink, darkest), `month ${i + 1}, between the stitches`).toBeGreaterThanOrEqual(3)
      expect(contrast(ink, BLANKETS[i]), `month ${i + 1}, plain`).toBeGreaterThanOrEqual(4.5)
    })
  })

  it('keeps the ring round a sheep visible on every ground: the light one or its dark edge', () => {
    const css = readFileSync(join(root, 'src', 'styles.css'), 'utf8')
    const night = (name: string) => new RegExp('\\n\\.night-page \\{[^}]*?--' + name + ': (#[0-9a-f]{6})').exec(css)![1]
    const [light, edge] = [night('accent'), night('page')]
    expect(css).toMatch(/\.night-sheep-ring\.edge \{\s*stroke: var\(--page\)/)
    expect(contrast(light, edge)).toBeGreaterThanOrEqual(3)
    for (const s of SEASONS) {
      const ground = SCENE_ART.hills.wide.tones[s][0]
      expect(Math.max(contrast(light, ground), contrast(edge, ground)), s).toBeGreaterThanOrEqual(3)
    }
  })

  it('keeps the snow blue and darker than the wool, so a white sheep stands out on it', () => {
    for (const layout of layouts) {
      const [snow, , lightest] = SCENE_ART.hills[layout].tones.winter
      // the middle colour along the outline of the white sheep's night picture (measured from the file)
      expect(contrast(snow, '#d6c9b4')).toBeGreaterThanOrEqual(2)
      expect(luminance(lightest)).toBeLessThan(0.3)
      const [r, , b] = [1, 3, 5].map((i) => parseInt(snow.slice(i, i + 2), 16))
      expect(b - r).toBeGreaterThan(50)
    }
  })
})
