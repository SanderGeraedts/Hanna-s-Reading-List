import type { Book } from '../library'
import { SEASON_LABEL } from '../garden/seasons'
import { yearFlock } from '../garden/sheep'
import { skyNow, starSky } from '../stars/starSky'
import { shareBlob } from '../shareImage'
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
export const SHARE_SCENE: Record<ShareShape, { w: number; h: number }> = {
  square: { w: 540, h: 540 },
  tall: { w: 540, h: 960 },
}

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

const SERIF = "'Iowan Old Style', Georgia, serif"

const load = (src: string, trouble: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(trouble))
    img.src = src
  })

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
 * Draws the picture: the scene filling it, the sheep on their shadows, the one line in gold over a
 * soft dark band at the bottom. Everything is loaded first and one missing sheep fails it all, so
 * there is never a picture without its sheep.
 */
export async function renderNightImage(svg: SVGSVGElement, shape: ShareShape, spec: NightShareSpec, sheep: readonly SharePicture[]): Promise<Blob> {
  const { w, h } = SHARE_SIZE[shape]
  const files = [...new Set(sheep.map((s) => s.src))]
  const [img, ...loaded] = await Promise.all([svgImage(svg, w, h), ...files.map((src) => load(src, 'Could not draw the sheep'))])
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not draw the picture')
  ctx.fillStyle = '#0e1640'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(img, 0, 0, w, h)
  const scale = w / SHARE_SCENE[shape].w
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
export async function shareNight(svg: SVGSVGElement, shape: ShareShape, spec: NightShareSpec, sheep: readonly SharePicture[]) {
  return shareBlob(await renderNightImage(svg, shape, spec, sheep), spec.title, spec.line)
}
