import type { Book } from './library'
import { allFinishes } from './stats'
import { bookPages } from './personalRecords'
import { drawCover, fitText, loadImage, roundRect, wrapText } from './shareImage'
import type { Rect } from './shareImage'
import { dominantColour, parseHex, rainbowLayout, rainbowOrder } from './rainbowPoster'
import type { Rgb } from './rainbowPoster'

/**
 * The year poster (Hanna, 29 November 2026): the year story's last slide, for this year so far or
 * any past year, shareable with the phone's own share menu or saved as a picture. Phone-sized
 * portrait: the year, the number of books and pages, her best book of the year big at the top,
 * and every finished cover in a neat pastel grid in reading order. Drawn, nothing stored.
 */

export const POSTER = { w: 1080, h: 1920, pad: 56 }
/** the covers-only style is landscape, so the year fits on one row (Hanna, 2 December) */
export const POSTER_WIDE = { w: 1920, h: 1080, pad: 72 }
const PASTELS = ['#e3d4f7', '#f9d3e0', '#cdeedd', '#cfe3f7', '#fde0c8', '#fbefb6']
const BG = '#f6f0fc'
const INK = '#3b2d4f'
const SOFT = '#7a6a92'
const SERIF = 'Georgia, "Times New Roman", serif'

export interface PosterData {
  year: number
  /** the finished books in reading order, each once */
  books: Book[]
  pages: number
  best?: Book
}

/** The books finished in `year`, in the order she finished them, each once (its first finish that year). */
export function posterData(all: Book[], year: number): PosterData {
  const first = new Map<string, { book: Book; day: string }>()
  for (const f of allFinishes(all)) {
    if (!f.day?.startsWith(`${year}-`)) continue
    const had = first.get(f.book.id)
    if (!had || f.day < had.day) first.set(f.book.id, { book: f.book, day: f.day })
  }
  const books = [...first.values()].sort((a, b) => a.day.localeCompare(b.day) || a.book.id.localeCompare(b.book.id)).map((x) => x.book)
  const pages = books.reduce((s, b) => s + bookPages(b), 0)
  // the best book: the highest rated, then the one finished last of those
  const best = [...books].reverse().sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0]
  return { year, books, pages, ...(best && { best }) }
}

/** The grid for `count` covers in a box: the most columns that still fill it, covers 2:3. */
export function posterGrid(count: number, box: Rect): { cols: number; cell: { w: number; h: number }; gap: number } {
  const gap = 12
  for (let cols = 3; cols <= 14; cols++) {
    const w = (box.w - gap * (cols - 1)) / cols
    const h = w * 1.5
    const rows = Math.ceil(count / cols)
    if (rows * h + (rows - 1) * gap <= box.h) return { cols, cell: { w, h }, gap }
  }
  const cols = 14
  const w = (box.w - gap * (cols - 1)) / cols
  return { cols, cell: { w, h: w * 1.5 }, gap }
}

/**
 * The poster styles: the cover grid with highlights, or covers only, forming the year (Hanna,
 * 29 November); and the rainbow, covers in rings round a colour wheel (Hanna, 24 December, T-0257).
 */
export type PosterStyle = 'grid' | 'digits' | 'rainbow'

/** Each digit drawn on 5 columns × 7 rows; a 1 is a cover. */
const DIGITS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
}

export interface DigitLayout {
  cols: number
  rows: number
  /** the cover spots in reading order (row by row), as grid cells */
  slots: { col: number; row: number }[]
}

/**
 * The year as cover spots, on one row ("2026"; Hanna, 2 December), each digit 5×7 cells, one
 * cell between digits. Made finer (each cell split 2×2, then 3×3) while there
 * are more books than spots, so every cover fits; with few books the covers repeat.
 */
export function digitLayout(year: number, count: number): DigitLayout {
  const lines = [String(year)]
  const width = Math.max(...lines.map((l) => l.length)) * 6 - 1
  let out: DigitLayout = { cols: 0, rows: 0, slots: [] }
  for (let s = 1; s <= 3; s++) {
    const cols = width * s
    const rows = (lines.length * 8 - 1) * s
    const slots: { col: number; row: number }[] = []
    for (let row = 0; row < rows; row++) {
      const l = lines[Math.floor(row / (8 * s))]
      const r = Math.floor((row % (8 * s)) / s)
      if (r >= 7) continue
      const offset = ((width - (l.length * 6 - 1)) / 2) * s
      for (let col = 0; col < cols; col++) {
        if (col < offset) continue
        const c = Math.floor((col - offset) / s)
        if (c % 6 === 5) continue
        if (DIGITS[l[Math.floor(c / 6)]]?.[r][c % 6] === '1') slots.push({ col, row })
      }
    }
    out = { cols, rows, slots }
    if (slots.length >= count) break
  }
  return out
}

