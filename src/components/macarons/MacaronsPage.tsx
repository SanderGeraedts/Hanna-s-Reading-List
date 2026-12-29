import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { MACARON_RATIO, STAGE_W, macaronsIn, standOf } from '#/lib/macarons'
import type { Macaron, Stand } from '#/lib/macarons'
import { shade } from '#/lib/sweetShop'
import { isMacaronPreview, macaronDemoBooks } from '#/lib/macaronDemo'
import type { MacaronPreview } from '#/lib/macaronDemo'
import { LABEL_W, LabelCard, YearSign, useOpenLabel, useYearFlip, wideScreen } from '../sweetshop/yearShop'

/** `?preview=macarons|macarons-big|macarons-empty` on the dev server: made-up books, never the real shelf. */
function macaronPreview(): MacaronPreview | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null
  const p = (window as unknown as Record<string, unknown>).__hrlDevPreview
  return isMacaronPreview(p) ? p : null
}

const CX = STAGE_W / 2
const GAP = 10
const PAD = 8

/** Where the label stands on a wide screen, in px inside the page; `under` when neither side has room. */
export interface Spot {
  left: number
  top: number
  under?: { top: number; bottom: number }
}

/**
 * The label's spot next to a tapped macaron, inside the page (not just the stand), so it never
 * covers the macaron: beside the stand on the macaron's side (then the other side), else right or
 * left of the macaron itself; only when no side has room, under it (UX send-back, 26 Dec 2026).
 */
export function labelSpot(item: HTMLElement): Spot | null {
  const page = item.closest('.macaron-page')
  if (!page) return null
  const a = item.getBoundingClientRect()
  const w = page.getBoundingClientRect()
  const right = a.right - w.left + GAP
  const leftSide = a.left - w.left - GAP - LABEL_W
  const top = a.top - w.top - 24
  // first choice: just outside the stand, on the macaron's side, so it covers no macaron at all
  const frame = item.closest('.macaron-frame')?.getBoundingClientRect()
  if (frame) {
    const outRight = frame.right - w.left + GAP
    const outLeft = frame.left - w.left - GAP - LABEL_W
    const sides = a.left + a.width / 2 >= frame.left + frame.width / 2 ? [outRight, outLeft] : [outLeft, outRight]
    for (const x of sides) if (x >= PAD && x + LABEL_W <= w.width - PAD) return { left: x, top }
  }
  if (right + LABEL_W <= w.width - PAD) return { left: right, top }
  if (leftSide >= PAD) return { left: leftSide, top }
  const left = Math.max(PAD, Math.min(a.left - w.left + a.width / 2 - LABEL_W / 2, w.width - LABEL_W - PAD))
  return { left, top: a.bottom - w.top + GAP, under: { top: a.top - w.top, bottom: a.bottom - w.top } }
}

/** The label's top, kept fully inside a page `pageH` tall: flipped above the macaron when it doesn't fit under it. */
export function fitTop(spot: Spot, cardH: number, pageH: number): number {
  let top = spot.top
  if (spot.under && top + cardH > pageH - PAD) top = spot.under.top - GAP - cardH
  return Math.max(PAD, Math.min(top, pageH - cardH - PAD))
}
const PORCELAIN = '#fbf4e6'
const GOLD = '#c9a24a'

/** A plate's scalloped rim: an ellipse made of little outward bumps. */
function scallopPath(cy: number, rx: number, ry: number): string {
  const n = Math.max(12, Math.round(rx / 6))
  const pt = (a: number, k: number) => `${(CX + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`
  let d = `M${pt(0, 1)}`
  for (let i = 0; i < n; i++) {
    const a0 = (2 * Math.PI * i) / n
    const a1 = (2 * Math.PI * (i + 1)) / n
    d += `Q${pt((a0 + a1) / 2, 1.09)} ${pt(a1, 1)}`
  }
  return d + 'Z'
}

