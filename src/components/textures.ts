import { parseHex, shade, contrastRatio, inkFor, DARK_INK, LIGHT_INK, relativeLuminance } from '#/lib/ink'
import { backText } from '#/lib/sceneMath'
import * as THREE from 'three'
import type { Book } from '#/lib/library'
import type { WallPattern, Wallpaper, Wood } from '#/lib/room'
import { hasMedal, timesRead } from '#/lib/library'
import type { BookDims } from '#/lib/shelfLayout'
import { listenOnly, listenPages } from '#/lib/listening'
import type { PageEdges } from '#/lib/edges'
import { pictureScale } from '#/lib/roomPictures'
import { casesOf, cdCount, cdLook, coverOrnament, shelfKind, spineParts } from '#/lib/bookLooks'
import type { Ornament } from '#/lib/bookLooks'
import type { SpineEmblem, SpineParts } from '#/lib/bookLooks'
import { PAPER_TINT, RIBBONS, spineTitleRun, wearTier } from '#/lib/bookLooks'
import type { BookShape, Paper, WearTier } from '#/lib/bookLooks'
import { COVER_FRAME, CREASES, CREASE_AT, PAPER_U, bodySizes, spineZones } from '#/lib/bookBuild'
import { PHONE_OR_TOUCH_QUERY } from '#/lib/phoneLayout'

/**
 * Procedural textures. No public API provides spine or back-cover images,
 * so these are painted on a canvas from the book's metadata and the colour
 * sampled from its front cover.
 */

const SERIF = 'Georgia, "Times New Roman", serif'
const SANS = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.max(2, Math.round(w))
  c.height = Math.max(2, Math.round(h))
  return c
}

/**
 * A canvas for one of the room's big pictures (D-0080 §2). The picture is
 * painted in the sizes it always had, so every line, fleck and star keeps its
 * proportions; only the canvas underneath is smaller on a phone, which is where
 * the megabytes are. On a computer the scale is 1 and this is exactly what it
 * was.
 */
function roomCanvas(w: number, h: number) {
  const s = pictureScale()
  const c = canvas(w * s, h * s)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  if (s !== 1) ctx.scale(s, s)
  return { c, ctx }
}

export function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/**
 * A book's own picture (spine, back, stand-in front), painted afresh whenever
 * the shelf is drawn. On a phone its canvas is freed once it's on the graphics
 * chip: Android's Chrome caps the memory of all canvases on a page, and a full
 * shelf has hundreds of them (#181, T-0003). Not for shared, cached pictures,
 * which may have to be sent to a new drawing again.
 */
function bookTexture(c: HTMLCanvasElement) {
  const t = toTexture(c)
  if (onPhone()) {
    t.onUpdate = () => {
      c.width = 1
      c.height = 1
      t.onUpdate = null
    }
  }
  return t
}

// colour sums in ink.ts, without three.js, for the book panel (T-0271)
export { shade, contrastRatio, inkFor }

function accentFor(bg: string) {
  const [r, g, b] = parseHex(bg)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  // no gold lines (Hanna, 17 December 2026): a deeper or paler shade of the cover's own colour
  return lum > 0.6 ? shade(bg, -0.45) : mix(bg, '#f4ede0', 0.55)
}

/** Subtle cloth/paper grain so flat colours don't look plasticky. */
function grain(ctx: CanvasRenderingContext2D, w: number, h: number, strength = 0.06) {
  // too fine to see on a phone, and reading every pixel back is slow there:
  // it made taking a book out stutter (T-0003)
  if (onPhone()) return
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * strength
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  ctx.putImageData(img, 0, 0)
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  start: number,
  min: number,
  weight = '600',
  family = SERIF,
) {
  let size = start
  do {
    ctx.font = `${weight} ${size}px ${family}`
    if (ctx.measureText(text).width <= maxWidth) break
    size -= 1
  } while (size > min)
  return size
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1)
  return t.trimEnd() + '…'
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
      if (lines.length === maxLines) break
    } else {
      line = test
    }
  }
  if (lines.length < maxLines && line) lines.push(line)
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = ellipsize(ctx, lines[maxLines - 1] + '…', maxWidth)
  }
  return lines
}

function authorLine(book: Book) {
  return book.authors.length ? book.authors.join(' & ') : 'Unknown author'
}

const PX_PER_UNIT = 2400

/** the back and the stand-in front on a phone: 384 px wide instead of 640 */
const PHONE_COVER_SCALE = 0.6

/** A phone (or anything with a small screen or a touch screen): the lighter shelf. */
export function onPhone() {
  return typeof window !== 'undefined' && !!window.matchMedia?.(PHONE_OR_TOUCH_QUERY).matches
}

/**
 * Size and height of the medal on a finished book's spine (book units).
 * Shared by the spine texture (which paints the ribbon) and the 3D medal.
 */
export function medalLayout(dims: BookDims) {
  const r = Math.min(0.011, Math.max(0.0055, dims.t * 0.36))
  const fromBottom = r + 0.007
  const ribbon = r * 2.4 // ribbon length above the medal's centre
  return { r, fromBottom, top: fromBottom + ribbon + r * 0.28 }
}

/** Where the spine's lettering may go, and how big. */
interface Lettering {
  ink: string
  start: number
  end: number
  maxFont: number
  /** never bigger than this (most of the raised panel) */
  maxSize?: number
  /** a pocket book is short: its title may use a little more of it on a phone */
  pocket?: boolean
}

/**
 * One clean, modern sans-serif on every spine, like modern paperbacks (T-0227, Hanna 17 December
 * 2026, instead of a font per genre): fonts most computers and phones have.
 */
export const SPINE_FONT = {
  family: '"Avenir Next", Avenir, "Segoe UI", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif',
  weight: '600',
  /** a little air between the letters of a short title in capitals */
  spacing: 0.04,
} as const

/**
 * How big a spine's title may be: on a computer (`large`) small with plenty of room round it, as
 * Hanna chose on 17 December 2026; on a phone or a narrow window (`small`) the same spine is only a
 * few screen pixels wide, so the title fills more of it and is bolder, to stay readable and sharp.
 */
export const SPINE_TITLE_FIT = {
  large: { run: 0.6, ofMax: 0.55, ofWidth: 0.3, ofHeight: 0.04, weight: SPINE_FONT.weight },
  small: { run: 0.8, ofMax: 0.8, ofWidth: 0.42, ofHeight: 0.06, weight: '700' },
} as const

/** On a phone a pocket book's title may use this much of its run (D-0158 §7). */
export const POCKET_TITLE_RUN = 0.86

/**
 * The title, small, running UP the spine like a real paperback's (Hanna, 17 December 2026), in the
 * one spine font, in the middle of its run with plenty of room round it.
 */
function letterSpine(ctx: CanvasRenderingContext2D, W: number, H: number, book: Book, l: Lettering): { from: number; to: number } {
  ctx.save()
  // from the bottom up: x runs up the spine
  ctx.translate(W / 2, H)
  ctx.rotate(-Math.PI / 2)
  ctx.fillStyle = l.ink
  ctx.textBaseline = 'middle'
  // only the title, as big as the spine allows (Hanna, 17 December 2026: no author on the spine)
  const run = spineTitleRun(H, l.start, l.end)
  // on a small screen the spines are only a few screen pixels wide, so the title there is bigger,
  // bolder and may use more of the spine (Hanna, 21 December 2026: tiny, cut off and fuzzy on a phone)
  const small = onPhone()
  const fit = SPINE_TITLE_FIT[small ? 'small' : 'large']
  // a modest title: at most 60 % of its run (80 % on a small screen), centred in it
  const length = run.length * (small && l.pocket ? POCKET_TITLE_RUN : fit.run)
  const mid = H - (run.from + run.length / 2)
  const font = SPINE_FONT
  // as printed: capitals only for a short title (Hanna, 17 December 2026: readable, normal spacing)
  const text = book.title.length <= 12 ? book.title.toUpperCase() : book.title
  const weight = fit.weight
  const big = Math.round(Math.min(l.maxFont * fit.ofMax, W * fit.ofWidth, l.maxSize ?? Infinity, H * fit.ofHeight))
  const spaced = ctx as CanvasRenderingContext2D & { letterSpacing?: string }
  if ('letterSpacing' in spaced) spaced.letterSpacing = '0px'
  const titleSize = fitFont(ctx, text, length, big, 9, weight, font.family)
  ctx.font = `${weight} ${titleSize}px ${font.family}`
  if (text === book.title.toUpperCase() && 'letterSpacing' in spaced && ctx.measureText(text).width + text.length * titleSize * font.spacing <= length) {
    spaced.letterSpacing = `${Math.round(titleSize * font.spacing)}px`
  }
  ctx.textAlign = 'center'
  const title = ellipsize(ctx, text, length)
  // a faint halo in the spine's opposite tone, so the letters stand out from a busy or mid-tone spine
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(1, titleSize * 0.06)
  ctx.strokeStyle = isDarkInk(l.ink) ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.3)'
  ctx.strokeText(title, mid, 0)
  ctx.restore()
  // plain ink, never gold foil (Hanna, 17 December 2026)
  ctx.fillText(title, mid, 0)
  const half = Math.min(length, ctx.measureText(title).width) / 2
  if ('letterSpacing' in spaced) spaced.letterSpacing = '0px'
  ctx.restore()
  // down the spine, from its top
  return { from: H - mid - half, to: H - mid + half }
}

/**
 * The quiet second colour on a paper spine (series label, emblem, a thin book's strip): the title's
 * own ink, softened a little towards the spine, so nothing on it is gold (Hanna, 17 December 2026).
 */
export function spineTone(bg: string, ink: string): string {
  return mix(ink, bg, 0.22)
}

/** The cloth of a hardcover's boards under its dust jacket: a deeper, quieter shade of the book's colour. */
export function clothFor(bg: string) {
  return shade(mix(bg, '#2e2c33', 0.45), -0.15)
}

/**
 * A spine, in the shape of its book (D-0158: `shape`; left out, the flat spine of a simple block), with
 * a layer of dust on top when the book waited long on her pile (dust.ts, 0–2):
 * a soft grey-beige haze, thickest at the top where dust settles, and fine flecks.
 */
export function paintSpine(book: Book, dims: BookDims, sleep = false, series?: { key: string; index?: number; base?: string }, dust = 0, digital = true, shape?: BookShape) {
  const t = paintSpineBase(book, dims, sleep, series, digital, shape)
  if (dust > 0 || sleep) {
    const c = t.image as HTMLCanvasElement
    const ctx = c.getContext?.('2d')
    if (ctx) {
      if (dust > 0) paintDust(ctx, c.width, c.height, dust, book.id)
      if (sleep) paintSleepVeil(ctx, c.width, c.height)
      t.needsUpdate = true
    }
  }
  return t
}

/**
 * Soft night spines (Hanna, 3 December 2026, item 21): a sleep read is slightly dimmer, like it's
 * sleeping, under a thin night-blue veil over its whole spine (its moon is painted with it). Only
 * the texture changes: no new meshes, so the shelf draws as many things as before.
 */
export const SLEEP_VEIL = 'rgba(18, 22, 52, 0.2)'

export function paintSleepVeil(ctx: Pick<CanvasRenderingContext2D, 'save' | 'restore' | 'fillRect'> & { fillStyle: unknown }, W: number, H: number) {
  ctx.save()
  ctx.fillStyle = SLEEP_VEIL
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

function paintDust(ctx: CanvasRenderingContext2D, W: number, H: number, level: number, id: string) {
  // a fine, soft, matte grey layer only at the top of the spine, where dust settles (T-0227);
  // the page block's top greys with it (BookMesh)
  const a = level >= 2 ? 0.34 : 0.2
  const depth = H * (level >= 2 ? 0.07 : 0.045)
  ctx.save()
  const g = ctx.createLinearGradient(0, 0, 0, depth)
  g.addColorStop(0, `rgba(178, 174, 166, ${a})`)
  g.addColorStop(0.4, `rgba(178, 174, 166, ${a * 0.5})`)
  g.addColorStop(1, 'rgba(178, 174, 166, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, depth)
  let seed = 7
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) >>> 0
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const flecks = Math.round(((W * depth) / 60) * level)
  for (let i = 0; i < flecks; i++) {
    ctx.fillStyle = `rgba(200, 196, 188, ${0.12 + rand() * 0.16})`
    ctx.fillRect(rand() * W, Math.pow(rand(), 1.5) * depth, 1, 1)
  }
  ctx.restore()
}

/** A spine's series number, when it has one. */
const seriesNo = (s?: { index?: number }) => (typeof s?.index === 'number' && s.index > 0 && Number.isFinite(s.index) ? s.index : undefined)

/** How big a spine's series label is: as wide as the spine allows, never huge on a tall book. */
const seriesBadgeSize = (W: number, H: number) => Math.round(Math.min(W * 0.42, H * 0.032))

/**
 * The series number in a small round label: a thin ring in the spine's soft ink with the number
 * in the spine font (T-0227, Hanna 17 December 2026: there, but subtle, and no gold).
 */
function paintSeriesBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, n: number, gold: string) {
  const r = size * 0.6
  ctx.save()
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.lineWidth = Math.max(1, size * 0.05)
  ctx.strokeStyle = gold
  ctx.stroke()
  const text = String(n)
  ctx.font = `${SPINE_FONT.weight} ${Math.round(size * (text.length > 2 ? 0.42 : text.length > 1 ? 0.55 : 0.66))}px ${SPINE_FONT.family}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = gold
  ctx.fillText(text, cx, cy + size * 0.03)
  ctx.restore()
}

/** A CD case's or e-reader's series number (unchanged by T-0227): a pale disc with a fine ring. */
function paintCaseBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, n: number, bg: string, ink: string) {
  const r = size * 0.62
  const light = ink === DARK_INK
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = light ? shade(bg, 0.35) : shade(bg, -0.35)
  ctx.fill()
  ctx.lineWidth = Math.max(1, size * 0.07)
  ctx.strokeStyle = ink
  ctx.globalAlpha = 0.7
  ctx.stroke()
  ctx.globalAlpha = 1
  const text = String(n)
  ctx.font = `700 ${Math.round(size * (text.length > 2 ? 0.55 : text.length > 1 ? 0.7 : 0.85))}px ${SERIF}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = ink
  ctx.fillText(text, cx, cy + size * 0.04)
  ctx.restore()
}

