import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Book } from '#/lib/library'
import { jarsIn, shade, shelvesOf } from '#/lib/sweetShop'
import { LabelCard, YearSign, besideOf, placeLabel, roomBeside, useOpenLabel, useYearFlip } from './yearShop'
import type { Jar, JarSize, Sweet } from '#/lib/sweetShop'
import { isSweetPreview, sweetDemoBooks } from '#/lib/sweetShopDemo'
import type { SweetPreview } from '#/lib/sweetShopDemo'

/** `?preview=sweets|sweets-empty` on the dev server: made-up books, never the real shelf. */
function sweetPreview(): SweetPreview | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null
  const p = (window as unknown as Record<string, unknown>).__hrlDevPreview
  return isSweetPreview(p) ? p : null
}

/** A jar's drawing size in px on a phone (scaled up on a wider screen by CSS). */
const JAR_PX: Record<JarSize, { w: number; h: number }> = {
  S: { w: 32, h: 44 },
  M: { w: 36, h: 54 },
  L: { w: 40, h: 64 },
  XL: { w: 44, h: 76 },
}

/** How many jars stand on a shelf: 5 on a phone, 9 on a wider screen. */
function usePerShelf(): number {
  const read = () => (typeof window !== 'undefined' && window.innerWidth < 640 ? 5 : 9)
  const [per, setPer] = useState(read)
  useEffect(() => {
    const on = () => setPer(read())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return per
}

function starPath(r: number, inner = 0.45): string {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 ? r * inner : r
    pts.push(`${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
}

/**
 * A crescent moon: the left half of a circle, closed by a flatter arc back up. The inner arc's
 * radius must be larger than `r` (a smaller one is stretched to `r` and retraces the outer half,
 * which drew nothing: fixed 26 Dec 2026).
 */
export const moonPath = (r: number) => `M0 ${-r}A${r} ${r} 0 1 0 0 ${r}A${(r * 1.3).toFixed(2)} ${(r * 1.3).toFixed(2)} 0 0 1 0 ${-r}Z`

function SweetShape({ s, cx, cy, rr }: { s: Sweet; cx: number; cy: number; rr: number }) {
  const common = { fill: s.fill, stroke: s.edge, strokeWidth: 0.7 }
  let body
  switch (s.shape) {
    case 'drop':
      body = <circle r={rr} {...common} />
      break
    case 'humbug':
      body = (
        <>
          <circle r={rr} {...common} />
          <path d={`M${-rr * 0.75} ${-rr * 0.25}Q0 ${rr * 0.45} ${rr * 0.75} ${-rr * 0.25}`} fill="none" stroke={shade(s.fill, 0.55)} strokeWidth={rr * 0.35} strokeLinecap="round" />
        </>
      )
      break
    case 'heart':
      body = <path d={`M0 ${rr * 0.85}C${-rr * 1.3} 0 ${-rr * 0.8} ${-rr * 1.05} 0 ${-rr * 0.35}C${rr * 0.8} ${-rr * 1.05} ${rr * 1.3} 0 0 ${rr * 0.85}Z`} {...common} />
      break
    case 'gem':
      body = <path d={`M0 ${-rr}L${rr * 0.95} ${-rr * 0.2}L${rr * 0.6} ${rr * 0.85}L${-rr * 0.6} ${rr * 0.85}L${-rr * 0.95} ${-rr * 0.2}Z`} {...common} />
      break
    case 'twist':
      body = (
        <>
          <path d={`M${-rr * 0.55} 0L${-rr * 1.1} ${-rr * 0.5}L${-rr * 1.1} ${rr * 0.5}ZM${rr * 0.55} 0L${rr * 1.1} ${-rr * 0.5}L${rr * 1.1} ${rr * 0.5}Z`} {...common} />
          <ellipse rx={rr * 0.7} ry={rr * 0.6} {...common} />
        </>
      )
      break
    case 'star':
      body = <path d={starPath(rr * 1.1)} {...common} />
      break
    case 'moon':
      body = <path d={moonPath(rr)} {...common} />
      break
  }
  return (
    <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${s.rot})`} className={s.twinkle ? 'sweet-twinkle' : undefined}>
      {body}
    </g>
  )
}

/** One felt sweet jar: glass, a felt lid in the cover colour (a moon on a sleep read's), a string at the neck. */
function JarArt({ jar, glass }: { jar: Jar; glass: string }) {
  const { w, h } = JAR_PX[jar.size]
  const lidH = h * 0.11
  const bodyY = h * 0.17
  const ix = 3
  const iw = w - 6
  const bottom = h - 3
  const ih = h - bodyY - 6
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden className="sweet-jar-art" style={{ width: `calc(${w}px * var(--jar-scale, 1))`, height: 'auto' }}>
      <rect x={1} y={bodyY} width={w - 2} height={h - bodyY - 1} rx={w * 0.18} fill={`url(#${glass})`} stroke="rgba(120, 140, 150, 0.45)" strokeWidth={1} />
      {jar.sweets.map((s, i) => (
        <SweetShape key={i} s={s} cx={ix + s.x * iw} cy={bottom - s.y * ih} rr={s.r * iw} />
      ))}
      <rect x={w * 0.17} y={bodyY + h * 0.07} width={w * 0.08} height={h * 0.45} rx={w * 0.04} fill="#fff" opacity={0.5} />
      <rect x={w * 0.22} y={lidH} width={w * 0.56} height={bodyY - lidH + 1} fill="rgba(230, 240, 242, 0.7)" />
      <line x1={w * 0.22} x2={w * 0.78} y1={h * 0.145} y2={h * 0.145} stroke="#c49a6c" strokeWidth={1.2} />
      <circle cx={w * 0.72} cy={h * 0.145} r={1.3} fill="#c49a6c" />
      <rect x={w * 0.14} y={0.5} width={w * 0.72} height={lidH} rx={2} fill={jar.lid} stroke={shade(jar.lid, -0.25)} strokeWidth={0.8} />
      <line x1={w * 0.18} x2={w * 0.82} y1={lidH * 0.55} y2={lidH * 0.55} stroke={shade(jar.lid, 0.35)} strokeWidth={0.6} strokeDasharray="1.5 1.2" />
      {jar.sleep && <path d={moonPath(lidH * 0.36)} transform={`translate(${w / 2} ${lidH * 0.55 + 0.5})`} fill="#f6eccd" className="sweet-lid-moon" />}
    </svg>
  )
}