/** The vintage cake stand on its gingham tablecloth: porcelain plates with a scalloped edge and a gold line. */
function StandArt({ stand, gingham, empty }: { stand: Stand; gingham: string; empty: boolean }) {
  const { plates, tableY, height } = stand
  const top = plates[plates.length - 1]
  const stem = (y1: number, y2: number, key: string) => <rect key={key} x={CX - 4.5} y={y2} width={9} height={y1 - y2} rx={3} fill="#f1e6d0" stroke="#dccaa6" strokeWidth={0.8} />
  return (
    <svg className="macaron-stand-art" viewBox={`0 0 ${STAGE_W} ${height}`} aria-hidden>
      <rect x={-STAGE_W * 3} y={tableY - 34} width={STAGE_W * 7} height={height - tableY + 34} fill={`url(#${gingham})`} />
      <rect x={-STAGE_W * 3} y={tableY - 34} width={STAGE_W * 7} height={3} fill="rgba(150, 60, 70, 0.18)" />
      <ellipse cx={CX} cy={tableY + 2} rx={46} ry={7} fill="rgba(80, 40, 40, 0.16)" />
      <ellipse cx={CX} cy={tableY} rx={36} ry={7} fill={PORCELAIN} stroke="#dccaa6" strokeWidth={0.9} />
      <ellipse cx={CX} cy={tableY - 1} rx={30} ry={5} fill="none" stroke={GOLD} strokeWidth={0.8} />
      <path d={`M${CX - 14} ${tableY - 2}Q${CX} ${tableY - 22} ${CX - 4.5} ${tableY - 26}H${CX + 4.5}Q${CX} ${tableY - 22} ${CX + 14} ${tableY - 2}Z`} fill="#f1e6d0" stroke="#dccaa6" strokeWidth={0.8} />
      {stem(tableY - 22, plates[0].y, 'foot')}
      {plates.map((p, i) => {
        const ry = p.rx * 0.17
        return (
          <g key={i}>
            <ellipse cx={CX} cy={p.y + 6} rx={p.rx * 0.93} ry={ry * 0.95} fill="#e6d6b8" />
            <path d={scallopPath(p.y, p.rx, ry)} fill={PORCELAIN} stroke="#dccaa6" strokeWidth={0.9} />
            <ellipse cx={CX} cy={p.y} rx={p.rx * 0.84} ry={ry * 0.8} fill="none" stroke={GOLD} strokeWidth={1.1} />
            <ellipse cx={CX} cy={p.y} rx={p.rx * 0.78} ry={ry * 0.72} fill="#fffaf0" opacity={0.6} />
            {i < plates.length - 1 ? stem(p.y, plates[i + 1].y, `s${i}`) : stem(p.y, p.y - 22, 'top')}
          </g>
        )
      })}
      <circle cx={CX} cy={top.y - 27} r={6.5} fill={PORCELAIN} stroke={GOLD} strokeWidth={1.1} />
      {empty && <line x1={CX + 3} y1={plates[1].y + 8} x2={CX + 22} y2={plates[1].y + 24} stroke="#a07a5a" strokeWidth={0.9} />}
    </svg>
  )
}

/** Glitter on a sleep read's shells: a few gold and white dots that twinkle (opacity only). */
const GLITTER = [
  [10, 7, '#f6d77b'],
  [17, 4.5, '#fff'],
  [25, 6, '#f6d77b'],
  [31, 9.5, '#fff'],
  [14, 11, '#fff'],
  [23, 10.5, '#f6d77b'],
  [9, 21.5, '#fff'],
  [19, 24, '#f6d77b'],
  [29, 22, '#fff'],
] as const

/** One crocheted toy macaron: domed shells in the cover colour, a paler creamy ring, round stitch rows. */
function MacaronArt({ m, stitch, tilt }: { m: Macaron; stitch: string; tilt: number }) {
  const ring = shade(m.filling, -0.14)
  const top = 'M3 14C2.5 6 10 2 20 2C30 2 37.5 6 37 14C31 15.6 9 15.6 3 14Z'
  const bottom = 'M3 17.6H37C37.5 24 31 28 20 28C9 28 2.5 24 3 17.6Z'
  return (
    <svg viewBox="0 0 40 30" className="macaron-art" aria-hidden style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}>
      <ellipse cx={20} cy={28.4} rx={15} ry={1.6} fill="rgba(70, 40, 30, 0.2)" />
      <path d={bottom} fill={m.shell} stroke={m.edge} strokeWidth={0.8} />
      <path d={bottom} fill={`url(#${stitch})`} />
      <path d="M5.5 21.2Q20 25.6 34.5 21.2M9 24.6Q20 27.6 31 24.6" fill="none" stroke={m.edge} strokeWidth={0.6} strokeDasharray="1.4 0.9" opacity={0.7} />
      <rect x={4.4} y={13.1} width={31.2} height={5.4} rx={2.7} fill={m.filling} stroke={ring} strokeWidth={0.7} />
      <rect x={4.4} y={13.1} width={31.2} height={5.4} rx={2.7} fill={`url(#${stitch})`} />
      <path d={top} fill={m.shell} stroke={m.edge} strokeWidth={0.8} />
      <path d={top} fill={`url(#${stitch})`} />
      <path d="M6 12Q20 5.2 34 12M9.5 8.6Q20 3.6 30.5 8.6M14 5.3Q20 3 26 5.3" fill="none" stroke={m.edge} strokeWidth={0.6} strokeDasharray="1.4 0.9" opacity={0.7} />
      <ellipse cx={13} cy={6.6} rx={5} ry={1.9} fill="#fff" opacity={0.35} transform="rotate(-14 13 6.6)" />
      {m.sleep && (
        <g className="macaron-sleep">
          {GLITTER.map(([x, y, c], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 1 ? 0.95 : 0.7} fill={c} className="macaron-glitter" style={{ animationDelay: `${(i % 4) * 0.7}s` }} />
          ))}
          <path d="M0 -4.4A4.4 4.4 0 1 0 0 4.4A5.6 5.6 0 0 1 0 -4.4Z" transform="translate(20.5 0.6) rotate(-30)" fill="#fbf1d6" stroke="#d6c08e" strokeWidth={0.5} className="macaron-moon" />
        </g>
      )}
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
 * The 🧁 Macarons page (Hanna, 25 December 2026, T-0266): one tiered vintage cake stand per year, a
 * crocheted macaron on it for every book she finished that year, filling the bottom plate first.
 * Tap a macaron for its label.
 */
