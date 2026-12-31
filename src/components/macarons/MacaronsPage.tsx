import type { CSSProperties } from 'react'
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { MACARON_RATIO, MACARON_W, PLATE_DEPTH, STAGE_W, faceWords, macaronsIn, shareOut, standOf } from '#/lib/macarons'
import type { Stand } from '#/lib/macarons'
import { isMacaronPreview, macaronDemoBooks } from '#/lib/macaronDemo'
import type { MacaronPreview } from '#/lib/macaronDemo'
import { LABEL_GAP as GAP, LABEL_PAD as PAD, LABEL_W, LabelCard, YearSign, placeLabel, roomBeside, useOpenLabel, useYearFlip } from '../sweetshop/yearShop'
import type { LabelSpot } from '../sweetshop/yearShop'
import { useNoTapThrough } from '../useSecondTap'
import { BoxDefs, BoxOpen, GiftBoxes, useBoxWidth, yarnInBoxes } from './GiftBoxes'
import { PlainDefs } from './MacaronPlain'
import { MacaronPortrait, MacaronToy } from './MacaronToy'
import { useMacaronYarn, yarnKey } from './useMacaronYarn'

/** `?preview=macarons|macarons-28|macarons-big|macarons-100|macarons-empty` on the dev server: made-up books, never the real shelf. */
function macaronPreview(): MacaronPreview | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null
  const p = (window as unknown as Record<string, unknown>).__hrlDevPreview
  return isMacaronPreview(p) ? p : null
}

const CX = STAGE_W / 2
/** The toy ends a little above its foot, in parts of its width: there its shadow begins. */
const SINK = 0.025

/**
 * The label's spot next to a tapped macaron, inside the page (not just the stand), so it never
 * covers the macaron: beside the stand on the macaron's side (then the other side), else right or
 * left of the macaron itself; only when no side has room, under it (UX send-back, 26 Dec 2026).
 */
