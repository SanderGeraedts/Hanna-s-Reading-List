import type { Book } from './library'
import { FORMAT_LABELS, formatsOf } from './library'
import { formatDuration, listenOnly, listenText } from './listening'
import { bookPages } from './personalRecords'
import { journalDate, journalFileName, journalPages, readWording } from './readingJournal'
import type { JournalEntry, JournalNumbers, JournalPage, JournalSeries } from './readingJournal'
import { jpegPagesToPdf } from './journalPdf'
import type { JpegPage } from './journalPdf'
import { posterGrid } from './yearPoster'
import { coverFelt, tileBook, tileGrid, tilesInMask } from './journalCover'
import { drawCover, fitText, isLight, loadImage, roundRect, wrapText } from './shareImage'
import type { Rect } from './shareImage'

/**
 * Draws the reading journal's pages on a canvas, felt like the Night page: soft felt colours with
 * a speckle of fibres, stitched edges, each book's page in its own cover colour. A page is
 * 1240 × 1754 (A4 at 150 dpi). Covers load the way the year poster loads them; a cover that
 * doesn't load becomes a felt book in the book's colour with its title stitched on.
 */

const W = 1240
const H = 1754
const SERIF = 'Georgia, "Times New Roman", serif'
const CREAM = '#fbf3e4'
const INK = '#3b2d4f'
const NIGHT = '#1c2a5e'
const FELT = ['#e3d4f7', '#f9d3e0', '#cdeedd', '#cfe3f7', '#fde0c8', '#fbefb6']

function rgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** `a` mixed with `b`: t = 0 is a, 1 is b. */
export function mix(a: string, b: string, t: number): string {
  const x = rgb(a) ?? rgb(b)!
  const y = rgb(b)!
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

/** The felt colour of a book's page: its cover colour, softened towards cream. */
export const pageFelt = (b: Book, i = 0) => mix(rgb(b.color ?? '') ? b.color : FELT[i % FELT.length], CREAM, 0.62)

/** A small seeded random, so the felt looks the same every time. */
function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

/** Felt: the colour, then fibres in lighter and darker flecks (`light`: a number sets how light the light flecks are). */
function feltBackground(ctx: CanvasRenderingContext2D, color: string, night: boolean | number = false) {
  const light = typeof night === 'number' ? night : night ? 0.05 : 0.35
  ctx.fillStyle = color
  ctx.fillRect(0, 0, W, H)
  const r = rng(night === true ? 7 : 11)
  for (let i = 0; i < 2600; i++) {
    const x = r() * W
    const y = r() * H
    const a = r() * Math.PI
    const len = 5 + r() * 9
    ctx.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${light})` : typeof night === 'number' ? 'rgba(0,0,0,0.09)' : 'rgba(0,0,0,0.045)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len)
    ctx.stroke()
  }
}

/** Stitches (a dashed line) round a rounded rectangle. */
function stitch(ctx: CanvasRenderingContext2D, r: Rect, radius: number, color: string, width = 4) {
  ctx.save()
  ctx.setLineDash([width * 2.6, width * 2])
  ctx.lineCap = 'round'
  ctx.lineWidth = width
  ctx.strokeStyle = color
  roundRect(ctx, r, radius)
  ctx.stroke()
  ctx.restore()
}

/** A page's stitched edge: inset from the page edge. */
function pageStitch(ctx: CanvasRenderingContext2D, color: string) {
  stitch(ctx, { x: 46, y: 46, w: W - 92, h: H - 92 }, 36, color)
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? inner : outer
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad)
  }
  ctx.closePath()
}

/** Five stars, whole and half ones filled. Returns the width used. */
function stars(ctx: CanvasRenderingContext2D, rating: number, x: number, y: number, size: number, fill: string, empty: string) {
  for (let i = 0; i < 5; i++) {
    const cx = x + size / 2 + i * (size + 8)
    const cy = y + size / 2
    ctx.save()
    star(ctx, cx, cy, size / 2, size / 4.2)
    ctx.fillStyle = empty
    ctx.fill()
    ctx.clip()
    const have = Math.max(0, Math.min(1, rating - i))
    ctx.fillStyle = fill
    ctx.fillRect(cx - size / 2, cy - size / 2, size * have, size)
    ctx.restore()
  }
  return 5 * size + 4 * 8
}

/** Cover or, failing that, a felt book in the book's colour with its title stitched on. */
function drawBookCover(ctx: CanvasRenderingContext2D, b: Book, img: HTMLImageElement | null, r: Rect, i = 0) {
  const base = rgb(b.color ?? '') ? b.color : FELT[i % FELT.length]
  const rad = Math.min(18, r.w / 9)
  ctx.save()
  ctx.shadowColor = 'rgba(40,25,60,0.3)'
  ctx.shadowBlur = Math.max(6, r.w / 14)
  ctx.shadowOffsetY = Math.max(3, r.w / 40)
  roundRect(ctx, r, rad)
  ctx.fillStyle = base
  ctx.fill()
  ctx.restore()
  ctx.save()
  roundRect(ctx, r, rad)
  ctx.clip()
  if (img) {
    drawCover(ctx, img, r)
  } else {
    const dark = !isLight(base)
    const ink = dark ? '#fff7ea' : '#4a3b5c'
    if (r.w > 70) {
      const size = Math.max(12, Math.round(r.w / 8.5))
      ctx.fillStyle = ink
      ctx.font = `700 ${size}px ${SERIF}`
      ctx.textAlign = 'center'
      const lines = wrapText(ctx, b.title, r.w - r.w * 0.22, 6)
      const lead = size * 1.35
      const top = r.y + r.h / 2 - ((lines.length - 1) * lead) / 2
      // the title, stitched: dashed outline over the letters
      ctx.lineWidth = Math.max(1, size / 14)
      ctx.setLineDash([size / 5, size / 6])
      ctx.strokeStyle = dark ? 'rgba(255,247,234,0.9)' : 'rgba(74,59,92,0.9)'
      ctx.fillStyle = dark ? 'rgba(255,247,234,0.18)' : 'rgba(74,59,92,0.14)'
      lines.forEach((l, n) => {
        ctx.fillText(l, r.x + r.w / 2, top + n * lead)
        ctx.strokeText(l, r.x + r.w / 2, top + n * lead)
      })
      ctx.setLineDash([])
      ctx.textAlign = 'left'
    }
  }
  ctx.restore()
  if (!img) stitch(ctx, { x: r.x + r.w * 0.06, y: r.y + r.w * 0.06, w: r.w * 0.88, h: r.h - r.w * 0.12 }, rad / 1.5, rgb(base) && isLight(base) ? 'rgba(74,59,92,0.55)' : 'rgba(255,247,234,0.7)', Math.max(1.5, r.w / 90))
}

function center(ctx: CanvasRenderingContext2D, text: string, y: number, font: string, color: string, max = W - 200) {
  ctx.font = font
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.fillText(fitText(ctx, text, max), W / 2, y)
  ctx.textAlign = 'left'
}

/** The cover's year digits: chunky lining figures (Georgia's numbers rise and fall), a little taller than they are drawn. */
const DIGIT_FONT = (size: number) => `900 ${size}px "Arial Black", "Segoe UI Black", "Helvetica Neue", Arial, sans-serif`
const DIGIT_STRETCH = 1.25

/**
 * The felt cover (Hanna, 17 Dec 2026): no title, only the year, its digits a mosaic of small
 * tiles of that year's covers (repeating when there are few; a book without a cover, or whose
 * cover doesn't load, a felt tile in its colour), each digit a cream felt patch with stitches round
 * the mosaic, on felt in a calm colour picked from the year's books.
 */
function drawJournalCover(ctx: CanvasRenderingContext2D, year: number, books: Book[], images: Map<string, HTMLImageElement | null>, felt: string) {
  feltBackground(ctx, felt, 0.13)
  pageStitch(ctx, mix(felt, '#fff7ea', 0.6))
  const text = String(year)
  const rows = text.length === 4 ? [text.slice(0, 2), text.slice(2)] : [text]
  // fit the digits: rows across, a gap between digits, room for the patch round them
  ctx.font = DIGIT_FONT(100)
  const gapEm = 0.14
  const rowEm = Math.max(...rows.map((r) => [...r].reduce((w, ch) => w + ctx.measureText(ch).width / 100, 0) + gapEm * (r.length - 1)))
  const capEm = ctx.measureText('0').actualBoundingBoxAscent / 100 || 0.72
  const rowGapEm = 0.3
  const size = Math.min((W - 300) / (rowEm + 0.16), (H - 420) / (rows.length * capEm * DIGIT_STRETCH + (rows.length - 1) * rowGapEm))
  ctx.font = DIGIT_FONT(size)
  const rowH = capEm * size * DIGIT_STRETCH
  const top = (H - (rows.length * rowH + (rows.length - 1) * rowGapEm * size)) / 2
  const glyphs: { ch: string; x: number; y: number }[] = []
  rows.forEach((r, ri) => {
    const widths = [...r].map((ch) => ctx.measureText(ch).width)
    let x = (W - (widths.reduce((a, b) => a + b, 0) + gapEm * size * (r.length - 1))) / 2
    const y = top + rowH + ri * (rowH + rowGapEm * size)
    ;[...r].forEach((ch, i) => {
      glyphs.push({ ch, x, y })
      x += widths[i] + gapEm * size
    })
  })
  /** each digit, filled and/or outlined with `line` (0: only filled), stretched a little taller */
  const paint = (c: CanvasRenderingContext2D, line: number, fill: boolean) => {
    c.font = DIGIT_FONT(size)
    c.textAlign = 'left'
    c.lineJoin = 'round'
    c.lineWidth = line / DIGIT_STRETCH
    for (const g of glyphs) {
      c.save()
      c.translate(g.x, g.y)
      c.scale(1, DIGIT_STRETCH)
      if (fill) c.fillText(g.ch, 0, 0)
      if (line > 0) c.strokeText(g.ch, 0, 0)
      c.restore()
    }
  }
  const patch = mix(felt, CREAM, 0.82)
  // 1. a cream felt patch under each digit, with a soft shadow
  ctx.save()
  ctx.shadowColor = 'rgba(20,10,20,0.35)'
  ctx.shadowBlur = 18
  ctx.shadowOffsetY = 6
  ctx.fillStyle = patch
  ctx.strokeStyle = patch
  paint(ctx, size * 0.17, true)
  ctx.restore()
  // 2. stitches round the mosaic: a dashed thread, its inner half covered by the patch again
  ctx.save()
  ctx.strokeStyle = mix(felt, INK, 0.15)
  ctx.setLineDash([size * 0.034, size * 0.024])
  paint(ctx, size * 0.112, false)
  ctx.setLineDash([])
  ctx.strokeStyle = patch
  paint(ctx, size * 0.08, false)
  ctx.restore()
  // 3. the mosaic: book-shaped tiles of covers, kept only inside the (slightly widened) digits
  const mask = document.createElement('canvas')
  mask.width = W
  mask.height = H
  const m = mask.getContext('2d')!
  m.fillStyle = '#000'
  m.strokeStyle = '#000'
  paint(m, size * 0.03, true)
  const alpha = m.getImageData(0, 0, W, H).data
  const inside = (x: number, y: number) => {
    const px = Math.floor(x)
    const py = Math.floor(y)
    return px >= 0 && py >= 0 && px < W && py < H && alpha[(py * W + px) * 4 + 3] > 100
  }
  const tw = Math.max(18, Math.round(size / 15))
  const tiles = tilesInMask(tileGrid({ x: 60, y: 60, w: W - 120, h: H - 120 }, tw, Math.round(tw * 1.5), Math.max(4, Math.round(tw / 6))), inside)
  const art = document.createElement('canvas')
  art.width = W
  art.height = H
  const a = art.getContext('2d')!
  for (const t of tiles) {
    const k = tileBook(t, books.length)
    const b = k >= 0 ? books[k] : null
    const img = b ? (images.get(b.id) ?? null) : null
    a.save()
    roundRect(a, t, 4)
    a.fillStyle = b && rgb(b.color ?? '') ? mix(b.color, CREAM, 0.2) : FELT[(t.row + t.col) % FELT.length]
    a.fill()
    a.clip()
    if (img) drawCover(a, img, t)
    a.restore()
  }
  a.globalCompositeOperation = 'destination-in'
  a.drawImage(mask, 0, 0)
  ctx.drawImage(art, 0, 0)
}

function drawNumbers(ctx: CanvasRenderingContext2D, year: number, n: JournalNumbers, images: Map<string, HTMLImageElement | null>) {
  feltBackground(ctx, '#d8ecdf')
  pageStitch(ctx, '#6aa585')
  center(ctx, 'My year in numbers', 190, `700 78px ${SERIF}`, INK)
  center(ctx, String(year), 260, `46px ${SERIF}`, '#5c7f6c')
  const tiles: [string, string, string][] = [
    [String(n.books), n.books === 1 ? 'book finished' : 'books finished', FELT[0]],
    [n.pages.toLocaleString('en-GB'), 'pages', FELT[1]],
    [String(n.hours).replace(/\.0$/, ''), 'hours listened', FELT[3]],
    [n.stars !== undefined ? `${n.stars}` : '–', 'average stars', FELT[5]],
  ]
  tiles.forEach(([big, small, color], i) => {
    const r = { x: 110 + (i % 2) * 520, y: 340 + Math.floor(i / 2) * 290, w: 500, h: 260 }
    roundRect(ctx, r, 44)
    ctx.fillStyle = color
    ctx.fill()
    stitch(ctx, { x: r.x + 16, y: r.y + 16, w: r.w - 32, h: r.h - 32 }, 32, 'rgba(74,59,92,0.45)', 3.5)
    ctx.textAlign = 'center'
    ctx.fillStyle = INK
    ctx.font = `700 110px ${SERIF}`
    ctx.fillText(big, r.x + r.w / 2, r.y + 150)
    ctx.font = `38px ${SERIF}`
    ctx.fillText(small, r.x + r.w / 2, r.y + 205)
    ctx.textAlign = 'left'
  })
  // the favourite of the year
  const fav = { x: 110, y: 960, w: W - 220, h: 640 }
  roundRect(ctx, fav, 56)
  ctx.fillStyle = CREAM
  ctx.fill()
  stitch(ctx, { x: fav.x + 20, y: fav.y + 20, w: fav.w - 40, h: fav.h - 40 }, 40, '#d49ab4', 3.5)
  if (n.favourite) {
    const b = n.favourite.book
    drawBookCover(ctx, b, images.get(b.id) ?? null, { x: fav.x + 90, y: fav.y + 80, w: 320, h: 480 })
    ctx.fillStyle = '#8a5fc0'
    ctx.font = `600 40px ${SERIF}`
    ctx.fillText('🏆 Favourite of the year', fav.x + 460, fav.y + 150)
    ctx.fillStyle = INK
    ctx.font = `700 54px ${SERIF}`
    wrapText(ctx, b.title, fav.w - 540, 3).forEach((l, i) => ctx.fillText(l, fav.x + 460, fav.y + 240 + i * 66))
    ctx.font = `italic 38px ${SERIF}`
    ctx.fillStyle = '#7a6a92'
    ctx.fillText(fitText(ctx, (b.authors ?? []).join(', '), fav.w - 540), fav.x + 460, fav.y + 470)
    stars(ctx, b.rating ?? 0, fav.x + 460, fav.y + 505, 46, '#e8a33d', 'rgba(74,59,92,0.15)')
  } else {
    center(ctx, n.books ? 'Rate a book to pick a favourite.' : 'Finish a book and it lands here.', fav.y + fav.h / 2, `italic 42px ${SERIF}`, '#7a6a92')
  }
}

function drawBookPage(ctx: CanvasRenderingContext2D, e: JournalEntry, n: number, of: number, img: HTMLImageElement | null) {
  const b = e.book
  const night = e.sleep
  const bg = night ? NIGHT : pageFelt(b, n)
  const ink = night ? '#f4efe0' : INK
  const soft = night ? '#b8c0e8' : '#7a6a92'
  feltBackground(ctx, bg, night)
  if (night) drawSky(ctx, n)
  pageStitch(ctx, night ? '#8e9bdc' : mix(bg, INK, 0.3))
  ctx.fillStyle = soft
  ctx.font = `34px ${SERIF}`
  ctx.fillText(`${night ? '🌙 ' : ''}${n} of ${of}`, 110, 130)
  ctx.textAlign = 'right'
  ctx.fillText(journalDate(e.day), W - 110, 130)
  ctx.textAlign = 'left'
  // the cover on a felt mat
  const cw = 500
  const cover = { x: (W - cw) / 2, y: 210, w: cw, h: Math.round(cw * 1.5) }
  const mat = { x: cover.x - 40, y: cover.y - 40, w: cover.w + 80, h: cover.h + 80 }
  roundRect(ctx, mat, 44)
  ctx.fillStyle = night ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.45)'
  ctx.fill()
  stitch(ctx, { x: mat.x + 14, y: mat.y + 14, w: mat.w - 28, h: mat.h - 28 }, 32, night ? '#8e9bdc' : mix(bg, INK, 0.35), 3.5)
  drawBookCover(ctx, b, img, cover, n)

  let y = cover.y + cover.h + 120
  ctx.textAlign = 'center'
  ctx.fillStyle = ink
  ctx.font = `700 60px ${SERIF}`
  const titleLines = wrapText(ctx, b.title, W - 260, 2)
  titleLines.forEach((l, i) => ctx.fillText(l, W / 2, y + i * 70))
  y += (titleLines.length - 1) * 70 + 58
  ctx.font = `italic 40px ${SERIF}`
  ctx.fillStyle = soft
  ctx.fillText(fitText(ctx, (b.authors ?? []).join(', ') || 'Unknown author', W - 220), W / 2, y)
  y += 52
  const series = b.series ? `${b.series}${b.seriesIndex ? ` · book ${b.seriesIndex}` : ''}` : ''
  if (series) {
    ctx.font = `36px ${SERIF}`
    ctx.fillText(fitText(ctx, series, W - 220), W / 2, y)
    y += 52
  }
  const again = readWording(e.read)
  if (again) {
    ctx.font = `600 36px ${SERIF}`
    const w = ctx.measureText(again).width + 70
    const pill = { x: (W - w) / 2, y: y - 38, w, h: 58 }
    roundRect(ctx, pill, 29)
    ctx.fillStyle = night ? '#3b4a94' : mix(bg, '#ffffff', 0.35)
    ctx.fill()
    stitch(ctx, { x: pill.x + 5, y: pill.y + 5, w: pill.w - 10, h: pill.h - 10 }, 24, night ? '#b8c0e8' : mix(bg, INK, 0.4), 2.5)
    ctx.fillStyle = ink
    ctx.fillText(again, W / 2, y)
    y += 70
  }
  // the facts
  const facts: string[] = []
  facts.push(listenOnly(b) && b.minutes ? `${listenText(b.minutes)}` : bookPages(b) ? `${bookPages(b).toLocaleString('en-GB')} pages` : b.minutes ? formatDuration(b.minutes) : '')
  const formats = formatsOf(b).map((f) => FORMAT_LABELS[f])
  if (formats.length) facts.push(formats.join(' · '))
  facts.push(e.started && e.started !== e.day ? `Started ${journalDate(e.started)} · finished ${journalDate(e.day)}` : `Finished ${journalDate(e.day)}`)
  ctx.font = `34px ${SERIF}`
  ctx.fillStyle = ink
  for (const f of facts.filter(Boolean)) {
    ctx.fillText(fitText(ctx, f, W - 200), W / 2, y)
    y += 50
  }
  const rated = (b.rating ?? 0) > 0
  const spiced = b.spice !== undefined && b.spice > 0
  if (rated || spiced) {
    y += 6
    const sw = 56
    const starsW = rated ? 5 * sw + 32 : 0
    const pep = spiced ? b.spice! * 46 : 0
    let x = (W - (starsW + (rated && spiced ? 50 : 0) + pep)) / 2
    if (rated) x += stars(ctx, b.rating!, x, y - 42, sw, '#e8a33d', night ? 'rgba(255,255,255,0.2)' : 'rgba(74,59,92,0.15)') + 50
    if (spiced) {
      ctx.font = `42px ${SERIF}`
      ctx.textAlign = 'left'
      ctx.fillText('🌶️'.repeat(b.spice!), x, y)
    }
  }
  ctx.textAlign = 'left'
}

/** The night page's sky: stars in the felt, a moon in the corner. */
function drawSky(ctx: CanvasRenderingContext2D, seed: number) {
  const r = rng(seed * 31 + 5)
  for (let i = 0; i < 90; i++) {
    const x = 80 + r() * (W - 160)
    const y = 80 + r() * (H - 160)
    const big = r() < 0.18
    ctx.fillStyle = big ? '#fff3b8' : 'rgba(255,247,214,0.75)'
    star(ctx, x, y, big ? 15 : 7, big ? 6 : 3)
    ctx.fill()
  }
  // the moon: a crescent in felt
  ctx.save()
  ctx.beginPath()
  ctx.arc(W - 220, 250, 90, 0, Math.PI * 2)
  ctx.fillStyle = '#fbeaa8'
  ctx.shadowColor = 'rgba(255,240,170,0.6)'
  ctx.shadowBlur = 50
  ctx.fill()
  ctx.restore()
  ctx.beginPath()
  ctx.arc(W - 185, 225, 80, 0, Math.PI * 2)
  ctx.fillStyle = NIGHT
  ctx.fill()
  ctx.setLineDash([8, 7])
  ctx.strokeStyle = 'rgba(122,98,40,0.6)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(W - 220, 250, 78, Math.PI * 0.62, Math.PI * 1.45)
  ctx.stroke()
  ctx.setLineDash([])
}

function drawSeries(ctx: CanvasRenderingContext2D, list: JournalSeries[], images: Map<string, HTMLImageElement | null>) {
  feltBackground(ctx, '#fde6cf')
  pageStitch(ctx, '#d19a63')
  center(ctx, 'Series of the year', 190, `700 74px ${SERIF}`, INK)
  const rowH = 270
  list.forEach((s, i) => {
    const r = { x: 110, y: 280 + i * (rowH + 22), w: W - 220, h: rowH }
    roundRect(ctx, r, 46)
    ctx.fillStyle = FELT[(i + 1) % FELT.length]
    ctx.fill()
    stitch(ctx, { x: r.x + 14, y: r.y + 14, w: r.w - 28, h: r.h - 28 }, 34, 'rgba(74,59,92,0.4)', 3)
    ctx.fillStyle = INK
    ctx.font = `700 46px ${SERIF}`
    ctx.fillText(fitText(ctx, s.name, 520), r.x + 50, r.y + 90)
    ctx.font = `34px ${SERIF}`
    ctx.fillText(s.finished ? 'Finished the series 🎉' : `${s.read} of ${s.total} read so far`, r.x + 50, r.y + 150)
    ctx.fillStyle = '#7a6a92'
    ctx.font = `30px ${SERIF}`
    ctx.fillText(`${s.thisYear.length} ${s.thisYear.length === 1 ? 'book' : 'books'} this year`, r.x + 50, r.y + 200)
    const covers = s.thisYear.slice(0, 5)
    const ch = 200
    const cw = ch / 1.5
    covers.forEach((b, k) => drawBookCover(ctx, b, images.get(b.id) ?? null, { x: r.x + r.w - 40 - (covers.length - k) * (cw + 14) + 14, y: r.y + 36, w: cw, h: ch }, k))
  })
}

function drawWall(ctx: CanvasRenderingContext2D, books: Book[], part: number, parts: number, images: Map<string, HTMLImageElement | null>) {
  feltBackground(ctx, '#d6e6f8')
  pageStitch(ctx, '#7d9fca')
  center(ctx, parts > 1 ? `Cover wall · ${part} of ${parts}` : 'Cover wall', 180, `700 74px ${SERIF}`, INK)
  const box = { x: 110, y: 260, w: W - 220, h: H - 260 - 130 }
  const g = posterGrid(books.length, box)
  const rows = Math.ceil(books.length / g.cols)
  books.forEach((b, i) => {
    const row = Math.floor(i / g.cols)
    const inRow = row === rows - 1 ? books.length - row * g.cols : g.cols
    const rowW = inRow * g.cell.w + (inRow - 1) * g.gap
    const x = box.x + (box.w - rowW) / 2 + (i - row * g.cols) * (g.cell.w + g.gap)
    drawBookCover(ctx, b, images.get(b.id) ?? null, { x, y: box.y + row * (g.cell.h + g.gap), w: g.cell.w, h: g.cell.h }, i)
  })
}

function drawPage(ctx: CanvasRenderingContext2D, p: JournalPage, books: Book[], images: Map<string, HTMLImageElement | null>, felt: string) {
  switch (p.kind) {
    case 'cover':
      return drawJournalCover(ctx, p.year, books, images, felt)
    case 'numbers':
      return drawNumbers(ctx, p.year, p.numbers, images)
    case 'book':
      return drawBookPage(ctx, p.entry, p.n, p.of, images.get(p.entry.book.id) ?? null)
    case 'series':
      return drawSeries(ctx, p.series, images)
    case 'wall':
      return drawWall(ctx, p.books, p.part, p.parts, images)
  }
}

function toJpeg(c: HTMLCanvasElement): Uint8Array {
  const bin = atob(c.toDataURL('image/jpeg', 0.82).split(',')[1])
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0))
}

/** The books whose covers a page shows. */
function coversOf(p: JournalPage, yearBooks: Book[]): Book[] {
  switch (p.kind) {
    case 'cover':
      return yearBooks
    case 'numbers':
      return p.numbers.favourite ? [p.numbers.favourite.book] : []
    case 'book':
      return [p.entry.book]
    case 'series':
      return p.series.flatMap((s) => s.thisYear)
    case 'wall':
      return p.books
  }
}

export interface JournalDrawer {
  /** how many pages the journal has */
  count: number
  /** the cover's felt colour, for the book around the pages in the app */
  felt: string
  /** draws page `i` on `canvas` (made 1240 × 1754), loading only that page's covers, once each */
  draw: (i: number, canvas: HTMLCanvasElement) => Promise<void>
}

/**
 * The journal of `year`, page by page (T-0238, 17 Dec 2026): the book in the app draws only the pages
 * that lie open and the next ones, and the PDF draws them all with the same code.
 */
export function journalDrawer(all: Book[], year: number): JournalDrawer {
  const pages = journalPages(all, year)
  // every book of the year once, in finishing order: the cover's mosaic, and its colour
  const yearBooks = [...new Map(pages.flatMap((p) => (p.kind === 'book' ? [[p.entry.book.id, p.entry.book] as const] : []))).values()]
  const felt = coverFelt(yearBooks.map((b) => b.color), year)
  const images = new Map<string, HTMLImageElement | null>()
  const loading = new Map<string, Promise<void>>()
  const load = (b: Book) => {
    let l = loading.get(b.id)
    if (!l) {
      l = (b.coverUrl ? loadImage(b.coverUrl) : Promise.resolve(null)).then((img) => void images.set(b.id, img))
      loading.set(b.id, l)
    }
    return l
  }
  return {
    count: pages.length,
    felt,
    async draw(i, c) {
      const p = pages[i]
      if (!p) return
      await Promise.all(coversOf(p, yearBooks).map(load))
      c.width = W
      c.height = H
      const ctx = c.getContext('2d')!
      ctx.clearRect(0, 0, W, H)
      ctx.textAlign = 'left'
      drawPage(ctx, p, yearBooks, images, felt)
    },
  }
}

/** The journal of `year` as a PDF. Nothing is saved; a cover that fails to load is drawn as a felt book. */
export async function renderReadingJournal(all: Book[], year: number, drawer = journalDrawer(all, year)): Promise<{ pdf: Uint8Array; fileName: string }> {
  const c = document.createElement('canvas')
  const out: JpegPage[] = []
  for (let i = 0; i < drawer.count; i++) {
    await drawer.draw(i, c)
    out.push({ bytes: toJpeg(c), w: W, h: H })
  }
  return { pdf: jpegPagesToPdf(out, `My reading journal ${year}`), fileName: journalFileName(year) }
}