/**
 * A book's own colour (T-0227): its cover's main colour (book.color is the cover's dominant colour
 * unless she picked another), and in a series a shared family: book 1's colour, nudged a little
 * towards this book's own, so the series reads as a row of siblings.
 */
export function baseColour(book: Pick<Book, 'color'>, series?: { base?: string }): string {
  return series?.base && /^#[0-9a-f]{6}$/i.test(series.base) && /^#[0-9a-f]{6}$/i.test(book.color) ? mix(series.base, book.color, 0.3) : book.color
}

/** The spine's pixels per book unit, so the covers can paint their material at the same scale. */
export const spinePxPerUnit = (dims: BookDims) => Math.min(1024, Math.round(dims.h * PX_PER_UNIT * 1.3)) / dims.h

/** Which material a paper book is: cloth on a hardcover, paper on a paperback (leather keeps its grain). */
const materialOf = (finish: string): 'cloth' | 'paper' | null => (finish === 'leather' ? null : finish === 'jacket' ? 'cloth' : 'paper')

function paintSpineBase(book: Book, dims: BookDims, sleep = false, series?: { key: string; index?: number; base?: string }, digital = true, shape?: BookShape) {
  // the digital look: CD cases and e-readers; elsewhere every book is a paper book (Hanna, 2 Dec)
  const kind = shelfKind(book, digital)
  if (kind === 'cd') return paintCdSpine(book, dims, sleep, seriesNo(series))
  if (kind === 'ereader') return paintEreaderSpine(book, dims, seriesNo(series))
  // spines stay sharp on phones too: painting them at half the sharpness made the titles blurry (T-0003)
  const H = Math.min(1024, Math.round(dims.h * PX_PER_UNIT * 1.3))
  const W = Math.max(40, Math.round((H * dims.t) / dims.h))
  const c = canvas(W, H)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  const bg = baseColour(book, series)
  const parts = spineParts(book, series, digital)
  const material = materialOf(parts.finish)
  const { ground, ink } = spineLettering(bg, parts.tier, material === 'cloth')
  // what stands on it stays on the raised panel of a stiff spine, between the core lines of a soft one
  const panel = shape ? W * spineZones(dims, shape, parts.tier).panel : W
  // no gold anywhere on a paper spine (Hanna, 17 December 2026): its second colour is a soft ink
  const accent = spineTone(ground, ink)

  // one flat colour, the same as the covers': the spine's curve and the light do the shading (T-0227)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  if (parts.finish === 'leather') paintLeather(ctx, W, H, book.id)
  // the reading creases lie under the title and labels
  if (shape) paintCreases(ctx, W, H, dims, shape, parts.tier, book.id, bg)

  // the two-tone band is part of the cloth: under its weave and its fading
  if (parts.accent) {
    ctx.fillStyle = parts.accent
    ctx.fillRect(0, H * 0.1, W, H * 0.018)
  }
  // matte paper and cloth (T-0227): no shine; a fine cloth weave on a hardcover, paper grain on a
  // paperback, from one small tile per kind; then the fading. From three reads the lettering comes
  // after both, or it would fade away with the cloth; before that, and on a thin book, whose strip
  // is cloth too, they lie over it as they always did.
  const surface = () => {
    if (material) paintMaterial(ctx, W, H, material)
    else grain(ctx, W, H, 0.07)
    paintFade(ctx, W, H, parts.tier)
  }
  const letteredLast = isFaded(parts.tier) && !parts.thin
  if (letteredLast) surface()

  // no gold lines across the spine (Hanna, 17 December 2026)
  const read = hasMedal(book)

  // a small language tag above the top bands, read across the spine
  if (book.language) {
    const code = book.language.toUpperCase()
    ctx.save()
    ctx.font = `${SPINE_FONT.weight} ${Math.round(Math.min(W * 0.36, panel * 0.55, H * 0.03))}px ${SPINE_FONT.family}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = ink
    ctx.globalAlpha = 0.8
    ctx.fillText(code, W / 2, H * 0.028)
    ctx.restore()
  }

  // from the top down: the two-tone band, the library label, the series number, then the title
  let top = H * 0.1
  if (parts.accent) top += H * 0.032
  if (parts.label) {
    paintLibraryLabel(ctx, W, H, top, parts.label, Math.min(W * 0.82, panel * 0.92))
    top += H * 0.062
  }
  // the series number in its small round label near the top (Hanna, 17 December 2026)
  if (parts.seriesNumber !== undefined && !parts.thin) {
    const size = Math.min(seriesBadgeSize(W, H), panel * 0.7)
    paintSeriesBadge(ctx, W / 2, top + size * 0.75, size, parts.seriesNumber, accent)
    top += size * 1.7
  }
  // from the bottom up: the medal (or the bands), the little emblem, a wish's price tag
  let bottom = read ? H * (1 - medalLayout(dims).top / dims.h) - H * 0.02 : H * 0.87
  const emblem = parts.emblem ?? (sleep ? 'moon' : undefined)
  if (emblem && !parts.thin) {
    const r = Math.min(W * 0.17, H * 0.011)
    paintEmblem(ctx, emblem, W / 2, bottom - r * 1.4, r, accent)
    bottom -= r * 3
  }
  if (parts.priceTag) {
    paintPriceTag(ctx, W, H, bottom, parts.priceTag, Math.min(W * 0.84, panel * 0.94))
    bottom -= H * 0.075
  } else if (parts.tier === 'new' && !parts.thin) {
    // a new book: a tiny bookshop sticker near the foot of the spine (Hanna, 17 December 2026)
    paintNewSticker(ctx, W, H, bottom)
    bottom -= H * 0.045
  }

  // where the title really lies, so the tape can stay off it
  let title = { from: top, to: bottom }
  if (parts.thin) {
    // a very thin book: a coloured strip with a tiny initial; the title shows when she taps it
    paintThinStrip(ctx, W, H, top, bottom, parts.accent ?? accent, parts.initial)
  } else {
    title = letterSpine(ctx, W, H, book, { ink, start: top, end: bottom, maxFont: W * 0.5, maxSize: panel * 0.9, pocket: shape === 'pocket' })
  }

  if (!letteredLast) surface()
  paintWear(ctx, W, H, book, shape ? { ...parts, creases: 0 } : parts)
  if (shape) paintBinding(ctx, W, H, dims, shape, parts.tier, book.id)
  // the tape: near the top when nothing else is there, else in the free bit under the title
  if (parts.tier === 'battered') paintTape(ctx, W, tapeSpot(H, { free: top <= H * 0.1 + 1, title, bottom }), book.id)
  if (read) paintMedalRibbon(ctx, W, H, dims)
  return bookTexture(c)
}

/**
 * The tile of a spine's material (T-0227), painted once per kind and kept: a fine cloth weave of
 * threads over and under, with a few thicker slubs, or paper's grain of short fibres and specks.
 * Light and dark marks round a middle grey, laid over the spine with a soft-light blend.
 */
const materialTiles = new Map<'cloth' | 'paper', HTMLCanvasElement>()
function materialTile(kind: 'cloth' | 'paper'): HTMLCanvasElement {
  const kept = materialTiles.get(kind)
  if (kept) return kept
  const S = 96
  const c = canvas(S, S)
  const ctx = c.getContext('2d')!
  const rnd = seeded(`material:${kind}`)
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, S, S)
  if (kind === 'cloth') {
    // threads every 3 px both ways; over-under: a thread is lighter where it lies on top
    for (let y = 0; y < S; y += 3) {
      const slub = rnd() < 0.12 ? 0.08 : 0
      for (let x = 0; x < S; x += 3) {
        const over = ((x + y) / 3) % 2 === 0
        ctx.fillStyle = over ? `rgba(255, 255, 255, ${0.16 + slub + rnd() * 0.06})` : `rgba(0, 0, 0, ${0.1 + rnd() * 0.06})`
        ctx.fillRect(x, y, 3, 2)
      }
      // the gap between rows
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
      ctx.fillRect(0, y + 2, S, 1)
    }
    for (let x = 2; x < S; x += 3) {
      ctx.fillStyle = `rgba(0, 0, 0, ${0.1 + rnd() * 0.08})`
      ctx.fillRect(x, 0, 1, S)
    }
  } else {
    // short fibres at every angle and fine specks
    for (let i = 0; i < 260; i++) {
      const x = rnd() * S
      const y = rnd() * S
      const a = rnd() * Math.PI
      const l = 2 + rnd() * 6
      ctx.strokeStyle = rnd() < 0.55 ? `rgba(255, 255, 255, ${0.12 + rnd() * 0.14})` : `rgba(0, 0, 0, ${0.08 + rnd() * 0.12})`
      ctx.lineWidth = 0.6 + rnd() * 0.6
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
      ctx.stroke()
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rnd() < 0.5 ? `rgba(255, 255, 255, ${rnd() * 0.18})` : `rgba(0, 0, 0, ${rnd() * 0.14})`
      ctx.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * S), 1, 1)
    }
  }
  materialTiles.set(kind, c)
  return c
}

/** A tiny round "new" sticker from the bookshop, across the spine at `bottom`. */
function paintNewSticker(ctx: CanvasRenderingContext2D, W: number, H: number, bottom: number) {
  const r = Math.min(W * 0.2, H * 0.014)
  const cy = bottom - r * 1.5
  ctx.save()
  ctx.beginPath()
  ctx.arc(W / 2, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(248, 244, 234, 0.92)'
  ctx.fill()
  ctx.font = `700 ${Math.round(r * 0.62)}px ${SPINE_FONT.family}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#b5523b'
  ctx.fillText('NEW', W / 2, cy + r * 0.04)
  ctx.restore()
}

/** The material over a picture; `scale` > 1 paints its threads bigger (a cover matching its spine). */
function paintMaterial(ctx: CanvasRenderingContext2D, W: number, H: number, kind: 'cloth' | 'paper', scale = 1) {
  const pattern = ctx.createPattern?.(materialTile(kind), 'repeat')
  if (!pattern) return
  if (scale !== 1 && typeof DOMMatrix !== 'undefined') pattern.setTransform?.(new DOMMatrix([scale, 0, 0, scale, 0, 0]))
  ctx.save()
  ctx.globalCompositeOperation = 'soft-light'
  ctx.globalAlpha = kind === 'cloth' ? 0.9 : 0.75
  ctx.fillStyle = pattern
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

/** Leather: a fine, uneven grain and darker, rubbed ends. */
function paintLeather(ctx: CanvasRenderingContext2D, W: number, H: number, seed: string) {
  const rnd = seeded(`leather:${seed}`)
  ctx.save()
  const n = Math.round((W * H) / 70)
  for (let i = 0; i < n; i++) {
    const dark = rnd() < 0.6
    ctx.fillStyle = dark ? `rgba(20, 10, 4, ${0.05 + rnd() * 0.08})` : `rgba(255, 240, 220, ${0.03 + rnd() * 0.05})`
    const s = 1 + rnd() * 2.2
    ctx.fillRect(rnd() * W, rnd() * H, s, s * (0.6 + rnd()))
  }
  for (const [y0, y1] of [
    [0, H * 0.06],
    [H, H * 0.94],
  ]) {
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    g.addColorStop(0, 'rgba(25, 12, 4, 0.35)')
    g.addColorStop(1, 'rgba(25, 12, 4, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0))
  }
  ctx.restore()
}


/** A soft vertical shine, for glossy card and plastic. */
function paintShine(ctx: CanvasRenderingContext2D, W: number, H: number, strength: number) {
  ctx.save()
  const g = ctx.createLinearGradient(0, 0, W, 0)
  g.addColorStop(0.16, 'rgba(255, 255, 255, 0)')
  g.addColorStop(0.3, `rgba(255, 255, 255, ${strength})`)
  g.addColorStop(0.44, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

/** A library's white label with a few letters of the author's name. */
function paintLibraryLabel(ctx: CanvasRenderingContext2D, W: number, H: number, y: number, letters: string, w = W * 0.82) {
  const h = H * 0.05
  ctx.save()
  ctx.fillStyle = '#f7f4ec'
  ctx.beginPath()
  ctx.roundRect((W - w) / 2, y, w, h, Math.min(w, h) * 0.15)
  ctx.fill()
  ctx.strokeStyle = 'rgba(40, 60, 120, 0.55)'
  ctx.lineWidth = Math.max(1, W * 0.02)
  ctx.stroke()
  ctx.fillStyle = DARK_INK
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(Math.min(w * 0.36, h * 0.6))}px ${SPINE_FONT.family}`
  ctx.fillText(letters, W / 2, y + h / 2, w * 0.9)
  ctx.restore()
}

/** A wish's price-tag sticker: shop-new. */
function paintPriceTag(ctx: CanvasRenderingContext2D, W: number, H: number, bottom: number, text: string, w = W * 0.84) {
  const h = H * 0.06
  const y = bottom - h
  ctx.save()
  ctx.fillStyle = '#fffdf6'
  ctx.beginPath()
  ctx.roundRect((W - w) / 2, y, w, h, Math.min(w, h) * 0.2)
  ctx.fill()
  ctx.strokeStyle = '#d9534f'
  ctx.lineWidth = Math.max(1, W * 0.025)
  ctx.stroke()
  ctx.translate(W / 2, y + h / 2)
  ctx.rotate(Math.PI / 2)
  ctx.fillStyle = '#b02a2a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(Math.min(w * 0.42, h * 0.4))}px ${SANS}`
  ctx.fillText(text, 0, 0, h * 0.9)
  ctx.restore()
}

/** A very thin book: a coloured strip down the middle with a tiny initial. */
function paintThinStrip(ctx: CanvasRenderingContext2D, W: number, H: number, top: number, bottom: number, colour: string, initial: string) {
  ctx.save()
  ctx.fillStyle = colour
  ctx.fillRect(W * 0.3, top, W * 0.4, bottom - top)
  const r = Math.min(W * 0.42, H * 0.03)
  const y = (top + bottom) / 2
  const disc = inkFor(colour) === DARK_INK ? '#221d17' : '#fbf6ea'
  ctx.fillStyle = disc
  ctx.beginPath()
  ctx.arc(W / 2, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = inkFor(disc)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(r * 1.25)}px ${SERIF}`
  ctx.fillText(initial, W / 2, y + r * 0.06)
  ctx.restore()
}

/**
 * An audiobook's CD cases, spines out: up to 10 hours several thin jewel cases standing together
 * (one per 3 hours, Hanna, 2 Dec), drawn side by side on one picture so they stay one light block
 * on the shelf; over 10 hours the box set's spine.
 */
function paintCdSpine(book: Book, dims: BookDims, sleep = false, no?: number) {
  const H = Math.min(1024, Math.round(dims.h * PX_PER_UNIT * 1.3))
  const box = cdLook(book) === 'boxset'
  const n = box ? 1 : casesOf(book)
  const W = Math.max(40 * n, Math.round((H * dims.t) / dims.h))
  const c = canvas(W, H)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  if (box) paintBoxSetSpine(ctx, W, H, book, sleep, no)
  else {
    const w = W / n
    for (let i = 0; i < n; i++) {
      ctx.save()
      ctx.translate(Math.round(i * w), 0)
      ctx.beginPath()
      ctx.rect(0, 0, Math.ceil(w), H)
      ctx.clip()
      paintCaseSpine(ctx, Math.round(w), H, book, sleep, no)
      ctx.restore()
    }
  }
  return bookTexture(c)
}

/** A jewel case's black tray, seen through the clear plastic at the case's top, bottom and open side. */
export const TRAY = '#15171a'

const caseEdgeCache = new Map<string, THREE.Texture>()

/**
 * The top, bottom and open side of thin CD cases standing together (Hanna, 2 Dec): for each case a
 * clear lid, the black tray behind it and the clear back, with a fine dark seam between the cases.
 * `across`: the cases run along the picture's width (the open side), else along its height (the
 * top and bottom). Shared and never disposed, one per count.
 */
export function caseEdgeTexture(cases: number, across: boolean) {
  const n = Math.max(1, Math.round(cases))
  const key = `${n}:${across ? 'x' : 'y'}`
  const cached = caseEdgeCache.get(key)
  if (cached) return cached
  const per = 32
  const c = canvas(across ? per * n : 8, across ? 8 : per * n)
  const ctx = c.getContext('2d')
  if (ctx) {
    const band = (from: number, size: number, colour: string) => {
      ctx.fillStyle = colour
      if (across) ctx.fillRect(from, 0, size, 8)
      else ctx.fillRect(0, from, 8, size)
    }
    for (let i = 0; i < n; i++) {
      const o = i * per
      band(o, per, PLASTIC)
      band(o + per * 0.22, per * 0.62, TRAY)
      band(o + per * 0.26, 1, 'rgba(255, 255, 255, 0.25)')
      band(o, 1, 'rgba(40, 55, 70, 0.45)')
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  caseEdgeCache.set(key, t)
  return t
}

/** "4 CD", small at the top of a multi-CD spine; returns where the title may start. */
function paintDiscCount(ctx: CanvasRenderingContext2D, W: number, H: number, book: Book, ink: string, top: number) {
  const n = cdCount(book.minutes)
  if (n < 2 || W < 48) return top
  ctx.save()
  ctx.fillStyle = ink
  ctx.globalAlpha = 0.85
  ctx.font = `700 ${Math.round(Math.min(W * 0.24, H * 0.028))}px ${SANS}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`${n} CD`, W / 2, top + H * 0.02)
  ctx.restore()
  return top + H * 0.05
}

/**
 * A clear plastic jewel case, its spine out (Hanna, 1 Dec): the printed paper strip in the book's
 * colour with the title and author, seen through clear plastic: pale, glassy rails down both
 * edges, clear ends top and bottom, and a bright shine across.
 */
function paintCaseSpine(ctx: CanvasRenderingContext2D, W: number, H: number, book: Book, sleep: boolean, no?: number) {
  const bg = book.color
  const ink = inkFor(bg)
  const rail = Math.max(3, Math.round(W * 0.1))
  const end = Math.max(3, Math.round(H * 0.025))
  // the clear plastic itself: pale, a touch blue
  ctx.fillStyle = '#dce6ec'
  ctx.fillRect(0, 0, W, H)
  // the black tray, showing through the clear ends at the top and bottom (Hanna, 2 Dec)
  ctx.fillStyle = TRAY
  ctx.fillRect(rail, 0, W - 2 * rail, end)
  ctx.fillRect(rail, H - end, W - 2 * rail, end)
  // the paper strip behind it, flat printed colour
  const g = ctx.createLinearGradient(rail, 0, W - rail, 0)
  g.addColorStop(0, shade(bg, -0.08))
  g.addColorStop(0.5, bg)
  g.addColorStop(1, shade(bg, -0.1))
  ctx.fillStyle = g
  ctx.fillRect(rail, end, W - 2 * rail, H - 2 * end)
  // a sleep read: the small crescent moon at the top of the strip, like on the paper books
  let top = end + H * 0.02
  if (sleep) {
    paintMoon(ctx, W / 2, top + H * 0.02, Math.min((W - rail * 2) * 0.28, H * 0.018))
    top += H * 0.05
  }
  const start = top
  // the series number in its round label, at the bottom of the strip (Hanna, 2 December)
  const badge = no === undefined ? 0 : seriesBadgeSize(W - rail * 2, H)
  if (no !== undefined) paintCaseBadge(ctx, W / 2, H - end - H * 0.02 - badge * 0.7, badge, no, bg, ink)
  letterSpine(ctx, W, H, book, { ink, start, end: H - end - H * 0.03 - badge * 1.5, maxFont: (W - rail * 2) * 0.55 })
  // the rails: clear plastic over the strip's edge, a bright line where the light catches them
  ctx.fillStyle = 'rgba(225, 236, 242, 0.55)'
  ctx.fillRect(0, 0, rail, H)
  ctx.fillRect(W - rail, 0, rail, H)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
  ctx.fillRect(Math.round(rail * 0.35), 0, 1, H)
  ctx.fillRect(W - Math.round(rail * 0.35) - 1, 0, 1, H)
  ctx.fillStyle = 'rgba(40, 55, 70, 0.28)'
  ctx.fillRect(rail, 0, 1, H)
  ctx.fillRect(W - rail - 1, 0, 1, H)
  // the clear ends, each with a hair of shadow where the strip starts
  ctx.fillStyle = 'rgba(40, 55, 70, 0.22)'
  ctx.fillRect(0, end, W, 1)
  ctx.fillRect(0, H - end - 1, W, 1)
  // the plastic's gloss: a broad glare and a fine bright streak
  paintShine(ctx, W, H, 0.32)
  ctx.save()
  const s = ctx.createLinearGradient(0, 0, W, 0)
  s.addColorStop(0.68, 'rgba(255, 255, 255, 0)')
  s.addColorStop(0.72, 'rgba(255, 255, 255, 0.4)')
  s.addColorStop(0.76, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = s
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

/**
 * A long listen's box set (over 10 hours, Hanna, 1 Dec): a matte cardboard sleeve in the book's
 * colour with the title on its spine, a little fibre in the card and softly rounded, worn edges.
 */
function paintBoxSetSpine(ctx: CanvasRenderingContext2D, W: number, H: number, book: Book, sleep: boolean, no?: number) {
  const bg = book.color
  const ink = inkFor(bg)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  // the card's fibre: fine light and dark flecks, the same for this book every time
  let seed = 0
  for (let i = 0; i < book.id.length; i++) seed = (seed * 31 + book.id.charCodeAt(i)) >>> 0
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const flecks = Math.round((W * H) / 60)
  for (let i = 0; i < flecks; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.07)'
    ctx.fillRect(rand() * W, rand() * H, 1 + rand() * 2, 1)
  }
  // the sleeve's rounded folds down both edges
  const g = ctx.createLinearGradient(0, 0, W, 0)
  g.addColorStop(0, 'rgba(0, 0, 0, 0.3)')
  g.addColorStop(0.07, 'rgba(0, 0, 0, 0)')
  g.addColorStop(0.93, 'rgba(0, 0, 0, 0)')
  g.addColorStop(1, 'rgba(0, 0, 0, 0.32)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // a band at the top and bottom, printed a shade deeper
  const band = Math.round(H * 0.06)
  ctx.fillStyle = shade(bg, -0.18)
  ctx.fillRect(0, 0, W, band)
  ctx.fillRect(0, H - band, W, band)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.fillRect(0, band, W, 1)
  ctx.fillRect(0, H - band - 1, W, 1)
  let top = band + H * 0.015
  if (sleep) {
    paintMoon(ctx, W / 2, top + H * 0.02, Math.min(W * 0.22, H * 0.018))
    top += H * 0.05
  }
  const start = paintDiscCount(ctx, W, H, book, ink, top)
  // the series number in its round label, at the bottom of the sleeve (Hanna, 2 December)
  const badge = no === undefined ? 0 : seriesBadgeSize(W * 0.9, H)
  if (no !== undefined) paintCaseBadge(ctx, W / 2, H - band - H * 0.02 - badge * 0.7, badge, no, bg, ink)
  letterSpine(ctx, W, H, book, { ink, start, end: H - band - H * 0.03 - badge * 1.5, maxFont: W * 0.5 })
}

/** Where the e-reader case's strap runs, from the top, as a share of the height. */
export const EREADER_STRAP_Y = 0.8

/**
 * An e-reader in a fabric case in the book's colour, its edge out: the weave,
 * the title on the edge, and the elastic strap across it.
 */
function paintEreaderSpine(book: Book, dims: BookDims, no?: number) {
  const H = Math.min(1024, Math.round(dims.h * PX_PER_UNIT * 1.3))
  const W = Math.max(40, Math.round((H * dims.t) / dims.h))
  const c = canvas(W, H)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  const bg = book.color
  const ink = inkFor(bg)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  paintWeave(ctx, W, H, bg)
  // a soft, padded edge
  const g = ctx.createLinearGradient(0, 0, W, 0)
  g.addColorStop(0, 'rgba(0, 0, 0, 0.28)')
  g.addColorStop(0.3, 'rgba(255, 255, 255, 0.05)')
  g.addColorStop(0.7, 'rgba(0, 0, 0, 0)')
  g.addColorStop(1, 'rgba(0, 0, 0, 0.3)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  const strapY = H * EREADER_STRAP_Y
  // the series number in its round label, just above the strap (Hanna, 2 December)
  const badge = no === undefined ? 0 : seriesBadgeSize(W * 0.9, H)
  if (no !== undefined) paintCaseBadge(ctx, W / 2, strapY - H * 0.02 - badge * 0.7, badge, no, bg, ink)
  letterSpine(ctx, W, H, book, { ink, start: H * 0.07, end: strapY - H * 0.03 - badge * 1.5, maxFont: W * 0.45 })
  paintStrap(ctx, W, H, strapY, bg)
  return bookTexture(c)
}

function paintWeave(ctx: CanvasRenderingContext2D, W: number, H: number, bg: string) {
  ctx.save()
  ctx.fillStyle = shade(bg, -0.1)
  ctx.globalAlpha = 0.5
  for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1)
  ctx.fillStyle = shade(bg, 0.08)
  for (let x = 1; x < W; x += 3) ctx.fillRect(x, 0, 1, H)
  ctx.restore()
}

function paintStrap(ctx: CanvasRenderingContext2D, W: number, H: number, y: number, bg: string) {
  const h = H * 0.035
  ctx.save()
  ctx.fillStyle = shade(bg, -0.45)
  ctx.fillRect(0, y, W, h)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.fillRect(0, y, W, Math.max(1, h * 0.15))
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
  ctx.fillRect(0, y + h, W, Math.max(1, h * 0.12))
  // elastic ribbing
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
  for (let x = 0; x < W; x += 3) ctx.fillRect(x, y, 1, h)
  ctx.restore()
}

/**
 * The fabric of an e-reader's case for its front, back and edges: the book's
 * colour with the weave. Small (64 px) and shared by every case of that colour,
 * never disposed, like plainTexture.
 */
const fabricCache = new Map<string, THREE.Texture>()
export function fabricTexture(color: string) {
  const cached = fabricCache.get(color)
  if (cached) return cached
  const c = canvas(64, 64)
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 64, 64)
    paintWeave(ctx, 64, 64, color)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(4, 5)
  fabricCache.set(color, t)
  return t
}

/** A small plain texture in the clear case's plastic colour, shared (the CD case's edges). */
export const PLASTIC = '#dfe7ec'

/** Gold leaf for the bands on a darker hardcover spine. */
export const GOLD = '#dcb767'
/** Gold leaf on a light spine: darker, so the bands stand out. */
export const DEEP_GOLD = '#7a5a1c'

/** The palest gold leaf, for a dark spine on which the gold would not read in the evening. */
export const PALE_GOLD = '#fff1c2'

/**
 * The least light a spine gets in the evening, as a share of its daytime light
 * (T-0140; `spineLightFactor` in roomExtras is tested to stay above it).
 */
export const EVENING_LIGHT = 0.7

/** The contrast of two colours when both get only `light` of their daytime light. */
export function contrastInLight(a: string, b: string, light: number) {
  const la = relativeLuminance(a) * light
  const lb = relativeLuminance(b) * light
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

function mix(a: string, b: string, t: number) {
  const [pa, pb] = [parseHex(a), parseHex(b)]
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}

/**
 * Gold bands on a dark spine: the usual gold where it reads 4.5:1 in the
 * evening light, otherwise a little paler, only as much as it needs (T-0140).
 */
function goldFor(bg: string) {
  for (let step = 0; step < 10; step++) {
    const gold = step === 0 ? GOLD : mix(GOLD, PALE_GOLD, step / 10)
    if (contrastInLight(gold, bg, EVENING_LIGHT) >= 4.5) return gold
  }
  return PALE_GOLD
}

/**
 * The colours on a spine: the lettering (title, author, language tag) is the
 * plain ink that reads on the spine, off-white on dark and near-black on light;
 * the bands are gold, a deep gold on a light spine (#180), and a paler gold on a
 * dark spine where the usual gold would not read in the evening (T-0140).
 */
export function spineColours(bg: string) {
  const ink = inkFor(bg)
  return { ink, bands: ink === DARK_INK ? DEEP_GOLD : goldFor(bg) }
}

/** The pale veil of a faded spine by wear, and the paler middle of a rounded one (T-0227). */
const SPINE_FADE: Record<WearTier, { veil: number; middle: number }> = {
  new: { veil: 0, middle: 0 },
  fresh: { veil: 0, middle: 0 },
  hint: { veil: 0.045, middle: 0 },
  loved: { veil: 0.11, middle: 0.054 },
  battered: { veil: 0.2, middle: 0.09 },
}
const VEIL = '#f6eede'
const RUBBED = '#fffaee'

/** How much a hardcover's weave darkens its colour on average (materialTile's gaps, measured in the painted picture). */
const WEAVE_DARK = 0.085

/** A spine's colour as it shows in the middle, where the title stands: under a hardcover's weave (`cloth`), and once wear has faded it. */
export function fadedSpine(bg: string, tier: WearTier = 'fresh', cloth = false): string {
  const { veil, middle } = SPINE_FADE[tier]
  const woven = cloth ? `#${parseHex(bg).map((v) => Math.round(v - WEAVE_DARK * v * (1 - v / 255)).toString(16).padStart(2, '0')).join('')}` : bg
  return veil ? mix(mix(woven, VEIL, veil), RUBBED, middle) : woven
}

const isDarkInk = (ink: string) => relativeLuminance(ink) < 0.18

/**
 * The lettering's ink on a spine that has faded to `ground` (T-0283): the usual off-white or
 * near-black where it reads 4.5:1; otherwise a little whiter or blacker, only as much as it needs;
 * and the other of the two where even pure white or black would not get there. One of them always does.
 */
export function spineInk(ground: string): string {
  const usual = inkFor(ground)
  const other = usual === DARK_INK ? LIGHT_INK : DARK_INK
  for (const ink of [usual, other])
    for (let step = 0; step <= 10; step++) {
      const tried = mix(ink, ink === DARK_INK ? '#000000' : '#ffffff', step / 10)
      if (contrastRatio(tried, ground) >= 4.5) return tried
    }
  return usual
}

/** Faded enough to choose the title's ink anew: from three reads. */
const isFaded = (tier: WearTier) => tier === 'loved' || tier === 'battered'

/**
 * What the lettering stands on and its ink. From three reads the ink is chosen on the faded colour;
 * a book read less keeps the ink of its own colour, the look Hanna approved (T-0283).
 */
export function spineLettering(bg: string, tier: WearTier, cloth = false): { ground: string; ink: string } {
  if (!isFaded(tier)) return { ground: bg, ink: inkFor(bg) }
  const ground = fadedSpine(bg, tier, cloth)
  return { ground, ink: spineInk(ground) }
}

/**
 * Worn and loved by times read (T-0227, Hanna 17 December 2026), the same every time for a book:
 * rubbed ends on every spine; twice read a barely softer colour; three or four times softer, a
 * little faded, a rounded spine, a few fine creases and a bumped corner; five times or more
 * clear creases, a faded spine, worn edges and a little tape repair. A wish is shop-new.
 */
function paintFade(ctx: CanvasRenderingContext2D, W: number, H: number, tier: WearTier) {
  const { veil } = SPINE_FADE[tier]
  if (!veil) return
  ctx.save()
  // a softer, faded colour
  ctx.fillStyle = `rgba(246, 238, 222, ${veil})`
  ctx.fillRect(0, 0, W, H)
  // a rounded, read spine: its middle rubbed paler, its edges a touch darker
  if (tier === 'loved' || tier === 'battered') {
    const g = ctx.createLinearGradient(0, 0, W, 0)
    const k = tier === 'battered' ? 1 : 0.6
    g.addColorStop(0, `rgba(0, 0, 0, ${0.16 * k})`)
    g.addColorStop(0.5, `rgba(255, 250, 238, ${SPINE_FADE[tier].middle})`)
    g.addColorStop(1, `rgba(0, 0, 0, ${0.18 * k})`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  ctx.restore()
}

/** The rest of the wear, over the lettering too: rubbed ends, scuffs, creases, corners and edges. */
function paintWear(ctx: CanvasRenderingContext2D, W: number, H: number, book: Book, parts: Pick<SpineParts, 'wear' | 'creases' | 'tier'>) {
  const rnd = seeded(`wear:${book.id}`)
  if (book.wish || parts.tier === 'new') return
  const reads = timesRead(book)
  const tier = parts.tier ?? 'fresh'
  ctx.save()
  // rubbed top and bottom: paler towards the ends, a little more on a well-read book
  const rub = 0.24 + parts.wear * 0.16 + (tier === 'battered' ? 0.12 : 0)
  const end = tier === 'battered' ? 0.035 : 0.018
  for (const [y0, y1] of [
    [0, H * end],
    [H, H * (1 - end)],
  ]) {
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    g.addColorStop(0, `rgba(255, 248, 235, ${rub})`)
    g.addColorStop(1, 'rgba(255, 248, 235, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0))
  }
  // a few small scuffs
  for (let i = 0; i < 4 + reads * 2; i++) {
    ctx.fillStyle = `rgba(255, 248, 235, ${0.05 + rnd() * 0.07})`
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * W * 0.08, 1 + rnd() * H * 0.004)
  }
  // creases down the spine: thin pale lines with a hair of shadow, finer while gently loved
  const hard = tier === 'battered'
  for (let i = 0; i < parts.creases; i++) {
    const x = W * (0.22 + rnd() * 0.56)
    const y = H * (0.08 + rnd() * 0.55)
    const len = H * (0.1 + rnd() * 0.28)
    ctx.strokeStyle = `rgba(255, 250, 240, ${hard ? 0.34 : tier === 'loved' ? 0.18 : 0.11})`
    ctx.lineWidth = Math.max(1, W * (hard ? 0.02 : 0.011))
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + (rnd() - 0.5) * W * 0.12, y + len / 2, x + (rnd() - 0.5) * W * 0.08, y + len)
    ctx.stroke()
    ctx.strokeStyle = `rgba(0, 0, 0, ${hard ? 0.2 : 0.12})`
    ctx.translate(1, 0)
    ctx.stroke()
    ctx.translate(-1, 0)
  }
  // a bumped corner: a pale triangle at the top or bottom edge
  if (tier === 'loved' || tier === 'battered') {
    const atTop = rnd() < 0.5
    const s = Math.min(W * 0.35, H * 0.03)
    const x = rnd() < 0.5 ? 0 : W
    const y = atTop ? 0 : H
    ctx.fillStyle = 'rgba(255, 246, 228, 0.42)'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (x === 0 ? s : -s), y)
    ctx.lineTo(x, y + (atTop ? s : -s))
    ctx.fill()
  }
  // battered: worn edges down both sides (its tape: paintTape)
  if (tier === 'battered') {
    ctx.fillStyle = 'rgba(255, 246, 228, 0.22)'
    for (let y = 0; y < H; y += 3) {
      if (rnd() < 0.55) ctx.fillRect(0, y, 1 + rnd() * W * 0.05, 3)
      if (rnd() < 0.55) ctx.fillRect(W - 1 - rnd() * W * 0.05, y, W, 3)
    }
  }
  ctx.restore()
}

/** Where a battered book's bit of tape goes on a spine `H` pixels long, so it never crosses the title. */
export function tapeSpot(H: number, { free, title, bottom }: { free: boolean; title: { from: number; to: number }; bottom: number }): { y: number; h: number } | null {
  const h = H * 0.024
  const near = H * 0.13
  if (free && near + h < title.from) return { y: near, h }
  const under = (title.to + bottom) / 2
  return bottom - title.to > h * 2.5 ? { y: under, h } : null
}

/** A small, old piece of clear tape across the spine: a faint, yellowed strip with torn ends (T-0283: subtle, never a bar). */
function paintTape(ctx: CanvasRenderingContext2D, W: number, spot: { y: number; h: number } | null, id: string) {
  if (!spot) return
  const rnd = seeded(`tape:${id}`)
  const { h } = spot
  ctx.save()
  ctx.translate(W / 2, spot.y)
  ctx.rotate((rnd() - 0.5) * 0.08)
  const half = W * 0.6
  ctx.beginPath()
  ctx.moveTo(-half, -h / 2)
  for (let x = -half; x <= half; x += W / 9) ctx.lineTo(x, -h / 2 + rnd() * h * 0.12)
  for (let x = half; x >= -half; x -= W / 9) ctx.lineTo(x, h / 2 - rnd() * h * 0.12)
  ctx.closePath()
  ctx.fillStyle = 'rgba(240, 222, 172, 0.2)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 252, 240, 0.16)'
  ctx.lineWidth = Math.max(1, h * 0.06)
  ctx.stroke()
  ctx.restore()
}

/** Is this spine so pale that a pale line on it would not show? */
const isPale = (bg: string) => inkFor(bg) === DARK_INK && contrastRatio(bg, '#fff8e8') < 2.2

/**
 * The creases of a read soft spine (D-0158 §4): they run its whole length with a slight waver and a
 * hair of shadow, beside the title and never through it. On a pale spine they are soft brown.
 */
function paintCreases(ctx: CanvasRenderingContext2D, W: number, H: number, dims: BookDims, shape: BookShape, tier: WearTier, id: string, bg: string) {
  const s = bodySizes(dims, shape, tier)
  const c = CREASES[tier]
  if (s.boards || !c.count) return
  const rnd = seeded(`crease:${id}`)
  const px = W / s.spineT
  // on a thin spine they are finer and fewer, or they would run together beside the title
  const w = Math.max(1, Math.min(c.w * px, W * 0.035))
  const count = s.spineT < 0.024 ? Math.min(c.count, 3) : c.count
  const line = isPale(bg) ? `rgba(120, 86, 48, ${c.alpha * 0.6})` : `rgba(255, 248, 232, ${c.alpha})`
  ctx.save()
  ctx.lineCap = 'round'
  for (let i = 0; i < count; i++) {
    const x = CREASE_AT[i] * W
    const sway = Array.from({ length: 6 }, () => (rnd() - 0.5) * 0.0007 * px)
    const draw = (dx: number, colour: string, width: number) => {
      ctx.strokeStyle = colour
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(x + dx, -1)
      for (let k = 0; k < 6; k++) ctx.lineTo(x + dx + sway[k], ((k + 0.5) / 6) * H)
      ctx.lineTo(x + dx, H + 1)
      ctx.stroke()
    }
    draw(w * 0.85, 'rgba(0, 0, 0, 0.24)', w * 0.8)
    draw(0, line, w)
  }
  ctx.restore()
}

/**
 * How the book is bound, seen on its spine (D-0158 §1): a soft cover's hair-thin white core down
 * both edges; a stiff one's board edges and dark grooves beside the raised panel, painted as well as
 * modelled because a phone draws no shadows, and what wear rubs off them.
 */
function paintBinding(ctx: CanvasRenderingContext2D, W: number, H: number, dims: BookDims, shape: BookShape, tier: WearTier, id: string) {
  const z = spineZones(dims, shape, tier)
  ctx.save()
  if (!z.boards) {
    const w = Math.max(1, z.core * W)
    ctx.fillStyle = `rgba(255, 250, 238, ${tier === 'new' ? 0.62 : 0.55})`
    ctx.fillRect(0, 0, w, H)
    ctx.fillRect(W - w, 0, w, H)
    ctx.restore()
    return
  }
  const rnd = seeded(`binding:${id}`)
  const [e, g] = [z.edge * W, z.groove * W]
  const rubbed = { new: 0, fresh: 0, hint: 0.2, loved: 0.36, battered: 0.5 }[tier]
  const deep = tier === 'battered' ? 0.24 : 0.34
  for (const side of [0, 1]) {
    const x = (at: number) => (side ? W - at : at)
    // darkest against the board, a little lighter towards the panel
    const dark = ctx.createLinearGradient(x(e), 0, x(e + g), 0)
    dark.addColorStop(0, `rgba(0, 0, 0, ${deep * 0.75})`)
    dark.addColorStop(0.3, `rgba(0, 0, 0, ${deep * 1.1})`)
    dark.addColorStop(1, `rgba(0, 0, 0, ${deep * 0.85})`)
    ctx.fillStyle = dark
    ctx.fillRect(Math.min(x(e), x(e + g)), 0, g, H)
    if (!rubbed) continue
    // the panel's edge, where it is held: rubbed pale, unevenly
    const w = Math.max(1, W * 0.022)
    for (let y = 0; y < H; y += 6) {
      ctx.fillStyle = `rgba(255, 246, 228, ${rubbed * (0.55 + rnd() * 0.45)})`
      ctx.fillRect(side ? W - e - g - w : e + g, y, w, 6)
    }
  }
  if (tier === 'loved' || tier === 'battered') {
    // the head, where a finger pulls it off the shelf
    const depth = H * (tier === 'battered' ? 0.022 : 0.012)
    const head = ctx.createLinearGradient(0, 0, 0, depth)
    head.addColorStop(0, `rgba(255, 246, 228, ${rubbed})`)
    head.addColorStop(1, 'rgba(255, 246, 228, 0)')
    ctx.fillStyle = head
    ctx.fillRect(e + g, 0, W - 2 * (e + g), depth)
  }
  if (tier === 'battered') {
    // loose threads at the head
    ctx.lineWidth = 1
    for (let i = 0; i < 14; i++) {
      const x = e + g + rnd() * (W - 2 * (e + g))
      ctx.strokeStyle = rnd() < 0.5 ? 'rgba(255, 246, 228, 0.55)' : 'rgba(40, 26, 14, 0.4)'
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + (rnd() - 0.5) * 5, H * (0.006 + rnd() * 0.012))
      ctx.stroke()
    }
  }
  ctx.restore()
}

/** A cover's cloth or paper, at exactly the spine's scale, so cover and spine read as one material. */
function coverMaterial(ctx: CanvasRenderingContext2D, W: number, H: number, book: Book, dims: BookDims, digital: boolean) {
  const material = materialOf(spineParts(book, undefined, digital).finish)
  if (!material) return grain(ctx, W, H, 0.05)
  paintMaterial(ctx, W, H, material, W / dims.w / spinePxPerUnit(dims))
}

/** How many times the material's tile repeats per book unit: the spine's own scale (about 3,100 px a unit, a 96 px tile). */
export const CLOTH_REPEAT = (PX_PER_UNIT * 1.3) / 96

/**
 * A book's plain cloth or paper (T-0227): its colour with the material tile, faded by wear like its
 * covers, for the boards' edges and the hinge, so the whole outside is one material. Kept per
 * colour, kind and wear step; tiled with CLOTH_REPEAT on world-scale UVs (BookMesh).
 */
const clothTextures = new Map<string, THREE.CanvasTexture>()
export function clothTexture(book: Book, series: { base?: string } | undefined, digital = true): THREE.CanvasTexture {
  const bg = baseColour(book, series)
  const material = materialOf(spineParts(book, undefined, digital).finish)
  const tier = wearTier(book)
  const key = `${bg}:${material}:${tier}`
  let t = clothTextures.get(key)
  if (!t) {
    const c = canvas(96, 96)
    const ctx = c.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 96, 96)
    if (material) paintMaterial(ctx, 96, 96, material)
    if (COVER_FADE[tier]) {
      ctx.fillStyle = `rgba(246, 238, 222, ${COVER_FADE[tier]})`
      ctx.fillRect(0, 0, 96, 96)
    }
    t = toTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    clothTextures.set(key, t)
  }
  return t
}

/**
 * The wear over a real cover photo (T-0227): the faded colour, rubbed edges and bumped corners of
 * paintCoverWear on a clear sheet, one per wear step, shared by every book of that step.
 */
const coverWearSheets = new Map<WearTier, THREE.CanvasTexture>()
export function coverWearSheet(tier: WearTier): THREE.CanvasTexture | null {
  if (!COVER_FADE[tier]) return null
  let t = coverWearSheets.get(tier)
  if (!t) {
    const c = canvas(320, 480)
    const ctx = c.getContext('2d')!
    ctx.scale(0.5, 0.5)
    paintCoverWear(ctx, 640, 960, tier, 'sheet')
    t = toTexture(c)
    coverWearSheets.set(tier, t)
  }
  return t
}

/** How faded a cover is by wear (T-0227): the whole book fades, not only its spine. */
export const COVER_FADE: Record<WearTier, number> = { new: 0, fresh: 0, hint: 0.05, loved: 0.12, battered: 0.22 }

/**
 * Wear on a painted cover or back (T-0227, Hanna 17 December 2026): faded colour over the whole
 * cover, rubbed paler edges and bumped corners from gently loved on.
 */
function paintCoverWear(ctx: CanvasRenderingContext2D, W: number, H: number, tier: WearTier, id: string) {
  const fade = COVER_FADE[tier]
  if (!fade) return
  const rnd = seeded(`cover-wear:${id}`)
  ctx.save()
  ctx.fillStyle = `rgba(246, 238, 222, ${fade})`
  ctx.fillRect(0, 0, W, H)
  if (tier === 'loved' || tier === 'battered') {
    // rubbed edges all round
    const e = tier === 'battered' ? 14 : 8
    ctx.fillStyle = `rgba(250, 244, 230, ${tier === 'battered' ? 0.3 : 0.18})`
    for (let x = 0; x < W; x += 4) {
      ctx.fillRect(x, 0, 4, rnd() * e)
      ctx.fillRect(x, H - rnd() * e, 4, e)
    }
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, rnd() * e, 4)
      ctx.fillRect(W - rnd() * e, y, e, 4)
    }
    // the corners: a soft pale patch where they were bumped
    const r = tier === 'battered' ? 46 : 26
    for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(250, 244, 230, ${tier === 'battered' ? 0.55 : 0.35})`)
      g.addColorStop(1, 'rgba(250, 244, 230, 0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }
  ctx.restore()
}

/** The little emblem at the bottom of a spine (T-0227): a moon, a star or a heart, small, in the spine's soft ink (no gold). */
function paintEmblem(ctx: CanvasRenderingContext2D, emblem: SpineEmblem, cx: number, cy: number, r: number, gold: string) {
  ctx.save()
  ctx.globalAlpha = 0.85
  ctx.fillStyle = gold
  ctx.beginPath()
  if (emblem === 'moon') {
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.arc(cx + r * 0.5, cy - r * 0.3, r * 0.82, 0, Math.PI * 2, true)
    ctx.fill('evenodd')
    ctx.restore()
    return
  }
  if (emblem === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const rr = i % 2 === 0 ? r * 1.15 : r * 0.48
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr)
    }
    ctx.closePath()
  } else {
    ctx.moveTo(cx, cy + r * 0.95)
    ctx.bezierCurveTo(cx - r * 1.4, cy - r * 0.1, cx - r * 0.7, cy - r * 1.2, cx, cy - r * 0.45)
    ctx.bezierCurveTo(cx + r * 0.7, cy - r * 1.2, cx + r * 1.4, cy - r * 0.1, cx, cy + r * 0.95)
    ctx.closePath()
  }
  ctx.fill()
  ctx.restore()
}

/** A small crescent moon, pale gold with a dark rim so it shows on light and dark spines. */
function paintMoon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save()
  const crescent = () => {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.clip()
    // everything in the circle except a second circle shifted up and right
    ctx.beginPath()
    ctx.rect(cx - r, cy - r, r * 2, r * 2)
    ctx.arc(cx + r * 0.5, cy - r * 0.3, r * 0.82, 0, Math.PI * 2)
  }
  // a dark rim first, a little bigger, then the moon itself
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(1.25, 1.25)
  ctx.translate(-cx, -cy)
  crescent()
  ctx.fillStyle = 'rgba(20, 16, 10, 0.55)'
  ctx.fill('evenodd')
  ctx.restore()
  crescent()
  ctx.fillStyle = '#f5df8c'
  ctx.fill('evenodd')
  ctx.restore()
}

/** Medal ribbon: a tapered striped band running up from the medal to a gold clasp. */
function paintMedalRibbon(ctx: CanvasRenderingContext2D, W: number, H: number, dims: BookDims) {
  const { r, fromBottom } = medalLayout(dims)
  ctx.save()
  // draw in book units, origin at the medal centre, y growing downwards
  ctx.translate(W / 2, H * (1 - fromBottom / dims.h))
  ctx.scale(W / dims.t, H / dims.h)
  const top = -r * 2.4
  const halfTop = r * 0.62
  const halfBottom = r * 0.42
  const band = () => {
    ctx.beginPath()
    ctx.moveTo(-halfTop, top)
    ctx.lineTo(halfTop, top)
    ctx.lineTo(halfBottom, 0)
    ctx.lineTo(-halfBottom, 0)
    ctx.closePath()
  }
  ctx.shadowColor = 'rgba(0,0,0,0.45)'
  ctx.shadowBlur = r * 0.25 * (H / dims.h)
  ctx.shadowOffsetY = r * 0.08 * (H / dims.h)
  ctx.fillStyle = '#2f4fb5'
  band()
  ctx.fill()
  ctx.shadowColor = 'transparent'
  // stripes: white centre with red pinstripes, following the taper
  ctx.save()
  band()
  ctx.clip()
  const stripe = (frac: number, width: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo((frac - width) * halfTop, top)
    ctx.lineTo((frac + width) * halfTop, top)
    ctx.lineTo((frac + width) * halfBottom, 0)
    ctx.lineTo((frac - width) * halfBottom, 0)
    ctx.closePath()
    ctx.fill()
  }
  stripe(0, 0.3, '#f4f1e8')
  stripe(0, 0.08, '#d23a3a')
  // soft fold shading across the band
  const fold = ctx.createLinearGradient(-halfTop, 0, halfTop, 0)
  fold.addColorStop(0, 'rgba(0,0,0,0.25)')
  fold.addColorStop(0.5, 'rgba(255,255,255,0.08)')
  fold.addColorStop(1, 'rgba(0,0,0,0.3)')
  ctx.fillStyle = fold
  ctx.fillRect(-halfTop, top, halfTop * 2, -top)
  ctx.restore()
  // gold clasp bar at the top of the ribbon
  const clasp = ctx.createLinearGradient(0, top - r * 0.28, 0, top + r * 0.05)
  clasp.addColorStop(0, '#fff0a8')
  clasp.addColorStop(0.5, '#e0ad3a')
  clasp.addColorStop(1, '#8a5c12')
  ctx.fillStyle = clasp
  ctx.fillRect(-halfTop * 1.12, top - r * 0.28, halfTop * 2.24, r * 0.33)
  ctx.restore()
}

export type MedalTier = 'bronze' | 'silver' | 'gold'

/** Read once: bronze, twice: silver, three times or more: gold. */
export function medalTier(timesRead: number): MedalTier {
  return timesRead >= 3 ? 'gold' : timesRead === 2 ? 'silver' : 'bronze'
}

export const METALS: Record<
  MedalTier,
  { light: string; mid: string; dark: string; groove: string; shine: string; rim: string; ink: string }
> = {
  gold: {
    light: '#fff4b8',
    mid: '#e9bb45',
    dark: '#9a6a16',
    groove: '100,60,5',
    shine: '255,245,200',
    rim: '#c9962c',
    ink: '#6b4208',
  },
  silver: {
    light: '#ffffff',
    mid: '#c8cdd4',
    dark: '#6c737d',
    groove: '60,66,76',
    shine: '255,255,255',
    rim: '#a9afb8',
    ink: '#3f4650',
  },
  bronze: {
    light: '#ffd2a6',
    mid: '#c47c43',
    dark: '#6b3812',
    groove: '80,38,10',
    shine: '255,225,190',
    rim: '#a5622d',
    ink: '#4f2608',
  },
}

const medalFaces = new Map<string, THREE.CanvasTexture>()

/**
 * The medal's face: struck metal with a milled rim, a ring of laurel leaves
 * and the number of times the book has been read, embossed in the middle.
 * Cached per metal and number, never disposed.
 */
export function medalFaceTexture(tier: MedalTier, count: number) {
  const key = `${tier}:${count}`
  const cached = medalFaces.get(key)
  if (cached) return cached
  const m = METALS[tier]
  const S = 256
  const c = canvas(S, S)
  const ctx = c.getContext('2d')!
  const R = S / 2
  ctx.translate(R, R)

  // body, lit from the top left
  const body = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.05, 0, 0, R)
  body.addColorStop(0, m.light)
  body.addColorStop(0.45, m.mid)
  body.addColorStop(1, m.dark)
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.arc(0, 0, R, 0, Math.PI * 2)
  ctx.fill()

  // milled rim
  ctx.strokeStyle = `rgba(${m.groove},0.55)`
  ctx.lineWidth = 2
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9)
    ctx.lineTo(Math.cos(a) * R * 0.99, Math.sin(a) * R * 0.99)
    ctx.stroke()
  }
  // raised inner ring: dark groove plus a highlight
  ctx.lineWidth = R * 0.04
  ctx.strokeStyle = `rgba(${m.groove},0.6)`
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.84, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = R * 0.02
  ctx.strokeStyle = `rgba(${m.shine},0.7)`
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.8, 0, Math.PI * 2)
  ctx.stroke()

  // laurel leaves round the field
  ctx.fillStyle = `rgba(${m.groove},0.5)`
  for (let i = 0; i < 18; i++) {
    if (i === 0 || i === 9) continue // gaps at top and bottom
    const a = -Math.PI / 2 + (i / 18) * Math.PI * 2
    ctx.beginPath()
    ctx.ellipse(Math.cos(a) * R * 0.68, Math.sin(a) * R * 0.68, R * 0.06, R * 0.03, a + Math.PI / 2, 0, Math.PI * 2)
    ctx.fill()
  }

  // the number, struck into the face: dark, with a light lower edge
  const text = count > 99 ? '99+' : String(count)
  const size = R * (text.length === 1 ? 0.95 : text.length === 2 ? 0.72 : 0.52)
  ctx.font = `700 ${size}px ${SERIF}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const y = R * 0.05
  ctx.fillStyle = `rgba(${m.shine},0.85)`
  ctx.fillText(text, R * 0.03, y + R * 0.035)
  ctx.fillStyle = m.ink
  ctx.fillText(text, 0, y)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  medalFaces.set(key, tex)
  return tex
}

export function paintBack(book: Book, dims: BookDims, series?: { base?: string }, digital = true) {
  const W = 640
  const H = Math.round((W * dims.h) / dims.w)
  // on a phone a smaller picture, drawn with the same layout: quicker to paint when a book is taken out
  const px = onPhone() ? PHONE_COVER_SCALE : 1
  const c = canvas(W * px, H * px)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.scale(px, px)
  // the same flat colour as the spine (T-0227): one continuous material
  const bg = baseColour(book, series)
  const ink = inkFor(bg)
  const accent = accentFor(bg)

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  // hinge shadow next to the spine (spine is on the right when viewing the back)
  const hinge = ctx.createLinearGradient(W - 40, 0, W, 0)
  hinge.addColorStop(0, 'rgba(0,0,0,0)')
  hinge.addColorStop(1, 'rgba(0,0,0,0.35)')
  ctx.fillStyle = hinge
  ctx.fillRect(W - 40, 0, 40, H)

  const pad = 56
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'

  ctx.font = `600 ${fitFont(ctx, book.title, W - pad * 2, 40, 18)}px ${SERIF}`
  ctx.fillText(ellipsize(ctx, book.title, W - pad * 2), W / 2, pad)
  ctx.font = `italic 400 24px ${SERIF}`
  ctx.globalAlpha = 0.85
  ctx.fillText(ellipsize(ctx, authorLine(book), W - pad * 2), W / 2, pad + 52)
  ctx.globalAlpha = 1

  ctx.fillStyle = accent
  ctx.fillRect(W / 2 - 40, pad + 96, 80, 3)

  const blurb = backText(book)
  ctx.fillStyle = ink
  ctx.textAlign = 'left'
  ctx.font = `400 22px ${SERIF}`
  const lineH = 32
  const top = pad + 128
  const barcodeTop = H - pad - 110
  const maxLines = Math.max(1, Math.floor((barcodeTop - top - 20) / lineH))
  wrapLines(ctx, blurb, W - pad * 2, maxLines).forEach((l, i) => ctx.fillText(l, pad, top + i * lineH))

  // barcode box
  const bw = 200
  const bh = 110
  const bx = W - pad - bw
  ctx.fillStyle = '#fbfaf6'
  ctx.fillRect(bx, barcodeTop, bw, bh)
  ctx.fillStyle = '#111'
  let x = bx + 14
  const seed = book.isbn ?? book.id
  for (let i = 0; x < bx + bw - 14; i++) {
    const code = seed.charCodeAt(i % seed.length)
    const bar = 1 + (code % 3)
    if (i % 2 === 0) ctx.fillRect(x, barcodeTop + 12, bar * 1.6, bh - 44)
    x += bar * 1.6 + 1.2
  }
  ctx.font = `500 15px ui-monospace, monospace`
  ctx.textAlign = 'center'
  ctx.fillText(book.isbn ? `ISBN ${book.isbn}` : 'NO ISBN', bx + bw / 2, barcodeTop + bh - 26)

  const length = listenOnly(book) && book.minutes ? listenPages(book.minutes) : book.pages ? `${book.pages} pages` : null
  if (length) {
    ctx.fillStyle = ink
    ctx.globalAlpha = 0.7
    ctx.textAlign = 'left'
    ctx.font = `400 18px ${SERIF}`
    ctx.fillText(length, pad, barcodeTop + bh - 24)
    ctx.globalAlpha = 1
  }

  coverMaterial(ctx, W, H, book, dims, digital)
  paintCoverWear(ctx, W, H, wearTier(book), book.id)
  return bookTexture(c)
}

/**
 * A designed plain cover, for a book without a cover picture (BOOKS A): the
 * book's colour, a fine frame in a shade of it (no gilt, T-0227), the title and author in nice type, and a small
 * ornament for its genre (a sword, a teacup, a moon…).
 */
export function paintFallbackCover(book: Book, dims: BookDims, series?: { base?: string }, digital = true, shape?: BookShape) {
  const W = COVER_FRAME.w
  const H = Math.round((W * dims.h) / dims.w)
  // on a phone a smaller picture, drawn with the same layout: quicker to paint when a book is taken out
  const px = onPhone() ? PHONE_COVER_SCALE : 1
  const c = canvas(W * px, H * px)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.scale(px, px)
  // the same flat colour as the spine (T-0227): one continuous material; the light does the shading
  const bg = baseColour(book, series)
  const ink = inkFor(bg)
  const accent = accentFor(bg)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = accent
  ctx.lineWidth = 4
  // a shaped book's hinge or fold runs down beside the spine: the frame, and what stands in it, keeps clear of it
  const left = shape ? COVER_FRAME.clear : COVER_FRAME.edge
  const mid = (left + W - COVER_FRAME.edge) / 2
  ctx.strokeRect(left, 36, W - 36 - left, H - 72)
  ctx.lineWidth = 1.5
  ctx.strokeRect(left + 12, 48, W - 60 - left, H - 96)
  // small corner diamonds on the inner frame
  ctx.fillStyle = accent
  for (const [x, y] of [
    [left + 12, 48],
    [W - 48, 48],
    [left + 12, H - 48],
    [W - 48, H - 48],
  ]) {
    ctx.beginPath()
    ctx.moveTo(x, y - 9)
    ctx.lineTo(x + 9, y)
    ctx.lineTo(x, y + 9)
    ctx.lineTo(x - 9, y)
    ctx.closePath()
    ctx.fill()
  }
  // the two-tone band, when the book has a second colour
  if (book.accent && /^#[0-9a-f]{6}$/i.test(book.accent)) {
    ctx.fillStyle = book.accent
    ctx.fillRect(left + 12, H * 0.11, W - 60 - left, 14)
  }

  // squarer covers (a CD case) get fewer title lines, higher up
  const square = H < W * 1.25
  const titleTop = H * (square ? 0.17 : 0.24)
  const lineH = 66
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.font = `700 56px ${SERIF}`
  const lines = wrapLines(ctx, book.title, W - 160, square ? 3 : 4)
  lines.forEach((l, i) => ctx.fillText(l, mid, titleTop + i * lineH))
  const ruleY = titleTop + lines.length * lineH + 18
  ctx.fillStyle = accent
  ctx.fillRect(mid - 50, ruleY, 100, 3)
  const authorY = H * (square ? 0.8 : 0.78)
  const room = authorY - ruleY - 24
  if (room > 50) paintOrnament(ctx, coverOrnament(book), mid, ruleY + 12 + Math.min(room, 140) / 2, Math.min(46, room * 0.38), accent)
  ctx.fillStyle = ink
  ctx.font = `italic 400 30px ${SERIF}`
  ctx.fillText(ellipsize(ctx, authorLine(book), W - 160), mid, authorY)
  coverMaterial(ctx, W, H, book, dims, digital)
  paintCoverWear(ctx, W, H, wearTier(book), book.id)
  return bookTexture(c)
}

/** The small genre ornament on a designed plain cover, in the frame's gold, centred on (x, y). */
function paintOrnament(ctx: CanvasRenderingContext2D, kind: Ornament, x: number, y: number, r: number, colour: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = colour
  ctx.strokeStyle = colour
  ctx.lineWidth = Math.max(2, r * 0.09)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  switch (kind) {
    case 'sword': {
      // blade, guard and pommel, standing up
      ctx.beginPath()
      ctx.moveTo(0, -r)
      ctx.lineTo(r * 0.12, -r * 0.82)
      ctx.lineTo(r * 0.12, r * 0.35)
      ctx.lineTo(-r * 0.12, r * 0.35)
      ctx.lineTo(-r * 0.12, -r * 0.82)
      ctx.closePath()
      ctx.fill()
      ctx.fillRect(-r * 0.5, r * 0.35, r, r * 0.12)
      ctx.fillRect(-r * 0.07, r * 0.47, r * 0.14, r * 0.35)
      ctx.beginPath()
      ctx.arc(0, r * 0.9, r * 0.12, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'heart': {
      ctx.beginPath()
      ctx.moveTo(0, r * 0.8)
      ctx.bezierCurveTo(-r * 1.1, 0, -r * 0.6, -r * 0.9, 0, -r * 0.35)
      ctx.bezierCurveTo(r * 0.6, -r * 0.9, r * 1.1, 0, 0, r * 0.8)
      ctx.fill()
      break
    }
    case 'magnifier': {
      ctx.beginPath()
      ctx.arc(-r * 0.15, -r * 0.15, r * 0.5, 0, Math.PI * 2)
      ctx.stroke()
      ctx.lineWidth = Math.max(3, r * 0.18)
      ctx.beginPath()
      ctx.moveTo(r * 0.22, r * 0.22)
      ctx.lineTo(r * 0.75, r * 0.75)
      ctx.stroke()
      break
    }
    case 'teacup': {
      ctx.beginPath()
      ctx.moveTo(-r * 0.6, -r * 0.2)
      ctx.lineTo(r * 0.45, -r * 0.2)
      ctx.quadraticCurveTo(r * 0.45, r * 0.55, -r * 0.08, r * 0.55)
      ctx.quadraticCurveTo(-r * 0.6, r * 0.55, -r * 0.6, -r * 0.2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(r * 0.55, r * 0.08, r * 0.2, -Math.PI / 2, Math.PI / 2)
      ctx.stroke()
      ctx.fillRect(-r * 0.8, r * 0.62, r * 1.45, r * 0.08)
      // steam
      ctx.beginPath()
      ctx.moveTo(-r * 0.2, -r * 0.35)
      ctx.quadraticCurveTo(-r * 0.35, -r * 0.6, -r * 0.15, -r * 0.8)
      ctx.moveTo(r * 0.12, -r * 0.35)
      ctx.quadraticCurveTo(-r * 0.03, -r * 0.6, r * 0.17, -r * 0.8)
      ctx.stroke()
      break
    }
    case 'moon': {
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2)
      ctx.arc(r * 0.32, -r * 0.18, r * 0.58, 0, Math.PI * 2, true)
      ctx.fill('evenodd')
      star(ctx, r * 0.62, r * 0.45, r * 0.16)
      ctx.fill()
      break
    }
    case 'star': {
      star(ctx, 0, 0, r * 0.8)
      ctx.fill()
      break
    }
    case 'leaf': {
      ctx.beginPath()
      ctx.moveTo(0, -r * 0.85)
      ctx.quadraticCurveTo(r * 0.75, -r * 0.1, 0, r * 0.7)
      ctx.quadraticCurveTo(-r * 0.75, -r * 0.1, 0, -r * 0.85)
      ctx.fill()
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)'
      ctx.beginPath()
      ctx.moveTo(0, -r * 0.6)
      ctx.lineTo(0, r * 0.9)
      ctx.stroke()
      break
    }
    case 'quill': {
      ctx.beginPath()
      ctx.moveTo(r * 0.55, -r * 0.85)
      ctx.quadraticCurveTo(r * 0.1, -r * 0.6, -r * 0.35, r * 0.55)
      ctx.quadraticCurveTo(r * 0.45, -r * 0.05, r * 0.55, -r * 0.85)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-r * 0.35, r * 0.55)
      ctx.lineTo(-r * 0.55, r * 0.9)
      ctx.stroke()
      break
    }
    default: {
      // a flourish: two curls round a diamond
      ctx.beginPath()
      ctx.moveTo(-r, 0)
      ctx.bezierCurveTo(-r * 0.6, -r * 0.45, -r * 0.3, r * 0.35, -r * 0.12, 0)
      ctx.moveTo(r, 0)
      ctx.bezierCurveTo(r * 0.6, -r * 0.45, r * 0.3, r * 0.35, r * 0.12, 0)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, -r * 0.18)
      ctx.lineTo(r * 0.12, 0)
      ctx.lineTo(0, r * 0.18)
      ctx.lineTo(-r * 0.12, 0)
      ctx.closePath()
      ctx.fill()
    }
  }
  ctx.restore()
}

/**
 * The ribbon colours beside the pages (D-0158 §5): one strip of three in the right quarter of the
 * picture, each with a soft sheen across it, so a head band and a ribbon need no draw of their own.
 */
function paintRibbonStrip(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const x = W * PAPER_U
  RIBBONS.forEach((colour, i) => {
    const g = ctx.createLinearGradient(x, 0, W, 0)
    g.addColorStop(0, shade(colour, -0.28))
    g.addColorStop(0.3, colour)
    g.addColorStop(0.5, shade(colour, 0.22))
    g.addColorStop(0.7, colour)
    g.addColorStop(1, shade(colour, -0.28))
    ctx.fillStyle = g
    ctx.fillRect(x, (H * i) / 3, W - x, H / 3 + 1)
  })
}

/**
 * The paper of the page edges, shared by every book of the same paper: near-white paper with fine
 * page lines (BOOKS A: with the odd darker line where a section is sewn in) and the pages a little
 * darker towards the covers, then its tint (PAPER_TINT). Rough-cut pages have stronger bands. The
 * top's picture has the ribbon colours in its right quarter. 512 × 64: 128 kB each.
 */
function paintPages(vertical: boolean, paper: Paper, rough: boolean) {
  const W = vertical ? 512 : 64
  const H = vertical ? 64 : 512
  const c = canvas(W, H)
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#fbf8f1'
  ctx.fillRect(0, 0, W, H)
  const rnd = seeded('pages')
  const n = vertical ? W : H
  for (let i = 0; i < n; i++) {
    const a = i % 16 === 0 ? 0.09 + rnd() * 0.05 : i % 2 ? 0.015 + rnd() * 0.03 : 0.04 + rnd() * 0.05
    ctx.fillStyle = `rgba(120, 100, 70, ${a})`
    if (vertical) ctx.fillRect(i, 0, 1, H)
    else ctx.fillRect(0, i, W, 1)
  }
  // slightly uneven pages (T-0227), on the top, the bottom and the fore-edge alike: here and there
  // a few pages stand proud and catch the light, a few sit lower in a hair of shadow
  const band = rough ? 2.2 : 1
  for (let i = 0; i < n; i += 6 + Math.floor(rnd() * 14)) {
    const k = (2 + Math.floor(rnd() * 4)) * (rough ? 2 : 1)
    ctx.fillStyle = rnd() < 0.6 ? `rgba(255, 251, 238, ${0.2 + rnd() * 0.2})` : `rgba(90, 70, 40, ${(0.08 + rnd() * 0.08) * band})`
    if (vertical) ctx.fillRect(i, 0, k, H)
    else ctx.fillRect(0, i, W, k)
  }
  // the outermost pages, next to the covers, catch a little grime
  const g = vertical ? ctx.createLinearGradient(0, 0, W, 0) : ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, 'rgba(110, 85, 50, 0.18)')
  g.addColorStop(0.06, 'rgba(110, 85, 50, 0)')
  g.addColorStop(0.94, 'rgba(110, 85, 50, 0)')
  g.addColorStop(1, 'rgba(110, 85, 50, 0.18)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // the paper's own colour; the ribbons beside it keep theirs
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = PAPER_TINT[paper]
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
  if (!vertical) paintRibbonStrip(ctx, W, H)
  return toTexture(c)
}

const plainCache = new Map<string, THREE.Texture>()
/**
 * A tiny texture in one colour, shared by every book of that colour. It stands
 * in for a cover face that isn't painted (yet): the back until the book is taken
 * out, the front while its cover image loads (see lib/bookFaces.ts, #181).
 * Cached, never disposed.
 */
export function plainTexture(color: string) {
  const cached = plainCache.get(color)
  if (cached) return cached
  const c = canvas(4, 4)
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 4, 4)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  plainCache.set(color, t)
  return t
}