export async function renderYearPoster(d: PosterData, style: PosterStyle = 'grid'): Promise<Blob> {
  const { w: W, h: H, pad } = style === 'digits' ? POSTER_WIDE : POSTER
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)
  if (style === 'digits') {
    await drawDigits(ctx, d)
    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the poster'))), 'image/png'))
  }
  if (style === 'rainbow') {
    await drawRainbow(ctx, d)
    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the poster'))), 'image/png'))
  }
  // soft pastel dots in the corners
  PASTELS.forEach((col, i) => {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc((i % 2 ? W : 0) + (i % 2 ? -60 : 60), 80 + i * 330, 70, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.textAlign = 'center'
  ctx.fillStyle = INK
  ctx.font = `700 96px ${SERIF}`
  ctx.fillText(String(d.year), W / 2, 150)
  ctx.font = `40px ${SERIF}`
  ctx.fillStyle = SOFT
  const pages = d.pages.toLocaleString('en-GB')
  ctx.fillText(`${d.books.length} ${d.books.length === 1 ? 'book' : 'books'} · ${pages} pages`, W / 2, 210)

  const images = await Promise.all(d.books.map((b) => (b.coverUrl ? loadImage(b.coverUrl) : Promise.resolve(null))))
  const cover = (b: Book, r: Rect, i: number) => {
    ctx.save()
    roundRect(ctx, r, Math.min(14, r.w / 8))
    ctx.clip()
    ctx.fillStyle = b.color || PASTELS[i % PASTELS.length]
    ctx.fillRect(r.x, r.y, r.w, r.h)
    const img = images[d.books.indexOf(b)]
    if (img) drawCover(ctx, img, r)
    else if (r.w > 60) {
      ctx.fillStyle = '#fff'
      ctx.font = `600 ${Math.round(r.w / 7)}px ${SERIF}`
      wrapText(ctx, b.title, r.w - 12, 4).forEach((l, n) => ctx.fillText(l, r.x + r.w / 2, r.y + r.h * 0.35 + n * (r.w / 6)))
    }
    ctx.restore()
  }

  let top = 260
  if (d.best) {
    // the best book of the year, big, on a lilac card
    const bw = 300
    const bh = 450
    const card = { x: pad, y: top, w: W - pad * 2, h: bh + 150 }
    roundRect(ctx, card, 28)
    ctx.fillStyle = '#e8dcf8'
    ctx.fill()
    cover(d.best, { x: (W - bw) / 2, y: top + 70, w: bw, h: bh }, 0)
    ctx.fillStyle = INK
    ctx.font = `600 36px ${SERIF}`
    ctx.fillText('🏆 Best book of the year', W / 2, top + 52)
    ctx.font = `italic 32px ${SERIF}`
    ctx.fillText(fitText(ctx, d.best.title, card.w - 40), W / 2, top + bh + 115)
    top += card.h + 36
  }

  // every cover, in reading order
  const box = { x: pad, y: top, w: W - pad * 2, h: H - top - 110 }
  if (d.books.length) {
    const g = posterGrid(d.books.length, box)
    const rows = Math.ceil(d.books.length / g.cols)
    d.books.forEach((b, i) => {
      const row = Math.floor(i / g.cols)
      const inRow = row === rows - 1 ? d.books.length - row * g.cols : g.cols
      const rowW = inRow * g.cell.w + (inRow - 1) * g.gap
      const col = i - row * g.cols
      const x = box.x + (box.w - rowW) / 2 + col * (g.cell.w + g.gap)
      const y = box.y + row * (g.cell.h + g.gap)
      // a pastel frame behind each cover
      roundRect(ctx, { x: x - 4, y: y - 4, w: g.cell.w + 8, h: g.cell.h + 8 }, Math.min(16, g.cell.w / 7))
      ctx.fillStyle = PASTELS[i % PASTELS.length]
      ctx.fill()
      cover(b, { x, y, w: g.cell.w, h: g.cell.h }, i)
    })
  } else {
    ctx.fillStyle = SOFT
    ctx.font = `36px ${SERIF}`
    ctx.fillText('Your covers fill this page as you finish books.', W / 2, top + 80)
  }

  ctx.fillStyle = SOFT
  ctx.font = `28px ${SERIF}`
  ctx.fillText("Hanna's Reading List", W / 2, H - 50)
  ctx.textAlign = 'left'
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the poster'))), 'image/png'))
}

/** Covers only: small covers forming the year's digits on the pastel background, nothing else. */
async function drawDigits(ctx: CanvasRenderingContext2D, d: PosterData) {
  const { w: W, h: H, pad } = POSTER_WIDE
  ctx.globalAlpha = 0.6
  PASTELS.forEach((col, i) => {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(140 + i * 330, i % 2 ? H - 60 : 60, 70, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.globalAlpha = 1
  const lay = digitLayout(d.year, d.books.length)
  const gap = lay.cols > 30 ? 4 : 8
  // covers 2:3, as big as fits
  const cw = Math.min((W - pad * 2 - gap * (lay.cols - 1)) / lay.cols, (H - pad * 2 - gap * (lay.rows - 1)) / lay.rows / 1.5)
  const ch = cw * 1.5
  const x0 = (W - (lay.cols * cw + (lay.cols - 1) * gap)) / 2
  const y0 = (H - (lay.rows * ch + (lay.rows - 1) * gap)) / 2
  const images = await Promise.all(d.books.map((b) => (b.coverUrl ? loadImage(b.coverUrl) : Promise.resolve(null))))
  lay.slots.forEach((s, i) => {
    const r = { x: x0 + s.col * (cw + gap), y: y0 + s.row * (ch + gap), w: cw, h: ch }
    // in reading order; with fewer books than spots the covers repeat, with none it's pastel tiles
    const n = d.books.length ? i % d.books.length : -1
    ctx.save()
    roundRect(ctx, r, Math.min(10, cw / 6))
    ctx.clip()
    ctx.fillStyle = (n >= 0 && d.books[n].color) || PASTELS[i % PASTELS.length]
    ctx.fillRect(r.x, r.y, r.w, r.h)
    const img = n >= 0 ? images[n] : null
    if (img) drawCover(ctx, img, r)
    ctx.restore()
  })
}

/** A cover picture's colour, read from a tiny copy of it; null when the picture can't be read. */
function pictureColour(img: HTMLImageElement): Rgb | null {
  try {
    const c = document.createElement('canvas')
    c.width = 24
    c.height = 24
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, 24, 24)
    return dominantColour(ctx.getImageData(0, 0, 24, 24).data)
  } catch {
    return null
  }
}

/**
 * The rainbow (T-0257): every cover of the year in rings round a colour wheel, red at the top going
 * round to purple, the greys, black and white round the year in the middle. Portrait, like the grid.
 */
async function drawRainbow(ctx: CanvasRenderingContext2D, d: PosterData) {
  const { w: W, h: H, pad } = POSTER
  const centre = { x: W / 2, y: H / 2 + 20 }
  const outer = W / 2 - pad
  const inner = 130
  // a soft colour wheel behind the covers
  if ('createConicGradient' in ctx) {
    const g = ctx.createConicGradient(-Math.PI / 2, centre.x, centre.y)
    ;['#f6b3b3', '#f9cfa6', '#f7ec9f', '#bfe6b4', '#b3d4f3', '#d2bdf1', '#f6b3b3'].forEach((col, i, all) => g.addColorStop(i / (all.length - 1), col))
    ctx.globalAlpha = 0.55
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(centre.x, centre.y, outer + 24, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  ctx.fillStyle = BG
  ctx.beginPath()
  ctx.arc(centre.x, centre.y, inner - 8, 0, Math.PI * 2)
  ctx.fill()

  ctx.textAlign = 'center'
  ctx.fillStyle = SOFT
  ctx.font = `40px ${SERIF}`
  const pages = d.pages.toLocaleString('en-GB')
  ctx.fillText(`${d.books.length} ${d.books.length === 1 ? 'book' : 'books'} · ${pages} pages`, W / 2, 170)
  ctx.font = `italic 34px ${SERIF}`
  ctx.fillText('My year in colour', W / 2, 225)
  ctx.fillStyle = INK
  ctx.font = `700 76px ${SERIF}`
  ctx.textBaseline = 'middle'
  ctx.fillText(String(d.year), centre.x, centre.y + 4)
  ctx.textBaseline = 'alphabetic'

  const images = await Promise.all(d.books.map((b) => (b.coverUrl ? loadImage(b.coverUrl) : Promise.resolve(null))))
  const colours = d.books.map((b, i) => (images[i] && pictureColour(images[i])) || parseHex(b.color))
  if (d.books.length === 0) {
    ctx.fillStyle = SOFT
    ctx.font = `36px ${SERIF}`
    ctx.fillText('Your covers fill the wheel as you finish books.', W / 2, centre.y + outer + 90)
  }
  const lay = rainbowLayout(rainbowOrder(colours), centre, inner, outer)
  const cw = lay.w
  const ch = cw * 1.5
  for (const s of lay.slots) {
    const b = d.books[s.index]
    const r = { x: -cw / 2, y: -ch / 2, w: cw, h: ch }
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(s.angle)
    roundRect(ctx, r, Math.min(12, cw / 7))
    ctx.clip()
    ctx.fillStyle = b.color || PASTELS[s.index % PASTELS.length]
    ctx.fillRect(r.x, r.y, r.w, r.h)
    const img = images[s.index]
    if (img) drawCover(ctx, img, r)
    ctx.restore()
  }

  ctx.fillStyle = SOFT
  ctx.font = `28px ${SERIF}`
  ctx.fillText("Hanna's Reading List", W / 2, H - 50)
  ctx.textAlign = 'left'
}
