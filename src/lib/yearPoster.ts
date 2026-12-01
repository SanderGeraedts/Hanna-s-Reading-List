import type { Book } from './library'
import { allFinishes } from './stats'
import { bookPages } from './personalRecords'
import { drawCover, fitText, loadImage, roundRect, wrapText } from './shareImage'
import type { Rect } from './shareImage'

/**
 * The year poster (Hanna, 29 November 2026): the year story's last slide, for this year so far or
 * any past year, shareable with the phone's own share menu or saved as a picture. Phone-sized
 * portrait: the year, the number of books and pages, her best book of the year big at the top,
 * and every finished cover in a neat pastel grid in reading order. Drawn, nothing stored.
 */

export const POSTER = { w: 1080, h: 1920, pad: 56 }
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

export async function renderYearPoster(d: PosterData): Promise<Blob> {
  const { w: W, h: H, pad } = POSTER
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)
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