const pagesCache = new Map<string, { fore: THREE.Texture; topBottom: THREE.Texture }>()
/** Page-edge textures are shared by every book of the same paper, smooth or rough; never disposed. */
export function pageTextures(paper: Paper, rough: boolean) {
  const key = `${paper}:${rough}`
  let t = pagesCache.get(key)
  if (!t) pagesCache.set(key, (t = { fore: paintPages(true, paper, rough), topBottom: paintPages(false, paper, rough) }))
  return t
}

interface OakPalette {
  /** base tones across the board, top to bottom */
  base: string[]
  /** latewood (dark grain lines), as "r, g, b" */
  late: string
  /** earlywood (light grain lines) */
  early: string
  pores: string
  flecks: string
}

/** Warm brown walnut, for the bookcase. */
const WALNUT: OakPalette = {
  base: ['#976b4c', '#8d6346', '#a07252', '#855c40', '#94694b'],
  late: '88, 52, 30',
  early: '184, 134, 94',
  pores: '74, 44, 26',
  flecks: '200, 152, 108',
}

/** Warm honey European oak (used for the floor). */
const HONEY_OAK: OakPalette = {
  base: ['#bda283', '#b39776', '#c2a888', '#ab8e6c', '#bb9f7f'],
  late: '96, 72, 46',
  early: '222, 204, 174',
  pores: '78, 58, 36',
  flecks: '240, 222, 186',
}

