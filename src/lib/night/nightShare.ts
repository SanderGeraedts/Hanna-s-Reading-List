import type { Book } from '../library'
import { SEASON_LABEL } from '../garden/seasons'
import { yearFlock } from '../garden/sheep'
import { skyNow, starSky } from '../stars/starSky'
import { shareBlob } from '../shareImage'
import { SHARE_HILL } from './sceneSizes'
import type { SeasonStep } from './night'
import { viewDay } from './night'

/**
 * 📤 Share sky (Night page, Hanna, 4 December 2026): a picture of the night scene for friends,
 * square (1080×1080) or tall (1080×1920), with ONE line under it: "Winter sky 2026 · 4
 * constellations · 42 sheep". Drawn on her phone from the scene itself and shared with the
 * phone's own share menu (or downloaded): nothing goes through a server, and only on her tap.
 *
 * No names in it at all: not hers, not her dog's, no nickname and no book titles. The line is
 * built from numbers only, and the scene is drawn in its share mode (no names, nothing to tap).
 */

export type ShareShape = 'square' | 'tall'

/** The picture's size. */
export const SHARE_SIZE: Record<ShareShape, { w: number; h: number }> = {
  square: { w: 1080, h: 1080 },
  tall: { w: 1080, h: 1920 },
}

/** The night scene's own size for each shape (drawn at twice this). */
export const SHARE_SCENE: Record<ShareShape, { w: number; h: number }> = SHARE_HILL

export interface NightShareSpec {
  /** "Winter sky 2026" */
  title: string
  /** "Winter sky 2026 · 4 constellations · 42 sheep" */
  line: string
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** The picture's words for a season, from numbers only. */
export function nightShareSpec(books: readonly Book[], step: SeasonStep, today: string): NightShareSpec {
  const day = viewDay(step, today)
  const now = skyNow(starSky(books, day), day)
  const finished = now.sky.constellations.filter((l) => l.doneOn).length
  const sheep = yearFlock(books, step.year, day).sheep.length
  const title = `${SEASON_LABEL[step.season]} sky ${step.year}`
  return { title, line: `${title} · ${count(finished, 'constellation', 'constellations')} · ${count(sheep, 'sheep', 'sheep')}` }
}

/** A picture the drawing can't hold (T-0276): a drawing inside a picture loads no other pictures. In the scene's own units. */
export interface SharePicture {
  src: string
  /** its top left corner, and how wide and tall it is */
  x: number
  y: number
  size: number
  /** mirrored */
  flip: boolean
}

/** Her quilt, painted for this picture: it goes in between the hill and her dog (T-0302). */
export interface ShareQuilt {
  image: CanvasImageSource
  /** its place in squares, from the first one's top left */
  at: number
  w: number
  h: number
  /** from squares to the scene's own units */
  matrix: readonly [number, number, number, number, number, number]
}

const SERIF = "'Iowan Old Style', Georgia, serif"

const load = (src: string, trouble: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(trouble))
    img.src = src
  })

/** How long a tap on Share waits for the toys' pictures. */
const PIECES_WAIT = 3000

const asData = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(new Error('Could not read a picture'))
    r.readAsDataURL(blob)
  })

/**
 * The toys' pictures of the hidden scene (T-0304), each file once, as data: a drawing inside a picture can't
 * fetch files. One that doesn't come in time is left out.
 */
export async function sharePieces(svg: SVGSVGElement): Promise<Map<string, string>> {
  const files = new Set([...svg.querySelectorAll('image[data-src]')].map((i) => i.getAttribute('data-src')!))
  const got = new Map<string, string>()
  await Promise.all(
    [...files].map(async (src) => {
      try {
        const res = await fetch(src, { signal: AbortSignal.timeout(PIECES_WAIT) })
        const blob = res.ok ? await res.blob() : null
        // a web page instead of the picture (a sign-in page on a hotel's network) is no picture
        if (blob?.type.startsWith('image/')) got.set(src, await asData(blob))
      } catch {
        // offline: the plain thing under it does
      }
    }),
  )
  return got
}

