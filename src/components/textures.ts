import * as THREE from 'three'
import type { Book } from '#/lib/library'
import type { Wallpaper, Wood } from '#/lib/room'
import { hasMedal, timesRead } from '#/lib/library'
import type { BookDims } from '#/lib/shelfLayout'
import { formatDuration, listenOnly } from '#/lib/listening'
import type { PageEdges } from '#/lib/edges'
import { pictureScale } from '#/lib/roomPictures'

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

function parseHex(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function shade(hex: string, amount: number) {
  const [r, g, b] = parseHex(hex)
  const f = (v: number) =>
    Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount))
      .toString(16)
      .padStart(2, '0')
  return `#${f(r)}${f(g)}${f(b)}`
}

const DARK_INK = '#1d1a16'
const LIGHT_INK = '#f6efe1'

function relativeLuminance(hex: string) {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The WCAG contrast ratio of two colours (1–21). */
export function contrastRatio(a: string, b: string) {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/**
 * Dark or light text, whichever reads on `bg`: white on dark and dark on light
 * by brightness (#180), switching to the other ink only where the first would
 * read below 3:1 and the other reads better (T-0019, chosen spine colours).
 */
export function inkFor(bg: string) {
  const [r, g, b] = parseHex(bg)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  const ink = lum > 0.6 ? DARK_INK : LIGHT_INK
  const other = ink === DARK_INK ? LIGHT_INK : DARK_INK
  const mine = contrastRatio(ink, bg)
  return mine < 3 && contrastRatio(other, bg) > mine ? other : ink
}

function accentFor(bg: string) {
  const [r, g, b] = parseHex(bg)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return lum > 0.6 ? '#6b4b1f' : '#d8b66a'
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
) {
  let size = start
  do {
    ctx.font = `${weight} ${size}px ${SERIF}`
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
  return typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 720px), (pointer: coarse)').matches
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

export function paintSpine(book: Book, dims: BookDims, sleep = false) {
  // spines stay sharp on phones too: painting them at half the sharpness made the titles blurry (T-0003)
  const H = Math.min(1024, Math.round(dims.h * PX_PER_UNIT * 1.3))
  const W = Math.max(40, Math.round((H * dims.t) / dims.h))
  const c = canvas(W, H)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  const bg = book.color
  // every book is a hardcover on the shelf, with gold bands and plain lettering
  const { ink, bands: accent } = spineColours(bg)

  // rounded-spine shading: darker at the edges, a highlight just off-centre
  const grad = ctx.createLinearGradient(0, 0, W, 0)
  grad.addColorStop(0, shade(bg, -0.35))
  grad.addColorStop(0.35, shade(bg, 0.08))
  grad.addColorStop(0.5, bg)
  grad.addColorStop(1, shade(bg, -0.4))
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  // decorative bands (a finished book's medal takes the place of the bottom pair)
  const read = hasMedal(book)
  ctx.fillStyle = accent
  for (const y of read ? [H * 0.05] : [H * 0.05, H * 0.9]) {
    ctx.fillRect(0, y, W, Math.max(2, H * 0.006))
    ctx.fillRect(0, y + H * 0.014, W, Math.max(1, H * 0.003))
  }

  // a small language tag above the top bands, read across the spine
  if (book.language) {
    const code = book.language.toUpperCase()
    ctx.save()
    ctx.font = `600 ${Math.round(Math.min(W * 0.36, H * 0.03))}px ${SANS}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = ink
    ctx.globalAlpha = 0.8
    ctx.fillText(code, W / 2, H * 0.028)
    ctx.restore()
  }

  // a sleep read: a small crescent moon under the top bands, above the title
  if (sleep) paintMoon(ctx, W / 2, H * 0.085, Math.min(W * 0.26, H * 0.016))

  // text runs top-to-bottom (English convention); on a sleep read it starts below the moon
  const textStart = sleep ? H * 0.115 : H * 0.1
  ctx.save()
  ctx.translate(W / 2, 0)
  ctx.rotate(Math.PI / 2)
  ctx.fillStyle = ink
  ctx.textBaseline = 'middle'
  const maxFont = W * 0.5
  // on finished books the text stops short of the medal and its ribbon
  const textEnd = read ? H * (1 - medalLayout(dims).top / dims.h) - H * 0.02 : H * 0.87
  const authorSpace = Math.min(H * 0.22, (textEnd - textStart) * 0.3)
  const titleSpace = Math.min(H * 0.56, textEnd - textStart - authorSpace - H * 0.03)
  const titleSize = fitFont(ctx, book.title, titleSpace, Math.round(maxFont), 10)
  ctx.font = `600 ${titleSize}px ${SERIF}`
  ctx.textAlign = 'left'
  ctx.fillText(ellipsize(ctx, book.title, titleSpace), textStart, 0)

  const author = (book.authors[0]?.split(' ').slice(-1)[0] ?? '').toUpperCase()
  if (author) {
    const authorSize = fitFont(ctx, author, authorSpace, Math.round(Math.min(maxFont * 0.7, titleSize)), 8, '400')
    ctx.font = `400 ${authorSize}px ${SERIF}`
    ctx.textAlign = 'right'
    ctx.globalAlpha = 0.85
    ctx.fillText(ellipsize(ctx, author, authorSpace), textEnd, 0)
  }
  ctx.restore()

  grain(ctx, W, H, 0.05)
  paintWear(ctx, W, H, book)
  if (read) paintMedalRibbon(ctx, W, H, dims)
  return bookTexture(c)
}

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

/**
 * A little wear, the same every time for a book: rubbed ends on every spine,
 * and a few scuffs, more the more often she read it.
 */
function paintWear(ctx: CanvasRenderingContext2D, W: number, H: number, book: Book) {
  const rnd = seeded(`wear:${book.id}`)
  const reads = timesRead(book)
  ctx.save()
  // rubbed top and bottom: paler towards the ends
  for (const [y0, y1] of [
    [0, H * 0.018],
    [H, H * 0.982],
  ]) {
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    g.addColorStop(0, 'rgba(255, 248, 235, 0.32)')
    g.addColorStop(1, 'rgba(255, 248, 235, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0))
  }
  // a few small scuffs
  for (let i = 0; i < 4 + reads * 2; i++) {
    ctx.fillStyle = `rgba(255, 248, 235, ${0.05 + rnd() * 0.07})`
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * W * 0.08, 1 + rnd() * H * 0.004)
  }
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

export function paintBack(book: Book, dims: BookDims) {
  const W = 640
  const H = Math.round((W * dims.h) / dims.w)
  // on a phone a smaller picture, drawn with the same layout: quicker to paint when a book is taken out
  const px = onPhone() ? PHONE_COVER_SCALE : 1
  const c = canvas(W * px, H * px)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.scale(px, px)
  const bg = book.color
  const ink = inkFor(bg)
  const accent = accentFor(bg)

  const grad = ctx.createLinearGradient(0, 0, W, H)
  grad.addColorStop(0, shade(bg, 0.06))
  grad.addColorStop(1, shade(bg, -0.18))
  ctx.fillStyle = grad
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

  const length = listenOnly(book) && book.minutes ? formatDuration(book.minutes) : book.pages ? `${book.pages} pages` : null
  if (length) {
    ctx.fillStyle = ink
    ctx.globalAlpha = 0.7
    ctx.textAlign = 'left'
    ctx.font = `400 18px ${SERIF}`
    ctx.fillText(length, pad, barcodeTop + bh - 24)
    ctx.globalAlpha = 1
  }

  grain(ctx, W, H, 0.04)
  return bookTexture(c)
}

/** Used when Open Library has no cover for the book. */
export function paintFallbackCover(book: Book, dims: BookDims) {
  const W = 640
  const H = Math.round((W * dims.h) / dims.w)
  // on a phone a smaller picture, drawn with the same layout: quicker to paint when a book is taken out
  const px = onPhone() ? PHONE_COVER_SCALE : 1
  const c = canvas(W * px, H * px)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.scale(px, px)
  const bg = book.color
  const ink = inkFor(bg)
  const accent = accentFor(bg)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = accent
  ctx.lineWidth = 4
  ctx.strokeRect(36, 36, W - 72, H - 72)
  ctx.lineWidth = 1.5
  ctx.strokeRect(48, 48, W - 96, H - 96)

  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.font = `700 56px ${SERIF}`
  const lines = wrapLines(ctx, book.title, W - 160, 4)
  lines.forEach((l, i) => ctx.fillText(l, W / 2, H * 0.28 + i * 66))
  ctx.fillStyle = accent
  ctx.fillRect(W / 2 - 50, H * 0.28 + lines.length * 66 + 20, 100, 3)
  ctx.fillStyle = ink
  ctx.font = `italic 400 30px ${SERIF}`
  ctx.fillText(ellipsize(ctx, authorLine(book), W - 160), W / 2, H * 0.78)
  grain(ctx, W, H, 0.05)
  return bookTexture(c)
}

function paintPages(vertical: boolean) {
  const W = vertical ? 256 : 64
  const H = vertical ? 64 : 256
  const c = canvas(W, H)
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#efe6d2'
  ctx.fillRect(0, 0, W, H)
  const n = vertical ? W : H
  for (let i = 0; i < n; i += 2) {
    ctx.fillStyle = `rgba(120, 100, 70, ${0.05 + Math.random() * 0.12})`
    if (vertical) ctx.fillRect(i, 0, 1, H)
    else ctx.fillRect(0, i, W, 1)
  }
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

let pagesCache: { fore: THREE.Texture; topBottom: THREE.Texture } | null = null
/** Page-edge textures are shared by every book. */
export function pageTextures() {
  if (!pagesCache) pagesCache = { fore: paintPages(true), topBottom: paintPages(false) }
  return pagesCache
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

/** Warm dark walnut, for the bookcase. */
const WALNUT: OakPalette = {
  base: ['#6b4630', '#61402b', '#734c34', '#5a3a26', '#684530'],
  late: '42, 24, 14',
  early: '138, 96, 64',
  pores: '34, 20, 11',
  flecks: '156, 112, 78',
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

/** Honey oak floorboards: one tile holds 4 boards with staggered end joints. */
export const FLOOR_TILE_METRES = 0.8

export function floorTexture() {
  const W = 2048
  const H = 1024
  const boards = 4
  const { c, ctx } = roomCanvas(W, H)
  paintOak(ctx, W, H, HONEY_OAK)

  const bh = H / boards
  for (let b = 0; b < boards; b++) {
    const y = b * bh
    // each board a slightly different shade
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255, 245, 225' : '60, 40, 20'}, ${0.04 + Math.random() * 0.06})`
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

/** Text printed on the back cover: the blurb, or a short placeholder when there is none. */
export function backText(book: Book) {
  return (
    book.description?.trim() ||
    `A book on Hanna's reading list${book.year ? `, first published in ${book.year}` : ''}.`
  )
}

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
    const c = canvas(W, H)
    const ctx = c.getContext('2d')!
    const rnd = seeded(`${seed}:${vertical}`)
    paintEdgePattern(ctx, c.width, c.height, edges, rnd)
    overlayPageLines(ctx, c.width, c.height, vertical, rnd)
    return toTexture(c)
  }
  return { fore: make(px(dims.t), px(dims.h), true), topBottom: make(px(dims.w), px(dims.t), false) }
}