/** White-washed oak: pale, the grain showing through. */
const WHITEWASH: OakPalette = {
  base: ['#e6e0d6', '#ddd6cb', '#ece6dc', '#d6cfc3', '#e3dcd1'],
  late: '150, 140, 125',
  early: '245, 240, 232',
  pores: '130, 120, 105',
  flecks: '250, 247, 240',
}

/** Dark ebony: nearly black, with a faint warm grain. */
const EBONY: OakPalette = {
  base: ['#2a211c', '#241c18', '#30261f', '#1f1814', '#2b221c'],
  late: '10, 8, 6',
  early: '70, 56, 46',
  pores: '8, 6, 5',
  flecks: '90, 74, 60',
}

/** Cherry: warm reddish brown. */
const CHERRY: OakPalette = {
  base: ['#8a4a32', '#7f432d', '#93513a', '#763d29', '#8a4b33'],
  late: '60, 26, 14',
  early: '170, 100, 70',
  pores: '50, 22, 12',
  flecks: '190, 120, 88',
}

/** A wood's main colour, for a piece that matches the bookcase without its texture (the darts cabinet, T-0151). */
export const woodColour = (w: Wood): string => WOOD_PALETTES[w].base[0]

/** The bookcase's woods she can pick from (Make the room yours). */
const WOOD_PALETTES: Record<Wood, OakPalette> = {
  walnut: WALNUT,
  honey: HONEY_OAK,
  whitewash: WHITEWASH,
  ebony: EBONY,
  cherry: CHERRY,
}