interface Props {
  books: Book[]
  onShowBook?: (id: string) => void
  /** for tests: the day it opens on */
  now?: Date
}

/**
 * The 🍬 Sweet shop page (Hanna, 25 December 2026, T-0265): one felt shop per year, a sweet jar for
 * every book she finished that year, in finish order on wooden shelves. Tap a jar for its label.
 */
export function SweetShopPage({ books: realBooks, onShowBook, now }: Props) {
  const current = (now ?? new Date()).getFullYear()
  const preview = sweetPreview()
  const books = useMemo(() => (preview ? sweetDemoBooks(preview, current) : realBooks), [preview, realBooks, current])
  const { shown, earlier, later, setYear } = useYearFlip(books, current)
  const jars = useMemo(() => jarsIn(books, shown), [books, shown])
  const perShelf = usePerShelf()
  const shelves = shelvesOf(jars, perShelf)
  const { open, setOpen, cardRef } = useOpenLabel('.sweet-jar', shown)
  const openJar = jars.find((j) => j.book.id === open) ?? null
  const glass = `sweet-glass-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  /** on a wide screen the label stands next to the tapped jar: its left edge on the shelf, in px */
  const [beside, setBeside] = useState<number | null>(null)
  const itemRef = useRef<HTMLButtonElement>(null)
  // it begins at the top of its shelf, and moves so that all of it stands inside the shop, in sight
  // between the page's tabs and the window's bottom (T-0303)
  useLayoutEffect(() => {
    const card = cardRef.current
    const shop = card?.closest<HTMLElement>('.sweet-shop')
    const shelf = card?.closest('.sweet-shelf-wrap')
    if (!card || !shop || !shelf) return
    const top = shelf.getBoundingClientRect().top - shop.getBoundingClientRect().top
    card.style.top = `${placeLabel({ left: beside ?? 0, top }, card, shop) - top}px`
  }, [open, beside, cardRef])

  return (
    <div className="dashboard">
    <div className="sweet-shop">
      <svg className="sweet-defs" aria-hidden width="0" height="0">
        <defs>
          <linearGradient id={glass} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#eef6f7" stopOpacity="0.75" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#dbe9ec" stopOpacity="0.8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="sweet-awning" aria-hidden />
      <YearSign title={`Sweet shop · ${shown}`} earlier={earlier} later={later} onGo={setYear} />
      <div className="sweet-shelves" role="group" aria-label={`Sweet jars of ${shown}`}>
        {shelves.map((row, i) => (
          <div key={i} className="sweet-shelf-wrap">
            <div className="sweet-shelf" style={{ '--per-shelf': perShelf } as CSSProperties}>
              {row.map((jar) => (
                <button
                  key={jar.book.id}
                  type="button"
                  className={`sweet-jar${open === jar.book.id ? ' is-open' : ''}`}
                  aria-label={jar.book.title}
                  aria-expanded={open === jar.book.id}
                  onClick={(e) => {
                    itemRef.current = e.currentTarget
                    setBeside(roomBeside() ? (besideOf(e.currentTarget, '.sweet-shelf-wrap')?.left ?? null) : null)
                    setOpen((o) => (o === jar.book.id ? null : jar.book.id))
                  }}
                >
                  <JarArt jar={jar} glass={glass} />
                </button>
              ))}
              {jars.length === 0 && i === 1 && <p className="sweet-empty-sign">Finish a book to fill the first jar</p>}
            </div>
            <div className="sweet-plank" aria-hidden />
            {openJar && row.includes(openJar) && (
              <LabelCard item={openJar} onShowBook={onShowBook} accent="pink" onClose={() => setOpen(null)} itemOf={() => itemRef.current} cardRef={cardRef} at={perShelf > 5 && beside !== null ? { left: beside, top: 0 } : null} />
            )}
          </div>
        ))}
      </div>
    </div>
    </div>
  )
}