/** The scene with those pictures in it. Without its picture the hill keeps the plain fence and stage, and a star its round one, an instrument its plain shape. */
export function withPieces(svg: SVGSVGElement, pieces: ReadonlyMap<string, string>): SVGSVGElement {
  const copy = svg.cloneNode(true) as SVGSVGElement
  for (const image of copy.querySelectorAll('image[data-src]')) {
    const data = pieces.get(image.getAttribute('data-src')!)
    if (!data) {
      image.remove()
      continue
    }
    image.removeAttribute('data-src')
    image.setAttribute('href', data)
    if (image.matches('.night-hill-picture')) copy.querySelector('.night-plain-places')?.remove()
    const round = image.previousElementSibling
    if (round?.matches('.night-star-plain, .instrument-plain')) round.remove()
  }
  return copy
}

/**
 * The scene without what lies on the quilt (`under`), or only that (`over`), so a painted quilt can come
 * between: a drawing inside a picture can't hold it (T-0276). The plain quilt goes: the painted one takes its place.
 */
export function shareLayer(svg: SVGSVGElement, part: 'under' | 'over'): SVGSVGElement {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const quilt = copy.querySelector('.night-quilt-on-grass')
  const all = [...copy.children]
  const at = all.indexOf(quilt as Element)
  all.forEach((el, i) => el.tagName !== 'defs' && (part === 'under' ? i > at : i <= at) && el.remove())
  quilt?.querySelector('.night-quilt-plain')?.remove()
  return copy
}

/** The scene's SVG as an image of the given size (a data URL: nothing is fetched). */
function svgImage(svg: SVGSVGElement, w: number, h: number): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', String(w))
  copy.setAttribute('height', String(h))
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`
  return load(url, 'Could not draw the sky')
}

/**
 * Draws the picture: the scene filling it, her crocheted quilt (without one the plain quilt is in the scene), the sheep on their shadows, the one line in gold over a
 * soft dark band at the bottom. Everything is loaded first and one missing sheep fails it all, so
 * there is never a picture without its sheep.
 */
export async function renderNightImage(svg: SVGSVGElement, shape: ShareShape, spec: NightShareSpec, sheep: readonly SharePicture[], quilt: ShareQuilt | null = null, pieces: ReadonlyMap<string, string> = new Map()): Promise<Blob> {
  svg = withPieces(svg, pieces)
  const { w, h } = SHARE_SIZE[shape]
  const files = [...new Set(sheep.map((s) => s.src))]
  const scene = quilt ? [shareLayer(svg, 'under'), shareLayer(svg, 'over')] : [svg]
  const [parts, ...loaded] = await Promise.all([Promise.all(scene.map((part) => svgImage(part, w, h))), ...files.map((src) => load(src, 'Could not draw the sheep'))])
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not draw the picture')
  ctx.fillStyle = '#0e1640'
  ctx.fillRect(0, 0, w, h)
  const scale = w / SHARE_SCENE[shape].w
  parts.forEach((part, i) => {
    if (i && quilt) {
      ctx.save()
      ctx.scale(scale, scale)
      ctx.transform(...quilt.matrix)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(quilt.image, quilt.at, quilt.at, quilt.w, quilt.h)
      ctx.restore()
    }
    ctx.drawImage(part, 0, 0, w, h)
  })
  for (const s of sheep) {
    ctx.save()
    ctx.translate((s.flip ? s.x + s.size : s.x) * scale, s.y * scale)
    if (s.flip) ctx.scale(-1, 1)
    ctx.drawImage(loaded[files.indexOf(s.src)], 0, 0, s.size * scale, s.size * scale)
    ctx.restore()
  }
  const band = 150
  const fade = ctx.createLinearGradient(0, h - band, 0, h)
  fade.addColorStop(0, 'rgba(14, 22, 64, 0)')
  fade.addColorStop(1, 'rgba(14, 22, 64, 0.85)')
  ctx.fillStyle = fade
  ctx.fillRect(0, h - band, w, band)
  ctx.fillStyle = '#f3d98a'
  ctx.textAlign = 'center'
  ctx.font = `600 40px ${SERIF}`
  ctx.fillText(spec.line, w / 2, h - 52, w - 80)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the picture'))), 'image/png'))
}

/** Draws the picture and shares it, or downloads it where sharing files isn't possible. */
export async function shareNight(svg: SVGSVGElement, shape: ShareShape, spec: NightShareSpec, sheep: readonly SharePicture[], quilt: ShareQuilt | null = null, pieces?: ReadonlyMap<string, string>) {
  return shareBlob(await renderNightImage(svg, shape, spec, sheep, quilt, pieces), spec.title, spec.line)
}