/**
 * Paints European oak: straight, fairly tight grain, open pores and the ray
 * flecks typical of quarter-sawn oak. Grain runs along u (horizontal).
 */
function paintOak(ctx: CanvasRenderingContext2D, W: number, H: number, p: OakPalette) {
  const base = ctx.createLinearGradient(0, 0, 0, H)
  p.base.forEach((c, i) => base.addColorStop(i / (p.base.length - 1), c))
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  // growth rings: long, nearly straight lines with a slow drift
  for (let i = 0; i < 140; i++) {
    const y = Math.random() * H
    const drift = (Math.random() - 0.5) * 14
    const wobble = 0.6 + Math.random() * 1.6
    const freq = 0.001 + Math.random() * 0.003
    const phase = Math.random() * Math.PI * 2
    const late = Math.random() < 0.55 // latewood is darker and denser
    ctx.strokeStyle = late
      ? `rgba(${p.late}, ${0.18 + Math.random() * 0.22})`
      : `rgba(${p.early}, ${0.12 + Math.random() * 0.15})`
    ctx.lineWidth = late ? 0.8 + Math.random() * 2.2 : 1 + Math.random() * 3
    ctx.beginPath()
    for (let x = 0; x <= W; x += 16) {
      const yy = y + (drift * x) / W + Math.sin(x * freq + phase) * wobble
      if (x === 0) ctx.moveTo(x, yy)
      else ctx.lineTo(x, yy)
    }
    ctx.stroke()
  }

  // open pores: tiny dark dashes along the grain
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(${p.pores}, ${0.12 + Math.random() * 0.2})`
    ctx.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 7, 0.8)
  }

  // medullary ray flecks: short, pale, slightly lustrous streaks
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * W
    const y = Math.random() * H
    const len = 6 + Math.random() * 34
    const h = 1.5 + Math.random() * 3.5
    const g = ctx.createLinearGradient(x, 0, x + len, 0)
    const a = 0.12 + Math.random() * 0.18
    g.addColorStop(0, `rgba(${p.flecks}, 0)`)
    g.addColorStop(0.5, `rgba(${p.flecks}, ${a})`)
    g.addColorStop(1, `rgba(${p.flecks}, 0)`)
    ctx.fillStyle = g
    ctx.fillRect(x, y, len, h)
  }

  grain(ctx, W, H, 0.035)
}

/** The bookcase's wood: warm walnut by default, or the one she picked. */
export function woodTexture(wood: Wood = 'walnut') {
  const W = 2048
  const H = 512
  const { c, ctx } = roomCanvas(W, H)
  paintOak(ctx, W, H, WOOD_PALETTES[wood])
  const t = toTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  return t
}

/** Warm oak floorboards: one tile holds 6 boards (13 cm each, T-0239) with staggered end joints. */
export const FLOOR_TILE_METRES = 0.8
/** the boards in one floor tile (T-0239 Design §2: 6 per 0.8 m) */
export const FLOOR_BOARDS = 6
/** the floor's warm tint, laid over the oak picture (T-0239 Design §2) */
export const FLOOR_TINT = '#f6e3cc'

/** Each board's shade over the oak (a light or a dark wash and how strong), the same every load. */
export function boardShades(boards = FLOOR_BOARDS): Array<{ light: boolean; alpha: number }> {
  const rnd = seeded('floorboards')
  return Array.from({ length: boards }, () => ({ light: rnd() < 0.5, alpha: 0.04 + rnd() * 0.07 }))
}

export function floorTexture() {
  const W = 2048
  const H = 1024
  const boards = FLOOR_BOARDS
  const { c, ctx } = roomCanvas(W, H)
  paintOak(ctx, W, H, HONEY_OAK)

  const bh = H / boards
  const shades = boardShades(boards)
  for (let b = 0; b < boards; b++) {
    const y = b * bh
    // each board a slightly different shade, seeded so it looks the same every load
    ctx.fillStyle = `rgba(${shades[b].light ? '255, 245, 225' : '60, 40, 20'}, ${shades[b].alpha})`
    ctx.fillRect(0, y, W, bh)
    // seam between boards
    ctx.fillStyle = 'rgba(55, 38, 20, 0.55)'
    ctx.fillRect(0, y, W, 3)
    // a staggered end joint per board
    const jx = ((b * 0.37 + 0.15) % 1) * W
    ctx.fillRect(jx, y, 3, bh)
  }
  const t = toTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  return t
}

const WALL_HEIGHT_M = 8

/**
 * The 3D room's wall colour by height (T-0239 Design §1): the stops of the old painted gradient,
 * pale at the top and deeper near the floor, in metres above the floor. The wall carries them as
 * vertex colours, and the pattern tile repeats over them.
 */
export const WALL_GRADIENT: Record<Wallpaper, Array<[number, string]>> = {
  lavender: [
    [0, '#8e74bb'],
    [0.9, '#a990cf'],
    [2, '#c3afe0'],
    [3.2, '#d9cbec'],
    [WALL_HEIGHT_M, '#ece4f5'],
  ],
  midnight: [
    [0, '#0f1536'],
    [0.9, '#151d44'],
    [2, '#1b2552'],
    [3.2, '#222d62'],
    [WALL_HEIGHT_M, '#2a3670'],
  ],
}

/** The wall's colour at a height (metres), between the gradient's stops. */
export function wallColourAt(wallpaper: Wallpaper, metres: number): THREE.Color {
  const stops = WALL_GRADIENT[wallpaper]
  const y = Math.min(Math.max(metres, 0), WALL_HEIGHT_M)
  for (let i = 1; i < stops.length; i++) {
    const [h1, c1] = stops[i]
    const [h0, c0] = stops[i - 1]
    if (y <= h1) return new THREE.Color(c0).lerp(new THREE.Color(c1), (y - h0) / (h1 - h0))
  }
  return new THREE.Color(stops[stops.length - 1][1])
}

/** One tile of the pattern, in metres (T-0239 Design §1): it repeats both ways. */
export const WALL_TILE_M = 0.24
/** the tile's pixels a side */
export const WALL_TILE_PX = 512

/** A motif in the tile: drawn again on the far side of each edge it crosses, so the repeat has no seams. */
function wrapped(size: number, x: number, y: number, r: number, draw: (x: number, y: number) => void) {
  for (const dx of [-size, 0, size])
    for (const dy of [-size, 0, size]) {
      const px = x + dx
      const py = y + dy
      if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue
      draw(px, py)
    }
}

/** Where the motifs stand in one tile (0 to 1), the same every load. */
export function patternSpots(wallpaper: Wallpaper, pattern: WallPattern): Array<{ u: number; v: number; kind: 'star' | 'dot' | 'flower' | 'twinkle'; size: number; deep?: boolean; alpha: number }> {
  const rnd = seeded(`wall-${wallpaper}-${pattern}`)
  if (pattern === 'flowers') {
    // a half-drop repeat: two columns, the second dropped half a row
    return [
      [0.25, 0.25],
      [0.25, 0.75],
      [0.75, 0.0],
      [0.75, 0.5],
    ].map(([u, v]) => ({ u, v, kind: 'flower' as const, size: 0.012 + rnd() * 0.004, alpha: 0.9 }))
  }
  if (pattern !== 'stars') return []
  if (wallpaper === 'midnight') {
    // today's soft gold stars and four-point twinkles, a tile's share of them (70 in 0.24 x 8 m before)
    return Array.from({ length: 3 }, () => ({ u: rnd(), v: rnd(), kind: rnd() < 0.25 ? ('twinkle' as const) : ('dot' as const), size: 0.002 + rnd() * 0.0045, alpha: 0.45 + rnd() * 0.5 }))
  }
  // lavender: little five-point stars in cream, a few in deep lilac, and tiny dots; about 6 a tile
  const out: ReturnType<typeof patternSpots> = []
  for (let i = 0; i < 6; i++) out.push({ u: (i % 3) / 3 + rnd() * 0.25, v: Math.floor(i / 3) / 2 + rnd() * 0.4, kind: 'star', size: 0.007 + rnd() * 0.003, deep: i === 2 || i === 4, alpha: 0.55 + rnd() * 0.3 })
  for (let i = 0; i < 5; i++) out.push({ u: rnd(), v: rnd(), kind: 'dot', size: 0.0012, alpha: 0.5 })
  return out
}

/**
 * The wall's pattern tile (T-0239 Design §1): 0.24 x 0.24 m in 512 px, transparent between the
 * motifs, so the colour gradient underneath shows through. Its colours are premultiplied, so the
 * edges of a star blend cleanly into the wall when the tile is shrunk.
 */
export function wallPatternTexture(wallpaper: Wallpaper, pattern: WallPattern) {
  const S = WALL_TILE_PX
  const c = canvas(S, S)
  const ctx = c.getContext('2d')!
  const px = S / WALL_TILE_M
  const night = wallpaper === 'midnight'
  if (pattern === 'stripes') {
    // today's stripes: the second 12 cm stripe a touch deeper, and a fine line at each edge
    ctx.fillStyle = night ? 'rgba(255, 255, 255, 0.025)' : 'rgba(80, 50, 130, 0.09)'
    ctx.fillRect(S / 2, 0, S / 2, S)
    if (!night) {
      ctx.fillStyle = 'rgba(90, 60, 140, 0.12)'
      ctx.fillRect(S / 2 - 2, 0, 2, S)
      ctx.fillRect(S - 2, 0, 2, S)
    }
  }
  for (const m of patternSpots(wallpaper, pattern)) {
    // stars and flowers: `size` is their width; dots and twinkles: their radius
    const r = m.kind === 'star' || m.kind === 'flower' ? (m.size * px) / 2 : Math.max(1.5, m.size * px)
    const reach = m.kind === 'flower' ? r * 1.6 : m.kind === 'twinkle' ? r * 2 : r
    wrapped(S, m.u * S, m.v * S, reach, (x, y) => {
      if (m.kind === 'star') {
        ctx.fillStyle = m.deep ? `rgba(142, 116, 187, ${m.alpha})` : `rgba(251, 246, 236, ${m.alpha})`
        star(ctx, x, y, r)
      } else if (m.kind === 'dot') {
        ctx.fillStyle = night ? `rgba(244, 214, 140, ${m.alpha})` : `rgba(251, 246, 236, ${m.alpha})`
        ctx.beginPath()
        ctx.arc(x, y, night ? r : 2.2, 0, Math.PI * 2)
        ctx.fill()
      } else if (m.kind === 'twinkle') {
        const t = r
        ctx.fillStyle = `rgba(244, 214, 140, ${m.alpha})`
        ctx.fillRect(x - t * 2, y - 0.75, t * 4, 1.5)
        ctx.fillRect(x - 0.75, y - t * 2, 1.5, t * 4)
        ctx.beginPath()
        ctx.arc(x, y, t, 0, Math.PI * 2)
        ctx.fill()
      } else {
        // two tiny sage leaves, then the five petals and the centre
        ctx.fillStyle = '#9fb89a'
        for (const a of [0.6, 2.4]) {
          ctx.beginPath()
          ctx.ellipse(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05, r * 0.42, r * 0.18, a, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = night ? '#b9c6ec' : '#fbf6ec'
        flower(ctx, x, y, r, night ? '#f4d68c' : '#f2d98a')
      }
    })
  }
  const t = toTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.premultiplyAlpha = true
  return t
}

/** One repeat of the wallpaper: a cream stripe and a warm-beige one, in metres. */
export const WALLPAPER_REPEAT_M = 0.24

/**
 * The wall behind the bookcase: a soft lavender striped wallpaper, pale at
 * the top, a deeper lilac near the floor (Hanna's favourite colour). This paints one repeat
 * (two stripes) the full height of the wall; the scene repeats it sideways.
 */
export function wallTexture(wallpaper: Wallpaper = 'lavender') {
  if (wallpaper === 'midnight') return midnightWall()
  const W = 48
  const H = 1024
  const { c, ctx } = roomCanvas(W, H)
  // stops are placed by height above the floor (metres); canvas y=0 is the top
  const at = (metres: number) => 1 - metres / WALL_HEIGHT_M
  const g = ctx.createLinearGradient(0, 0, 0, H)
  // the lavender of --wall-top … --wall-floor in styles.css
  g.addColorStop(at(WALL_HEIGHT_M), '#ece4f5')
  g.addColorStop(at(3.2), '#d9cbec')
  g.addColorStop(at(2), '#c3afe0')
  g.addColorStop(at(0.9), '#a990cf')
  g.addColorStop(at(0), '#8e74bb')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // the second stripe a touch deeper (--wall-stripe)
  ctx.fillStyle = 'rgba(80, 50, 130, 0.09)'
  ctx.fillRect(W / 2, 0, W / 2, H)
  // a fine line at the edge of each stripe, as printed wallpaper has
  ctx.fillStyle = 'rgba(90, 60, 140, 0.12)'
  ctx.fillRect(W / 2 - 1, 0, 1, H)
  ctx.fillRect(W - 1, 0, 1, H)
  const t = toTexture(c)
  t.wrapS = THREE.RepeatWrapping
  return t
}

/**
 * Midnight blue wallpaper with little gold stars (Make the room yours): the
 * colours of --wall-* under html[data-wallpaper="midnight"] in styles.css.
 * One repeat, the full height of the wall; the scene repeats it sideways.
 */
function midnightWall() {
  const W = 96
  const H = 2048
  const { c, ctx } = roomCanvas(W, H)
  const at = (metres: number) => 1 - metres / WALL_HEIGHT_M
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(at(WALL_HEIGHT_M), '#2a3670')
  g.addColorStop(at(3.2), '#222d62')
  g.addColorStop(at(2), '#1b2552')
  g.addColorStop(at(0.9), '#151d44')
  g.addColorStop(at(0), '#0f1536')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // a faint stripe, as on the lavender paper
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)'
  ctx.fillRect(W / 2, 0, W / 2, H)
  // little gold stars, scattered the same in every repeat
  const rnd = seeded('midnight-stars')
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const r = 0.8 + rnd() * 1.8
    ctx.fillStyle = `rgba(244, 214, 140, ${0.45 + rnd() * 0.5})`
    if (rnd() < 0.25) {
      // a four-pointed twinkle
      ctx.fillRect(x - r * 2, y - 0.5, r * 4, 1)
      ctx.fillRect(x - 0.5, y - r * 2, 1, r * 4)
    }
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const t = toTexture(c)
  t.wrapS = THREE.RepeatWrapping
  return t
}

/** Text printed on the back cover: in sceneMath.ts, without three.js (T-0271). */
export { backText }

// ---------------------------------------------------------------------------
// Coloured and patterned page edges (#98)
// ---------------------------------------------------------------------------

/** pixels per metre of book: a motif of a few millimetres stays crisp */
const EDGE_PX_PER_M = 2400

/** A small seeded random, so a book's marble or scatter looks the same every time. */
function seeded(seed: string) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.45 : r
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x, y + r * 0.9)
  ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.35)
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9)
  ctx.fill()
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, centre: string) {
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5
    ctx.beginPath()
    ctx.ellipse(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.45, r * 0.3, a, 0, Math.PI * 2)
    ctx.fill()
  }
  const keep = ctx.fillStyle
  ctx.fillStyle = centre
  ctx.beginPath()
  ctx.arc(x, y, r * 0.22, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = keep
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number) {
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * 0.42, angle, 0, Math.PI * 2)
  ctx.fill()
}

function moon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, base: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  const keep = ctx.fillStyle
  ctx.fillStyle = base
  ctx.beginPath()
  ctx.arc(x + r * 0.45, y - r * 0.2, r * 0.85, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = keep
}

/** Paints a pattern over the whole canvas. `unit` is the motif spacing in pixels. */
function paintEdgePattern(ctx: CanvasRenderingContext2D, W: number, H: number, edges: PageEdges, rnd: () => number) {
  const [base, motif, third = motif] = edges.colors
  const unit = Math.max(8, 0.006 * EDGE_PX_PER_M)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)
  // a scatter of motifs on an offset grid, the odd ones in the third colour
  const grid = (draw: (x: number, y: number, i: number) => void, spacing = unit) => {
    let i = 0
    for (let row = 0, y = spacing / 2; y < H + spacing; y += spacing * 0.87, row++) {
      for (let x = (row % 2) * (spacing / 2); x < W + spacing; x += spacing) {
        ctx.fillStyle = i % 3 === 2 ? third : motif
        draw(x + (rnd() - 0.5) * spacing * 0.15, y + (rnd() - 0.5) * spacing * 0.15, i++)
      }
    }
  }
  switch (edges.pattern) {
    case 'sprayed': {
      // a soft second colour along the borders, like real sprayed edges
      ctx.globalAlpha = 0.35
      ctx.strokeStyle = motif
      ctx.lineWidth = Math.max(2, Math.min(W, H) * 0.12)
      ctx.strokeRect(0, 0, W, H)
      ctx.globalAlpha = 1
      break
    }
    case 'gradient': {
      const g = ctx.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, base)
      g.addColorStop(0.5, motif)
      g.addColorStop(1, third === motif ? base : third)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      break
    }
    case 'stripes': {
      ctx.save()
      ctx.translate(W / 2, H / 2)
      ctx.rotate(-Math.PI / 4)
      const d = Math.hypot(W, H)
      for (let i = 0, x = -d; x < d; x += unit, i++) {
        ctx.fillStyle = i % 2 ? motif : third
        if (i % 2 || third !== motif) ctx.fillRect(x, -d, unit / 2, 2 * d)
      }
      ctx.restore()
      break
    }
    case 'dots':
      grid((x, y) => {
        ctx.beginPath()
        ctx.arc(x, y, unit * 0.18, 0, Math.PI * 2)
        ctx.fill()
      })
      break
    case 'stars':
      grid((x, y) => star(ctx, x, y, unit * 0.3))
      break
    case 'hearts':
      grid((x, y) => heart(ctx, x, y, unit * 0.28))
      break
    case 'flowers':
      grid((x, y) => flower(ctx, x, y, unit * 0.42, third === motif ? base : third), unit * 1.2)
      break
    case 'leaves':
      grid((x, y) => leaf(ctx, x, y, unit * 0.32, rnd() * Math.PI))
      break
    case 'moons':
      grid((x, y) => moon(ctx, x, y, unit * 0.26, base), unit * 1.1)
      break
    case 'waves': {
      ctx.lineWidth = Math.max(1.5, unit * 0.12)
      for (let i = 0, y = unit / 2; y < H + unit; y += unit / 2, i++) {
        ctx.strokeStyle = i % 2 ? third : motif
        ctx.beginPath()
        for (let x = 0; x <= W; x += 2) ctx.lineTo(x, y + Math.sin((x / unit) * Math.PI * 2) * unit * 0.15)
        ctx.stroke()
      }
      break
    }
    case 'diamonds':
      grid((x, y) => {
        ctx.beginPath()
        ctx.moveTo(x, y - unit * 0.32)
        ctx.lineTo(x + unit * 0.22, y)
        ctx.lineTo(x, y + unit * 0.32)
        ctx.lineTo(x - unit * 0.22, y)
        ctx.closePath()
        ctx.fill()
      })
      break
    case 'marble': {
      for (let i = 0; i < 40; i++) {
        ctx.strokeStyle = i % 3 === 2 ? third : motif
        ctx.globalAlpha = 0.25 + rnd() * 0.5
        ctx.lineWidth = 0.6 + rnd() * unit * 0.25
        let x = rnd() * W
        let y = rnd() * H
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let s = 0; s < 30; s++) {
          x += (rnd() - 0.5) * unit
          y += (rnd() - 0.3) * unit
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      break
    }
  }
}

/** The page lines over the colour, so it still reads as a block of pages. */
function overlayPageLines(ctx: CanvasRenderingContext2D, W: number, H: number, vertical: boolean, rnd: () => number) {
  const n = vertical ? W : H
  for (let i = 0; i < n; i += 2) {
    ctx.fillStyle = `rgba(60, 45, 30, ${0.04 + rnd() * 0.08})`
    if (vertical) ctx.fillRect(i, 0, 1, H)
    else ctx.fillRect(0, i, W, 1)
  }
}

/**
 * A book's own page-edge textures: the fore edge (thickness × height) and
 * the top and bottom (width × thickness), sized to the book so motifs keep
 * their shape.
 */
export function paintEdges(edges: PageEdges, dims: BookDims, seed: string) {
  const px = (m: number) => Math.min(1024, Math.max(16, m * EDGE_PX_PER_M))
  const make = (W: number, H: number, vertical: boolean) => {
    // the top and bottom have the ribbon colours in the right quarter, like the shared paper
    const pages = Math.round(W)
    const c = canvas(vertical ? pages : pages / PAPER_U, H)
    const ctx = c.getContext('2d')!
    const rnd = seeded(`${seed}:${vertical}`)
    paintEdgePattern(ctx, pages, c.height, edges, rnd)
    overlayPageLines(ctx, pages, c.height, vertical, rnd)
    if (!vertical) paintRibbonStrip(ctx, c.width, c.height)
    return toTexture(c)
  }
  return { fore: make(px(dims.t), px(dims.h), true), topBottom: make(px(dims.w) * PAPER_U, px(dims.t), false) }
}

/**
 * The slim CD case next to a paper book she also listens to (BOOKS B, after the UX review): ONE
 * picture for the whole case, so it stays one draw. Left to right, as shares of the width:
 * - `SLIM_CD_ATLAS.cover`: a side of the case, clear glossy plastic over the cover insert (the
 *   book's colour, lighter), set in from a pale raised rim, with the lid's highlight streaks;
 * - `SLIM_CD_ATLAS.spine`: the thin spine she sees, like the audiobook cases: the printed paper
 *   strip in the book's colour behind clear plastic rails, "CD" at the top and the title running down;
 * - `SLIM_CD_ATLAS.plastic`: plain clear plastic, for the top, bottom and back edges.
 * No disc shows (Hanna, 1 Dec): only the case, its insert and its printed spine strip.
 */
export const SLIM_CD_ATLAS = { cover: [0, 0.7] as const, spine: [0.72, 0.94] as const, plastic: [0.96, 1] as const }

export function paintSlimCd(book: Book) {
  const W = 512
  const H = 256
  const c = canvas(W, H)
  const ctx = c.getContext('2d')!
  const x = (u: number) => Math.round(u * W)
  // plain plastic everywhere first
  ctx.fillStyle = PLASTIC
  ctx.fillRect(0, 0, W, H)
  // --- the side: insert behind clear plastic
  const [c0, c1] = SLIM_CD_ATLAS.cover
  const cw = x(c1) - x(c0)
  const rim = Math.round(H * 0.07)
  const insert = shade(book.color, 0.28)
  const ig = ctx.createLinearGradient(0, 0, cw, H)
  ig.addColorStop(0, shade(insert, 0.12))
  ig.addColorStop(1, shade(insert, -0.1))
  ctx.fillStyle = ig
  ctx.fillRect(x(c0) + rim, rim, cw - rim * 2, H - rim * 2)
  // the raised rim: a bright outer line and a hair of shadow inside
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'
  ctx.lineWidth = 3
  ctx.strokeRect(x(c0) + 2, 2, cw - 4, H - 4)
  ctx.strokeStyle = 'rgba(30, 40, 50, 0.35)'
  ctx.lineWidth = 2
  ctx.strokeRect(x(c0) + rim, rim, cw - rim * 2, H - rim * 2)
  // highlight streaks across the lid
  ctx.save()
  ctx.beginPath()
  ctx.rect(x(c0), 0, cw, H)
  ctx.clip()
  ctx.translate(x(c0) + cw / 2, H / 2)
  ctx.rotate(-Math.PI / 5)
  for (const [sx, sw, a] of [
    [-cw * 0.2, cw * 0.16, 0.45],
    [cw * 0.05, cw * 0.05, 0.3],
  ] as const) {
    const g = ctx.createLinearGradient(sx, 0, sx + sw, 0)
    g.addColorStop(0, 'rgba(255, 255, 255, 0)')
    g.addColorStop(0.5, `rgba(255, 255, 255, ${a})`)
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.fillRect(sx, -H * 2, sw, H * 4)
  }
  ctx.restore()
  // --- the spine (Hanna, 1 Dec): the printed paper strip in the book's colour behind clear
  // plastic rails, "CD" at the top and the title running down
  const [s0, s1] = SLIM_CD_ATLAS.spine
  const sw = x(s1) - x(s0)
  ctx.save()
  ctx.translate(x(s0), 0)
  ctx.fillStyle = '#dce6ec'
  ctx.fillRect(0, 0, sw, H)
  const hinge = Math.round(sw * 0.11)
  const ink = inkFor(book.color)
  ctx.fillStyle = book.color
  ctx.fillRect(hinge, Math.round(H * 0.02), sw - hinge * 2, H - Math.round(H * 0.04))
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
  ctx.fillRect(Math.round(hinge * 0.35), 0, 1, H)
  ctx.fillRect(sw - Math.round(hinge * 0.35) - 1, 0, 1, H)
  ctx.fillStyle = 'rgba(40, 55, 70, 0.28)'
  ctx.fillRect(hinge, 0, 1, H)
  ctx.fillRect(sw - hinge - 1, 0, 1, H)
  ctx.fillStyle = ink
  ctx.font = `900 ${Math.round(Math.min((sw - hinge * 2) * 0.78, H * 0.1))}px ${SANS}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('CD', sw / 2, H * 0.19)
  ctx.translate(sw / 2, H * 0.26)
  ctx.rotate(Math.PI / 2)
  ctx.textAlign = 'left'
  const room = H * 0.7
  let size = Math.round((sw - hinge * 2) * 0.62)
  ctx.font = `600 ${size}px ${SERIF}`
  while (size > 8 && ctx.measureText(book.title).width > room) {
    size--
    ctx.font = `600 ${size}px ${SERIF}`
  }
  ctx.fillText(book.title, 0, 0, room)
  ctx.restore()
  return toTexture(c)
}
