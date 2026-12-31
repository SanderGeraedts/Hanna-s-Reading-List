import { seedOf } from '../sweetShop'
import type { Jar, JarSize } from '../sweetShop'
import { SWEETS_ART, SWEET_ART } from './sweetArt'
import type { Sheet } from './paintJar'

/**
 * The pictures of the 🍭 Sweet shop (T-0279, D-0169): round 3D toys rendered beforehand by
 * `scripts/render-sweets.mjs`. The offline worker (public/sw.js) keeps the folder for good, so the
 * address carries the version. Only in the browser.
 */

const at = (file: string) => `/sweets/${file}.webp?v=${SWEETS_ART}`

/** The shop round the jars. */
export const SHOP_PIECES = { wall: at('wall'), awning: at('awning'), sign: at('sign'), plank: at('plank-middle'), ends: at('plank-ends'), bracket: at('bracket') }

/**
 * Which picture each jar of a year has, by book. The book's id picks the heap of sweets, so it is the same
 * every time; a jar with the same heap as the last one of its size takes the next, so they don't look copied.
 * A day read's picture is still without its colour; a sleep read's is ready.
 */
export function jarFiles(jars: readonly Pick<Jar, 'book' | 'size' | 'sleep'>[]): Map<string, string> {
  const last = new Map<string, number>()
  return new Map(
    jars.map(({ book, size, sleep }) => {
      const kind = sleep ? 'sleep' : 'day'
      const heaps = SWEET_ART.HEAPS[kind]
      let heap = (seedOf(book.id) >>> 8) % heaps
      if (last.get(kind + size) === heap) heap = (heap + 1) % heaps
      last.set(kind + size, heap)
      return [book.id, `${kind}-${size}-${heap}`]
    }),
  )
}
export const jarSrc = at
export const shadowSrc = (size: JarSize) => at(`shadow-${size}`)
export const twinklesOf = (file: string) => SWEET_ART.twinkles[file] ?? []

/** A jar's picture round the middle of its foot, in units. */
export function frameOf(size: JarSize, sleep: boolean) {
  const [left, right, bottom, top] = SWEET_ART.frames[`${sleep ? 'sleep' : 'day'}-${size}`]
  return { left, right, bottom, top, w: right - left, h: top - bottom }
}
/** Where its shadow's picture lies, in units from the left and the bottom of the jar's own picture. */
export function shadowSpot(size: JarSize, sleep: boolean) {
  const [w, h] = SWEET_ART.JAR[size]
  const { left, right, under, over } = SWEET_ART.SHADOW
  const f = frameOf(size, sleep)
  return { left: -w / 2 - left - f.left, bottom: -under - f.bottom, w: w + left + right, h: h + under + over }
}

const loading = new Map<string, Promise<HTMLImageElement>>()
const there = new Set<string>()
export const isThere = (src: string) => there.has(src)
/** One download per picture, unpacked before it is given; one that fails is asked for again the next time. */
export function loadPicture(src: string): Promise<HTMLImageElement> {
  let p = loading.get(src)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      const done = () => {
        there.add(src)
        resolve(img)
      }
      img.onload = () => {
        if (img.decode) img.decode().then(done, done)
        else done()
      }
      img.onerror = () => reject(new Error(`no picture ${src}`))
      img.src = src
    })
    loading.set(src, p)
    p.catch(() => loading.delete(src))
  }
  return p
}

const sheets = new Map<string, Sheet>()
/** How wide a day jar is painted, in dots: as wide as it is shown, but never wider than its picture. */
export const dotsOf = (size: JarSize, perUnit: number) => Math.max(1, Math.round(frameOf(size, false).w * Math.min(SWEET_ART.PX, perUnit)))
const sheetKey = (file: string, dots: number) => `${file} ${dots}`
export const readySheet = (file: string, dots: number) => sheets.get(sheetKey(file, dots))

/** The two pictures of a day jar as numbers, at the size it is shown in. */
export async function loadSheet(file: string, size: JarSize, dots: number): Promise<Sheet> {
  const key = sheetKey(file, dots)
  const had = sheets.get(key)
  if (had) return had
  const img = await loadPicture(at(file))
  const f = frameOf(size, false)
  const h = Math.round((dots * f.h) / f.w)
  const c = document.createElement('canvas')
  c.width = dots
  c.height = h * 2
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) throw new Error('no painting here')
  g.imageSmoothingQuality = 'high'
  // each half by itself: fitted as one, the foot of the first would run into the lid of the second
  for (const i of [0, 1]) g.drawImage(img, 0, (i * img.naturalHeight) / 2, img.naturalWidth, img.naturalHeight / 2, 0, i * h, dots, h)
  const sheet = { data: g.getImageData(0, 0, dots, h * 2).data, w: dots, h }
  c.width = c.height = 0
  sheets.set(key, sheet)
  return sheet
}
/** When the shop closes: the numbers go, the browser still has the files. */
export const forgetSheets = () => sheets.clear()