export function labelSpot(item: HTMLElement): LabelSpot | null {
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

/** The cloth goes on far below the stand, under the boxes; the scene cuts it off. */
const CLOTH_DOWN = 3000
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
const StandArt = memo(function StandArt({ stand, gingham, empty }: { stand: Stand; gingham: string; empty: boolean }) {
  const { plates, tableY, height } = stand
  const top = plates[plates.length - 1]
  const stem = (y1: number, y2: number, key: string) => <rect key={key} x={CX - 4.5} y={y2} width={9} height={y1 - y2} rx={3} fill="#f1e6d0" stroke="#dccaa6" strokeWidth={0.8} />
  return (
    <svg className="macaron-stand-art" viewBox={`0 0 ${STAGE_W} ${height}`} aria-hidden>
      <rect x={-STAGE_W * 3} y={tableY - 34} width={STAGE_W * 7} height={CLOTH_DOWN} fill={`url(#${gingham})`} />
      <rect x={-STAGE_W * 3} y={tableY - 34} width={STAGE_W * 7} height={3} fill="rgba(150, 60, 70, 0.18)" />
      <ellipse cx={CX} cy={tableY + 2} rx={46} ry={7} fill="rgba(80, 40, 40, 0.16)" />
      <ellipse cx={CX} cy={tableY} rx={36} ry={7} fill={PORCELAIN} stroke="#dccaa6" strokeWidth={0.9} />
      <ellipse cx={CX} cy={tableY - 1} rx={30} ry={5} fill="none" stroke={GOLD} strokeWidth={0.8} />
      <path d={`M${CX - 14} ${tableY - 2}Q${CX} ${tableY - 22} ${CX - 4.5} ${tableY - 26}H${CX + 4.5}Q${CX} ${tableY - 22} ${CX + 14} ${tableY - 2}Z`} fill="#f1e6d0" stroke="#dccaa6" strokeWidth={0.8} />
      {stem(tableY - 22, plates[0].y, 'foot')}
      {plates.map((p, i) => {
        const ry = p.rx * PLATE_DEPTH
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
})

interface Props {
  books: Book[]
  onShowBook?: (id: string) => void
  /** for tests: the day it opens on */
  now?: Date
}

/**
 * The 🧁 Macarons page (Hanna, 25 December 2026, T-0266): one tiered vintage cake stand per year, a
 * crocheted macaron for every book she finished that year: the newest on the stand, filling the bottom
 * plate first, the older ones in a gift box per month in front of it (D-0165).
 * Each has a face that tells about the book (T-0303, D-0164). Tap a macaron for its label.
 */
export function MacaronsPage({ books: realBooks, onShowBook, now }: Props) {
  const current = (now ?? new Date()).getFullYear()
  const preview = macaronPreview()
  const books = useMemo(() => (import.meta.env.DEV && preview ? macaronDemoBooks(preview, current) : realBooks), [preview, realBooks, current])
  const { shown, earlier, later, setYear } = useYearFlip(books, current)
  const macarons = useMemo(() => macaronsIn(books, shown), [books, shown])
  const { stand: newest, boxes } = useMemo(() => shareOut(macarons), [macarons])
  const stand = useMemo(() => standOf(newest, boxes.length > 0), [newest, boxes])
  /** the month of the opened box */
  const [box, setBox] = useState<number | null>(null)
  const openBox = boxes.find((b) => b.month === box) ?? null
  const table = useRef<HTMLDivElement>(null)
  const boxW = useBoxWidth(table, boxes.length)
  useNoTapThrough(openBox ? `${openBox.month}` : null)
  useEffect(() => setBox(null), [shown])
  // a box that a sync emptied is closed for good: filled again later, it doesn't open by itself (T-0313)
  const boxGone = box !== null && !openBox
  useEffect(() => {
    if (boxGone) setBox(null)
  }, [boxGone])
  const { open, setOpen, cardRef } = useOpenLabel('.macaron', shown)
  const openOne = newest.find((m) => m.book.id === open) ?? null
  const ids = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const gingham = `macaron-gingham-${ids}`
  const yarn = useMacaronYarn()
  const { want } = yarn
  const stageRef = useRef<HTMLDivElement>(null)
  const [stageW, setStageW] = useState(0)
  useLayoutEffect(() => {
    const el = stageRef.current!
    const read = () => setStageW(el.getBoundingClientRect().width)
    read()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  // her books change all the time, what she sees of them here hardly ever
  const looks = macarons.map((m) => yarnKey(m, 'stand') + m.size).join('|')
  useEffect(() => {
    if (stageW) return want([...newest.map((macaron) => ({ macaron, model: 'stand' as const, width: (MACARON_W[macaron.size] * stageW) / STAGE_W })), ...yarnInBoxes(boxes, boxW)], true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [looks, stageW, boxW, want])
  /** what a face says, once for all macarons that say it */
  const words = [...new Set(macarons.map((m) => faceWords(m.face)))].filter(Boolean)
  const wordsId = (said: string) => (said ? `macaron-says-${words.indexOf(said)}-${ids}` : undefined)
  /** on a wide screen the label stands next to the tapped macaron, in px inside the page */
  const [beside, setBeside] = useState<LabelSpot | null>(null)
  const itemRef = useRef<HTMLButtonElement>(null)
  // once the card is drawn, keep it fully inside the page: below or above the macaron when it
  // stands under it, never past the page's top or bottom, and in sight between the tabs and the window's bottom
  useLayoutEffect(() => {
    const card = cardRef.current
    const page = card?.closest('.macaron-page') as HTMLElement | null
    if (!beside || !card || !page) return
    card.style.top = `${placeLabel(beside, card, page)}px`
  }, [beside, open, cardRef])
  const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(2)}%`

  return (
    <div className="dashboard">
    <div className="macaron-page">
      <div className="macaron-scene">
      <svg className="sweet-defs" aria-hidden width="0" height="0">
        <defs>
          <PlainDefs />
          <BoxDefs />
          <pattern id={gingham} width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="18" height="18" fill="#fdf5ef" />
            <rect width="18" height="9" fill="rgba(214, 92, 104, 0.4)" />
            <rect width="9" height="18" fill="rgba(214, 92, 104, 0.4)" />
          </pattern>
        </defs>
      </svg>
      <YearSign title={`Macarons · ${shown}`} earlier={earlier} later={later} onGo={setYear} />
      <div className={boxes.length ? 'macaron-frame has-boxes' : 'macaron-frame'}>
      <div ref={stageRef} className="macaron-stage" role="group" aria-label={`Macarons of ${shown}`}>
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
              aria-describedby={wordsId(faceWords(p.macaron.face))}
              aria-expanded={open === id}
              style={{ left: pct(p.x - p.w / 2, STAGE_W), top: pct(p.y - h - p.w * SINK, stand.height), width: pct(p.w, STAGE_W), zIndex: open === id ? stand.placed.length + 1 : p.z, '--turn': `${p.tilt}deg` } as CSSProperties}
              onClick={(e) => {
                itemRef.current = e.currentTarget
                setBeside(roomBeside() ? labelSpot(e.currentTarget) : null)
                setOpen((o) => (o === id ? null : id))
              }}
            >
              <MacaronToy macaron={p.macaron} model="stand" yarn={yarn} />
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
      {boxes.length > 0 && <GiftBoxes boxes={boxes} width={boxW} table={table} yarn={yarn} onOpen={setBox} />}
      </div>
      {words.map((said) => (
        <span key={said} id={wordsId(said)} hidden>
          {said}
        </span>
      ))}
      {openBox && (
        <BoxOpen
          key={openBox.month}
          box={openBox}
          year={shown}
          yarn={yarn}
          wordsId={wordsId}
          onClose={() => setBox(null)}
          onShowBook={onShowBook}
          itemOf={() => table.current?.querySelector<HTMLElement>(`[data-month="${openBox.month}"]`) ?? null}
        />
      )}
      {openOne && <LabelCard item={openOne} onShowBook={onShowBook} accent="leaf" onClose={() => setOpen(null)} itemOf={() => itemRef.current} cardRef={cardRef} at={beside} picture={<MacaronPortrait macaron={openOne} yarn={yarn} beside={!!beside} />} />}
    </div>
    </div>
  )
}