export function MacaronsPage({ books: realBooks, onShowBook, now }: Props) {
  const current = (now ?? new Date()).getFullYear()
  const preview = macaronPreview()
  const books = useMemo(() => (preview ? macaronDemoBooks(preview, current) : realBooks), [preview, realBooks, current])
  const { shown, earlier, later, setYear } = useYearFlip(books, current)
  const macarons = useMemo(() => macaronsIn(books, shown), [books, shown])
  const stand = useMemo(() => standOf(macarons), [macarons])
  const { open, setOpen, cardRef } = useOpenLabel('.macaron', shown)
  const openOne = macarons.find((m) => m.book.id === open) ?? null
  const ids = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const stitch = `macaron-stitch-${ids}`
  const gingham = `macaron-gingham-${ids}`
  /** on a wide screen the label stands next to the tapped macaron, in px inside the page */
  const [beside, setBeside] = useState<Spot | null>(null)
  const itemRef = useRef<HTMLButtonElement>(null)
  // once the card is drawn, keep it fully inside the page: below or above the macaron when it
  // stands under it, and never past the page's top or bottom
  useLayoutEffect(() => {
    const card = cardRef.current
    const page = card?.closest('.macaron-page') as HTMLElement | null
    if (!beside || !card || !page) return
    card.style.top = `${fitTop(beside, card.offsetHeight, page.clientHeight)}px`
  }, [beside, open, cardRef])
  const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(2)}%`

  return (
    <div className="dashboard">
    <div className="macaron-page">
      <svg className="sweet-defs" aria-hidden width="0" height="0">
        <defs>
          <pattern id={stitch} width="3" height="2.4" patternUnits="userSpaceOnUse">
            <path d="M0.3 0.3L1.5 1.9L2.7 0.3" fill="none" stroke="rgba(60, 30, 20, 0.17)" strokeWidth="0.45" />
            <path d="M0.6 0.2L1.5 1.4" fill="none" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="0.35" />
          </pattern>
          <pattern id={gingham} width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="18" height="18" fill="#fdf5ef" />
            <rect width="18" height="9" fill="rgba(214, 92, 104, 0.4)" />
            <rect width="9" height="18" fill="rgba(214, 92, 104, 0.4)" />
          </pattern>
        </defs>
      </svg>
      <YearSign title={`Macarons · ${shown}`} earlier={earlier} later={later} onGo={setYear} />
      <div className="macaron-frame">
      <div className="macaron-stage" role="group" aria-label={`Macarons of ${shown}`}>
        <StandArt stand={stand} gingham={gingham} empty={macarons.length === 0} />
        {stand.placed.map((p) => {
          const h = p.w * MACARON_RATIO
          const id = p.macaron.book.id
          return (
            <button
              key={id}
              type="button"
              className={`macaron${open === id ? ' is-open' : ''}`}
              aria-label={p.macaron.book.title}
              aria-expanded={open === id}
              data-where={p.where}
              style={{ left: pct(p.x - p.w / 2, STAGE_W), top: pct(p.y - h, stand.height), width: pct(p.w, STAGE_W) }}
              onClick={(e) => {
                itemRef.current = e.currentTarget
                setBeside(wideScreen() ? labelSpot(e.currentTarget) : null)
                setOpen((o) => (o === id ? null : id))
              }}
            >
              <MacaronArt m={p.macaron} stitch={stitch} tilt={p.tilt} />
            </button>
          )
        })}
        {macarons.length === 0 && (
          <p className="macaron-tag" style={{ left: pct(CX + 10, STAGE_W), top: pct(stand.plates[1].y + 22, stand.height) }}>
            Finish a book for your first macaron
          </p>
        )}
      </div>
      </div>
      {openOne && <LabelCard item={openOne} onShowBook={onShowBook} accent="leaf" onClose={() => setOpen(null)} itemOf={() => itemRef.current} cardRef={cardRef} at={beside} />}
    </div>
    </div>
  )
}
