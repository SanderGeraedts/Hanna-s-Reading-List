import { AtticArt } from './AtticArt'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { Book } from '#/lib/library'
import type { Holiday } from '#/lib/holidayStore'
import {
  TAPES,
  allIn,
  atticNext,
  atticThings,
  booksIn,
  booksOfMonth,
  fits,
  hintFor,
  makeBox,
  markOf,
  misfit,
  monthLabel,
  packMonth,
  packSuitcase,
  progressKey,
  readPack,
  readPackProgress,
  readyMonths,
  setTape,
  sizeOf,
  snapSpot,
  suitcaseKey,
  suitcaseLabel,
  writePackProgress,
} from '#/lib/packing'
import type { BoxMark, BoxPuzzle, FillerKind, Piece, Spot, Tape } from '#/lib/packing'
import { suitcaseBooks, suitcaseWaiting } from '#/lib/packingHoliday'
import { playChime, playPop } from './gameSound'
import { useSecondTap } from '../useSecondTap'
import { useStillTouch } from './useStillTouch'
import { CARDBOARD, PACK_SHAPES, SUITCASE, bookFile, packFile } from '#/lib/gameArt/names'
import { useBookPicture, useGamePicture, useGamePicturesSoon } from '#/lib/gameArt/pictures'

interface Props {
  /** the way back and the title of Packing: above the attic; in a month the month is the title */
  head?: ReactNode
  books: readonly Book[]
  pack: string[] | undefined
  today: string
  onChange: (change: (now: string[] | undefined) => string[] | undefined) => void
  volume: number
  onShowBook?: (id: string) => void
  /** her holiday (holiday mode): once it is over, a suitcase waits (T-0182) */
  holiday?: Holiday
}

/** Months ready to pack shown before "Show older months" */
const RECENT_MONTHS = 2

/** What she is packing: a month, or the holiday suitcase. */
interface Packing {
  key: string
  tricky: boolean
  /** kept from the start, so packing a suitcase (which then no longer waits) keeps its books and dates */
  title: string
  books: Book[]
  trip?: { f: string; l: string }
}

/**
 * Packing (Hanna, 5 December 2026): the attic with her packed boxes (and suitcases, T-0182), what
 * is ready to pack, and the box she is packing. Opening one asks Cosy or Tricky first.
 */
export function PackingGame({ head, books, pack, today, onChange, volume, onShowBook, holiday }: Props) {
  const ready = readyMonths(books, today)
  const state = readPack(pack)
  const packed = state.months
  // newest month first, the two newest shown and older ones behind a button (UX review, T-0176)
  const toPack = ready.filter((m) => !packed.includes(m)).reverse()
  const suitcase = suitcaseWaiting(holiday, books, today, pack)
  const [playing, setPlaying] = useState<Packing | null>(null)
  const [choosing, setChoosing] = useState<string | null>(null)
  // the second tap of a double one on "Pack it" lands on Cosy or Tricky (T-0296)
  const secondTap = useSecondTap()
  const [older, setOlder] = useState(false)
  const shown = older ? toPack : toPack.slice(0, RECENT_MONTHS)
  const [open, setOpen] = useState<string | null>(null)
  const progress = useMemo(() => readPackProgress(), [playing, choosing])
  /** the way a halfway box was started, or null when it hasn't been */
  const halfway = (key: string): boolean | null => (progress[progressKey(key, true)] ? true : progress[key] ? false : null)

  const titleOf = (key: string) => (key.startsWith('s') && suitcase && suitcaseKey(suitcase.f) === key ? suitcaseLabel(suitcase) : monthLabel(key))
  const booksOf = (key: string) => (key.startsWith('s') ? (suitcase?.books ?? []) : booksOfMonth(books, key))

  const play = (key: string, tricky: boolean) => {
    const trip = key.startsWith('s') && suitcase ? { f: suitcase.f, l: suitcase.l } : undefined
    setPlaying({ key, tricky, title: titleOf(key), books: booksOf(key), ...(trip && { trip }) })
    setChoosing(null)
  }
  const start = (key: string) => {
    const was = halfway(key)
    if (was === null) setChoosing(key)
    else play(key, was)
  }

  if (playing) {
    const isCase = !!playing.trip
    const trip = playing.trip
    const box = makeBox(playing.books, playing.key, { tricky: playing.tricky, holiday: isCase })
    const title = playing.title
    return (
      <PackBox
        key={progressKey(playing.key, playing.tricky)}
        box={box}
        title={`${isCase ? '🧳' : '📦'} ${title}`}
        label={title}
        onBack={() => setPlaying(null)}
        backText={isCase ? '← Packing' : '← All months'}
        tapes={!isCase}
        tape={isCase ? undefined : markOf(pack, playing.key).tape}
        volume={volume}
        onPacked={(mark) =>
          onChange((now) => (trip ? packSuitcase(now, { ...trip, ...mark }) : packMonth(now, playing.key, mark)))
        }
        onTape={(tape) => onChange((now) => setTape(now, playing.key, tape))}
      />
    )
  }

  if (choosing) {
    const isCase = choosing.startsWith('s')
    return (
      <div className="pk-play">
        <button type="button" className="btn page-back" onClick={() => setChoosing(null)}>
          {isCase ? '← Packing' : '← All months'}
        </button>
        <header className="challenges-head">
          <h1>
            {isCase ? '🧳' : '📦'} {titleOf(choosing)}
          </h1>
        </header>
        <p className="pk-choose-q" aria-hidden>
          How would you like to pack it?
        </p>
        <div className="pk-choose" role="group" aria-label="How would you like to pack it?">
          <button type="button" className="pk-mode" onClick={(e) => !secondTap(e) && play(choosing, false)}>
            <strong>☕ Cosy</strong>
            <span>{isCase ? 'A snug suitcase, as always.' : 'A snug box, as always.'}</span>
          </button>
          <button type="button" className="pk-mode" onClick={(e) => !secondTap(e) && play(choosing, true)}>
            <strong>🪢 Tricky</strong>
            <span>An odd shape, fragile things (nothing heavy on top) and fewer fillers. A rope knot on the label.</span>
          </button>
        </div>
      </div>
    )
  }

  const openCase = open?.startsWith('s') ? state.cases.find((c) => suitcaseKey(c.f) === open) : undefined
  const openMark = open && !openCase ? (state.marks[open] ?? {}) : null

  return (
    <div className="pk">
      {head}
      <h2>The attic</h2>
      <div className="pk-attic">
        {/* the attic grows with her boxes (Hanna, 5 Dec 2026): a new thing every second box */}
        <AtticArt part="roof" things={atticThings(pack)} night={nightNow()} />
        {packed.length === 0 && state.cases.length === 0 ? (
          <p className="pk-attic-empty">Your packed boxes will stack up here.</p>
        ) : (
          <ul className="pk-stack">
            {packed.map((m) => {
              const mark = state.marks[m]
              return (
                <li key={m}>
                  <button type="button" className={`pk-crate pk-tape-${mark?.tape ?? 'plain'}${open === m ? ' pk-crate-open' : ''}`} aria-expanded={open === m} onClick={() => setOpen(open === m ? null : m)}>
                    {mark?.tape === 'twine' && <TwineBow />}
                    <span className="pk-label">
                      {monthLabel(m)}
                      <Marks mark={mark} />
                    </span>
                  </button>
                </li>
              )
            })}
            {state.cases.map((c) => {
              const key = suitcaseKey(c.f)
              return (
                <li key={key}>
                  <button type="button" className={`pk-case${open === key ? ' pk-crate-open' : ''}`} aria-expanded={open === key} onClick={() => setOpen(open === key ? null : key)}>
                    <span className="pk-tag">
                      {suitcaseLabel(c)}
                      <Marks mark={c} />
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <AtticArt part="floor" things={atticThings(pack)} night={nightNow()} />
      </div>
      {atticNext(pack) && <p className="muted small-text">{atticNext(pack)}</p>}
      {open && (
        <div className="dash-card pk-contents">
          <h3>{openCase ? `In the suitcase: ${suitcaseLabel(openCase)}` : `In the box: ${monthLabel(open)}`}</h3>
          <ul className="pk-books">
            {(openCase ? suitcaseBooks(openCase, books, today) : booksOfMonth(books, open)).map((b) => (
              <li key={b.id}>
                <span className="pk-swatch" style={{ background: b.color }} aria-hidden />
                {onShowBook ? (
                  <button type="button" className="link-btn" onClick={() => onShowBook(b.id)}>
                    {b.title}
                  </button>
                ) : (
                  b.title
                )}
              </li>
            ))}
          </ul>
          {openMark && <TapePicker tape={openMark.tape} onPick={(tape) => onChange((now) => setTape(now, open, tape))} heading="Re-tape the box" />}
        </div>
      )}
      <h2>Ready to pack</h2>
      {suitcase && (
        <ul className="pk-months">
          <li className="pk-month pk-month-case">
            <span aria-hidden>🧳</span>
            <span>
              <strong>{suitcaseLabel(suitcase)}</strong>{' '}
              <span className="muted small-text">
                {suitcase.books.length} {suitcase.books.length === 1 ? 'book' : 'books'}
              </span>
            </span>
            <button type="button" className="btn primary" onClick={(e) => !secondTap(e) && start(suitcaseKey(suitcase.f))}>
              {halfway(suitcaseKey(suitcase.f)) !== null ? 'Carry on' : 'Pack it'}
              <span className="visually-hidden"> {suitcaseLabel(suitcase)}</span>
            </button>
          </li>
        </ul>
      )}
      {toPack.length > 0 ? (
        <ul className="pk-months">
          {shown.map((m) => {
            const n = booksOfMonth(books, m).length
            return (
              <li key={m} className="pk-month">
                <span aria-hidden>📦</span>
                <span>
                  <strong>{monthLabel(m)}</strong>{' '}
                  <span className="muted small-text">
                    {n} {n === 1 ? 'book' : 'books'}
                  </span>
                </span>
                <button type="button" className="btn primary" onClick={(e) => !secondTap(e) && start(m)}>
                  {halfway(m) !== null ? 'Carry on' : 'Pack it'}
                  <span className="visually-hidden"> {monthLabel(m)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        !suitcase && <p className="muted small-text">Nothing to pack right now. A month is ready from the first day of the next one.</p>
      )}

      {toPack.length > RECENT_MONTHS && (
        <button type="button" className="btn pk-older" aria-expanded={older} onClick={() => setOlder(!older)}>
          {older ? 'Show fewer months' : `Show older months (${toPack.length - RECENT_MONTHS})`}
        </button>
      )}
    </div>
  )
}

/** The rope knot (Tricky) and the gold star (a perfect pack) on a label. */
function Marks({ mark }: { mark: BoxMark | undefined }) {
  if (!mark?.tricky && !mark?.star) return null
  return (
    <>
      {mark.tricky && (
        <span className="pk-mark" role="img" aria-label="Tricky">
          🪢
        </span>
      )}
      {mark.star && (
        <span className="pk-mark" role="img" aria-label="a perfect pack">
          ⭐
        </span>
      )}
    </>
  )
}

/** A twine bow on top of a box in the attic. */
function TwineBow() {
  return (
    <svg className="pk-bow" viewBox="0 0 30 16" aria-hidden focusable="false">
      <path d="M15 8 C 8 0, 2 2, 4 8 C 2 14, 8 16, 15 8 Z M15 8 C 22 0, 28 2, 26 8 C 28 14, 22 16, 15 8 Z" fill="none" stroke="#7a5630" strokeWidth={1.8} />
      <path d="M15 8 l-5 8 M15 8 l5 8" stroke="#7a5630" strokeWidth={1.8} />
      <circle cx={15} cy={8} r={2.2} fill="#7a5630" />
    </svg>
  )
}

/** The tapes to choose from (Hanna, 9 Dec 2026): brown paper tape, three pastel washis, a twine bow. */
function TapePicker({ tape, onPick, heading }: { tape: Tape | undefined; onPick: (t: Tape) => void; heading: string }) {
  return (
    <div className="pk-tapes" role="group" aria-label={heading}>
      <p className="pk-tapes-q">{heading}</p>
      <div className="chips">
        {TAPES.map((t) => (
          <button key={t.id} type="button" className="btn small pk-tape-btn" aria-pressed={tape === t.id} onClick={() => onPick(t.id)}>
            <span className={`pk-tape-swatch pk-tape-${t.id}`} aria-hidden />
            {t.name}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---- packing one box ------------------------------------------------------------------------- */

const C = 24
const GAP = 28
const PADDING = 12

interface Drag {
  id: string
  pointerId: number
  ox: number
  oy: number
  x: number
  y: number
  moved: boolean
}

/** A phone: the table under the box at the box's own width, so the cells come out bigger (T-0176 item 6). */
const NARROW = '(max-width: 640px)'
function subscribeNarrow(l: () => void) {
  const m = globalThis.matchMedia?.(NARROW)
  m?.addEventListener?.('change', l)
  return () => m?.removeEventListener?.('change', l)
}
const useNarrow = () =>
  useSyncExternalStore(
    subscribeNarrow,
    () => !!globalThis.matchMedia?.(NARROW).matches,
    () => false,
  )

/** Lay the pieces still out of the box in rows below it. */
function trayLayout(pieces: readonly Piece[], turned: Record<string, boolean>, width: number, top: number) {
  const out: Record<string, { x: number; y: number }> = {}
  let x = PADDING
  let y = top
  let rowH = 0
  for (const p of pieces) {
    const { w, h } = sizeOf(p, turned[p.id])
    if (x + w * C > width - PADDING && x > PADDING) {
      x = PADDING
      y += rowH + 10
      rowH = 0
    }
    out[p.id] = { x, y }
    x += w * C + 10
    rowH = Math.max(rowH, h * C)
  }
  return { at: out, bottom: y + rowH + PADDING }
}

/**
 * A thing to pack: the picture of a round 3D toy that fills its cells (T-0280, D-0172; Hanna, 31 December 2026: "Pic
 * look goed"), a book in its own colours. Lying and standing are pictures of their own, so the light always comes from
 * above. A plain drawing stands there until the picture is in, and stays when it can't come. The signs that help
 * fitting (the fragile glass, "this way up") are drawn crisp on top of either.
 */
export function PieceArt({ piece, w, h }: { piece: Piece; w: number; h: number }) {
  return (
    <g>
      {piece.kind === 'book' ? <PackedBook piece={piece} w={w} h={h} /> : <PackedThing piece={piece} file={packFile(piece.kind, w, h)} w={w} h={h} />}
      {piece.fragile && <FragileMark x={w * C - 13} />}
      {/* on the globe's wooden base, above its gold line */}
      {piece.upright && <path className="pk-upright" d={`M${(w * C) / 2} ${h * C - 7.8} v-3.5 m-2.1 2.1 l2.1 -2.1 l2.1 2.1`} fill="none" stroke="#fffaf0" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  )
}
function PackedBook({ piece, w, h }: { piece: Piece; w: number; h: number }) {
  return <Toy src={useBookPicture(w, h, piece.colour, piece.accent)} piece={piece} w={w} h={h} />
}
function PackedThing({ piece, file, w, h }: { piece: Piece; file: string; w: number; h: number }) {
  return <Toy src={useGamePicture(file)} piece={piece} w={w} h={h} />
}
function Toy({ src, piece, w, h }: { src: string | null; piece: Piece; w: number; h: number }) {
  return (
    <g data-toy={src ? 'picture' : 'plain'} filter="url(#pk-lift)">
      {src ? <image href={src} width={w * C} height={h * C} preserveAspectRatio="none" /> : plainPiece(piece, w * C, h * C)}
    </g>
  )
}

const EDGE = 'rgba(60,40,60,0.45)'

/** The plain drawing: each with a darker edge, so where it ends is easy to see. */
function plainPiece(piece: Piece, W: number, H: number): ReactNode {
  const flat = W >= H
  switch (piece.kind) {
    case 'book':
      return (
        <>
          <rect x={1} y={1} width={W - 2} height={H - 2} rx={3} fill={piece.colour} stroke={EDGE} strokeWidth={1.5} />
          {flat ? <rect x={W - 9} y={3} width={6} height={H - 6} rx={1} fill="#fffaf0" opacity={0.85} /> : <rect x={3} y={H - 9} width={W - 6} height={6} rx={1} fill="#fffaf0" opacity={0.85} />}
          {piece.accent && (flat ? <rect x={10} y={2} width={4} height={H - 4} fill={piece.accent} /> : <rect x={2} y={10} width={W - 4} height={4} fill={piece.accent} />)}
        </>
      )
    case 'mug':
      return (
        <>
          <path d={`M${W - 12} ${14} q10 0 10 ${(H - 20) / 2} t-10 ${(H - 20) / 2}`} fill="none" stroke={piece.colour} strokeWidth={4} />
          <rect x={6} y={8} width={W - 18} height={H - 12} rx={5} fill={piece.colour} stroke={EDGE} />
          <path d={`M${W / 2 - 6} 6 q-3 -3 0 -5 M${W / 2} 6 q-3 -3 0 -5`} stroke="rgba(120,100,110,0.5)" fill="none" />
        </>
      )
    case 'teacup':
      return (
        <>
          <ellipse cx={W / 2} cy={H - 7} rx={W / 2 - 3} ry={4} fill="#fffaf0" stroke={EDGE} />
          <path d={`M${W - 14} ${H / 2 - 1} q7 0 5 6 q-2 4 -6 3`} fill="none" stroke={piece.colour} strokeWidth={3} />
          <path d={`M8 ${H / 2 - 4} h${W - 22} q0 ${H / 2 - 4} -${(W - 22) / 2} ${H / 2 - 4} q-${(W - 22) / 2} 0 -${(W - 22) / 2} -${H / 2 - 4} z`} fill={piece.colour} stroke={EDGE} />
        </>
      )
    case 'globe':
      return (
        <>
          <circle cx={W / 2} cy={H / 2 - 3} r={W / 2 - 2} fill={piece.colour} stroke={EDGE} />
          <path d={`M${W / 2 - 4} ${H / 2 + 2} l4 -6 l4 6 z`} fill="#86a88a" />
          <circle cx={W / 2 - 3} cy={H / 2 - 6} r={1.4} fill="#fff" />
          <circle cx={W / 2 + 3} cy={H / 2 - 1} r={1.2} fill="#fff" />
          <rect x={3} y={H / 2 + W / 2 - 4} width={W - 6} height={12} rx={2} fill="#a87a5a" stroke={EDGE} />
        </>
      )
    case 'hat':
      return (
        <>
          <ellipse cx={W / 2} cy={H * 0.62} rx={W / 2 - 2} ry={H * 0.18} fill={piece.colour} stroke={EDGE} />
          <path d={`M${W * 0.28} ${H * 0.6} q0 -${H * 0.42} ${W * 0.22} -${H * 0.42} q${W * 0.22} 0 ${W * 0.22} ${H * 0.42} z`} fill={piece.colour} stroke={EDGE} />
          <rect x={W * 0.28} y={H * 0.48} width={W * 0.44} height={4} fill="#d98fa0" />
        </>
      )
    case 'sunglasses': {
      // two lenses on a bridge, along the long side
      const L = flat ? W : H
      return (
        <g fill="#46506a" stroke={piece.colour} strokeWidth={2}>
          {[L * 0.3, L * 0.7].map((c) => (flat ? <ellipse key={c} cx={c} cy={H / 2} rx={L * 0.17} ry={H / 2 - 3} /> : <ellipse key={c} cx={W / 2} cy={c} rx={W / 2 - 3} ry={L * 0.17} />))}
          <path d={flat ? `M${L * 0.47} ${H / 2} h${L * 0.06}` : `M${W / 2} ${L * 0.47} v${L * 0.06}`} />
        </g>
      )
    }
    case 'passport':
      return (
        <>
          <rect x={3} y={3} width={W - 6} height={H - 6} rx={2} fill={piece.colour} stroke="rgba(30,30,60,0.5)" />
          <circle cx={W / 2} cy={H / 2} r={Math.min(W, H) / 2 - 8} fill="none" stroke="#e0c070" strokeWidth={1.5} />
        </>
      )
    case 'candle':
      return flat ? (
        <>
          <rect x={4} y={5} width={W - 14} height={H - 10} rx={3} fill={piece.colour} stroke="#d8bd78" />
          <path d={`M${W - 8} 12 q2 -5 7 0 q-5 5 -7 0`} fill="#f2a06b" />
        </>
      ) : (
        <>
          <rect x={5} y={10} width={W - 10} height={H - 14} rx={3} fill={piece.colour} stroke="#d8bd78" />
          <path d={`M${W / 2} 9 q-4 -4 0 -8 q4 4 0 8`} fill="#f2a06b" />
        </>
      )
    case 'bookmark':
      return (
        <>
          {flat ? <rect x={4} y={H / 2 - 5} width={W - 14} height={10} rx={2} fill={piece.colour} stroke={EDGE} strokeWidth={0.8} /> : <rect x={W / 2 - 5} y={10} width={10} height={H - 14} rx={2} fill={piece.colour} stroke={EDGE} strokeWidth={0.8} />}
          <path d={flat ? `M${W - 10} ${H / 2} l7 -4 v8 z` : `M${W / 2} 10 l-4 -7 h8 z`} fill="#9b6fd6" />
        </>
      )
  }
}

/** The little "fragile" glass on a fragile thing, on a paper tag in its corner. */
function FragileMark({ x }: { x: number }) {
  return (
    <g className="pk-fragile" transform={`translate(${x} 0)`}>
      <rect width={13} height={13} rx={3.5} fill="#fffaf0" stroke="#c0446a" strokeWidth={0.7} />
      <path d="M4 2.5 h5 q0 3.6 -2.5 4.4 v3.2 M4 2.5 q0 3.6 2.5 4.4 M4.6 10.4 h3.8" fill="none" stroke="#c0446a" strokeWidth={1.2} strokeLinecap="round" />
    </g>
  )
}

/** A tape band down the middle of a closed lid or box. */
function TapeBand({ tape, x, y, w, h }: { tape: Tape | undefined; x: number; y: number; w: number; h: number }) {
  const cx = x + w / 2
  if (tape === 'twine')
    return (
      <g>
        <path d={`M${cx - 4} ${y} V${y + h} M${cx + 4} ${y} V${y + h}`} stroke="#8a6a3f" strokeWidth={2} />
        <path d={`M${cx} ${y + 6} c-12 -10 -20 -2 -14 4 c6 6 14 0 14 -4 z M${cx} ${y + 6} c12 -10 20 -2 14 4 c-6 6 -14 0 -14 -4 z`} fill="none" stroke="#7a5630" strokeWidth={2} />
      </g>
    )
  const fill = tape === 'brown' ? '#b07a45' : tape === 'dots' ? 'url(#pk-dots)' : tape === 'stripes' ? 'url(#pk-stripes)' : tape === 'checks' ? 'url(#pk-checks)' : '#c28f5a'
  return <rect x={cx - (tape ? 8 : 3)} y={y} width={tape ? 16 : 6} height={h} fill={fill} />
}

interface BoxProps {
  box: BoxPuzzle
  /** the heading: "📦 November 2026" */
  title: string
  /** what the label on the lid says */
  label: string
  volume: number
  onBack: () => void
  backText: string
  /** packed: Tricky's knot and the star for a perfect pack go with it */
  onPacked: (mark: BoxMark) => void
  /** a month's box gets a tape after packing (a suitcase doesn't) */
  tapes: boolean
  tape?: Tape
  onTape: (tape: Tape) => void
}

/**
 * One box (Hanna, 5 December 2026): drag each piece into the box, or tap it and then the spot for
 * its top-left corner; ↻ Turn (or R) lays it the other way. Enter on a piece, then the arrow keys
 * and Enter on the box, works too. A piece that doesn't fit slides back (one dropped about a cell
 * off snaps to the nearest spot where it fits); one dragged out of the box goes back to the table.
 * No timer. Every piece in: the lid closes with a gold star; once every book is in she may close
 * the lid without the rest (no star). Then she picks a tape (T-0182).
 */
export function PackBox({ box, title, label, volume, onBack, backText, onPacked, tapes, tape, onTape }: BoxProps) {
  const saveKey = progressKey(box.month, box.tricky)
  const [placed, setPlaced] = useState<Record<string, Spot>>(() => {
    const saved = readPackProgress()[saveKey] ?? {}
    const ok: Record<string, Spot> = {}
    for (const p of box.pieces) if (saved[p.id] && fits(box, ok, p.id, saved[p.id])) ok[p.id] = saved[p.id]
    return ok
  })
  const [turned, setTurned] = useState<Record<string, boolean>>(() => ({ ...box.startTurned }))
  const [selected, setSelected] = useState<string | null>(null)
  const [cursor, setCursor] = useState({ x: 0, y: 0 })
  const [drag, setDrag] = useState<Drag | null>(null)
  const [hint, setHint] = useState<{ id: string; spot: Spot } | null>(null)
  const [said, setSaid] = useState('')
  const [done, setDone] = useState<null | { star: boolean }>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  useStillTouch(svgRef, '.pk-svg:not(.pk-done) .pk-piece')
  // every thing in this box, the other way round too, so turning one shows it at once
  useGamePicturesSoon(box.pieces.flatMap((p) => (p.kind === 'book' ? [bookFile(p.w, p.h), bookFile(p.h, p.w)] : PACK_SHAPES[p.kind].map(([w, h]) => packFile(p.kind as FillerKind, w, h)))))
  const boxRef = useRef<SVGGElement>(null)
  const saidRef = useRef<HTMLParagraphElement>(null)
  const pieceRefs = useRef(new Map<string, SVGGElement>())
  const justDragged = useRef(false)
  const narrow = useNarrow()

  const width = Math.max(box.w, narrow ? 5 : 12) * C + 2 * PADDING
  const boxX = (width - box.w * C) / 2
  const boxY = PADDING + 18
  const out = box.pieces.filter((p) => !placed[p.id])
  const tray = trayLayout(out, turned, width, boxY + box.h * C + GAP)
  const height = done ? boxY + box.h * C + PADDING + 30 : tray.bottom
  const blocked = useMemo(() => new Set(box.blocked ?? []), [box.blocked])
  const lampCells = box.lamp ? new Set([0, 1].flatMap((dy) => [0, 1].map((dx) => (box.lamp!.y + dy) * box.w + box.lamp!.x + dx))) : new Set<number>()
  const canClose = !done && booksIn(box, placed) && !allIn(box, placed)

  useEffect(() => {
    if (!done) writePackProgress(saveKey, placed)
  }, [placed, done, saveKey])

  const pieceOf = (id: string) => box.pieces.find((p) => p.id === id)!
  const cap = (s: string) => `${s[0].toUpperCase()}${s.slice(1)}`
  const nameOf = (p: Piece) => `${p.kind === 'book' ? `Book: ${p.label}` : p.label}${p.fragile ? ', fragile' : ''}${p.upright ? ', this way up' : ''}`

  const finish = (all: boolean) => {
    const star = all
    setDone({ star })
    setSelected(null)
    setHint(null)
    setSaid(star ? `A perfect pack! The lid is on: ${label}.` : `Packed! The lid is on: ${label}.`)
    playChime(volume)
    writePackProgress(saveKey, null)
    onPacked({ ...(box.tricky && { tricky: true as const }), ...(star && { star: true as const }) })
  }

  /** Put a piece with its top-left at this cell: true when it fits. */
  const placeAt = (id: string, spot: Spot): boolean => {
    const rest = { ...placed }
    delete rest[id]
    const piece = pieceOf(id)
    const why = misfit(box, rest, id, spot)
    if (why) {
      setSaid(
        why === 'heavy'
          ? piece.fragile
            ? `${cap(piece.label)} is fragile: nothing heavy on top of it.`
            : `Not on top of something fragile: books are heavy.`
          : why === 'upright'
            ? `This way up: ${piece.label} stays standing.`
            : `${cap(piece.label)} doesn't fit there.`,
      )
      return false
    }
    const next = { ...rest, [id]: spot }
    setPlaced(next)
    setSelected(null)
    if (hint?.id === id) setHint(null)
    playPop(volume)
    if (allIn(box, next)) finish(true)
    else {
      const left = box.pieces.filter((p) => !next[p.id]).length
      setSaid(booksIn(box, next) ? `${cap(piece.label)} is in. All the books are in: pack the rest for a ⭐, or close the lid.` : `${cap(piece.label)} is in. ${left} to go.`)
    }
    return true
  }

  const takeOut = (id: string) => {
    const next = { ...placed }
    delete next[id]
    setPlaced(next)
    setSaid(`${pieceOf(id).label} is back on the table.`)
  }

  const turn = (id: string) => {
    const p = pieceOf(id)
    if (p.upright) {
      setSaid(`This way up: ${p.label} stays standing.`)
      return
    }
    const now = !turned[id]
    const at = placed[id]
    if (at) {
      const rest = { ...placed }
      delete rest[id]
      const spot = { ...at, r: now }
      if (!fits(box, rest, id, spot)) {
        setSaid('No room to turn it here.')
        return
      }
      setPlaced({ ...rest, [id]: spot })
    }
    setTurned({ ...turned, [id]: now })
    setSaid(`${p.label} turned.`)
  }

  const toSvg = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM?.()
    if (!svg || !m) return null
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }

  const posOf = (p: Piece) => {
    const at = placed[p.id]
    if (at) return { x: boxX + at.x * C, y: boxY + at.y * C }
    return tray.at[p.id] ?? { x: 0, y: 0 }
  }

  const onDown = (p: Piece, e: ReactPointerEvent<SVGGElement>) => {
    if (done) return
    const pt = toSvg(e)
    if (!pt) return
    const pos = posOf(p)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ id: p.id, pointerId: e.pointerId, ox: pt.x - pos.x, oy: pt.y - pos.y, x: pos.x, y: pos.y, moved: false })
  }
  const onMove = (e: ReactPointerEvent<SVGGElement>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const pt = toSvg(e)
    if (!pt) return
    const x = pt.x - drag.ox
    const y = pt.y - drag.oy
    setDrag({ ...drag, x, y, moved: drag.moved || Math.hypot(x - drag.x, y - drag.y) > 4 })
  }
  const onUp = (p: Piece, e: ReactPointerEvent<SVGGElement>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const d = drag
    setDrag(null)
    if (!d.moved) return
    justDragged.current = true
    // no click comes after a drag with a finger: forget it soon, or the next tap would do nothing
    setTimeout(() => (justDragged.current = false), 0)
    const fx = (d.x - boxX) / C
    const fy = (d.y - boxY) / C
    const r = !!turned[p.id]
    const { w, h } = sizeOf(p, r)
    const overBox = d.x + (w * C) / 2 > boxX && d.x + (w * C) / 2 < boxX + box.w * C && d.y + (h * C) / 2 > boxY && d.y + (h * C) / 2 < boxY + box.h * C
    if (overBox) {
      // about a cell off: the nearest spot where it fits (T-0176 item 6)
      const rest = { ...placed }
      delete rest[p.id]
      placeAt(p.id, snapSpot(box, rest, p.id, fx, fy, r) ?? { x: Math.round(fx), y: Math.round(fy), r })
    } else if (placed[p.id]) takeOut(p.id)
  }

  const select = (id: string) => {
    if (done) return
    const on = selected === id ? null : id
    setSelected(on)
    if (on) setSaid(`${pieceOf(id).label} picked up. Tap where its top-left corner goes${pieceOf(id).upright ? '' : ', or ↻ Turn it'}.`)
    else setSaid('')
  }
  const onPieceClick = (id: string) => {
    if (justDragged.current) {
      justDragged.current = false
      return
    }
    select(id)
  }
  const onPieceKey = (id: string, e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault()
      turn(id)
      return
    }
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    select(id)
    if (selected !== id) requestAnimationFrame(() => boxRef.current?.focus())
  }

  const onBoxClick = (e: ReactMouseEvent<SVGGElement>) => {
    if (!selected) return
    const pt = toSvg(e)
    const cell = pt ? { x: Math.floor((pt.x - boxX) / C), y: Math.floor((pt.y - boxY) / C) } : cursor
    placeAt(selected, { ...cell, r: !!turned[selected] })
  }
  const onBoxKey = (e: KeyboardEvent<SVGGElement>) => {
    const by: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    if (by[e.key]) {
      e.preventDefault()
      setCursor((c) => ({ x: Math.max(0, Math.min(box.w - 1, c.x + by[e.key][0])), y: Math.max(0, Math.min(box.h - 1, c.y + by[e.key][1])) }))
      return
    }
    if (!selected) return
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault()
      turn(selected)
    } else if (e.key === 'Escape') {
      setSelected(null)
      setSaid('')
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      const id = selected
      if (placeAt(id, { ...cursor, r: !!turned[id] })) {
        const nextPiece = box.pieces.find((p) => p.id !== id && !placed[p.id])
        if (nextPiece) requestAnimationFrame(() => pieceRefs.current.get(nextPiece.id)?.focus())
      }
    }
  }

  const showHint = () => {
    const h = hintFor(box, placed)
    if (!h) {
      if (!out.length) return
      setSaid(`No room left for ${out[0].label}. Take something out and pack it another way${canClose ? ', or close the lid' : ''}.`)
      // nothing glows in the box this time, and on a phone the words are under it: bring them into view
      const reduce = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      requestAnimationFrame(() => saidRef.current?.scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }))
      return
    }
    setHint(h)
    setTurned((t) => ({ ...t, [h.id]: h.spot.r }))
    setSaid(`Try ${pieceOf(h.id).label}: the glowing outline shows where.`)
  }

  const hintPiece = hint ? pieceOf(hint.id) : null
  const hintSize = hintPiece && hint ? sizeOf(hintPiece, hint.spot.r) : null
  const sel = selected ? pieceOf(selected) : null
  const crate = box.suitcase ? SUITCASE : CARDBOARD
  const lidMarks = `${box.tricky ? ' 🪢' : ''}${done?.star ? ' ⭐' : ''}`
  const labelW = Math.min(box.w * C + 8, Math.max(120, (label.length + lidMarks.length) * 7.2 + 16))
  // a holiday's name on a small suitcase was cut off at both ends: its letters get smaller instead (T-0296)
  const labelFont = Math.min(13, (13 * (labelW - 12)) / ((label.length + lidMarks.length) * 7.2))

  return (
    <div className="pk-play">
      <button type="button" className="btn page-back" onClick={onBack}>
        {backText}
      </button>
      <header className="challenges-head">
        <h1>
          {title}
          {box.tricky && (
            <span className="pk-mark" role="img" aria-label="Tricky">
              {' '}
              🪢
            </span>
          )}
        </h1>
        {!done && (
          <div className="pk-controls">
            {sel && !sel.upright && (
              <button type="button" className="btn" onClick={() => turn(sel.id)}>
                ↻ Turn
              </button>
            )}
            {sel && placed[sel.id] && (
              <button type="button" className="btn" onClick={() => takeOut(sel.id)}>
                Take it out
              </button>
            )}
            <button type="button" className="btn" onClick={showHint}>
              💡 Hint
            </button>
            {canClose && (
              <button type="button" className="btn" onClick={() => finish(false)}>
                Close the lid
              </button>
            )}
          </div>
        )}
      </header>
      <p className="muted small-text tidy-play-line">
        {done ? 'All packed.' : `${out.length} of ${box.pieces.length} things still to pack.${box.tricky ? ' Fragile things: nothing heavy on top.' : ''}`}
      </p>
      <svg ref={svgRef} className={`pk-svg${done ? ' pk-done' : ''}`} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={`The ${box.suitcase ? 'suitcase' : 'box'} for ${label}`}>
        <defs>
          {/* the shadow under a toy, and the box: lighter from above, its inside a little darker at the top */}
          <filter id="pk-lift" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="1.2" stdDeviation="1.1" floodColor="#50301e" floodOpacity="0.32" />
          </filter>
          <linearGradient id="pk-crate" x2="0" y2="1">
            <stop stopColor={box.suitcase ? '#84bab2' : '#e6bd8d'} />
            <stop offset="1" stopColor={box.suitcase ? '#619990' : '#cf9f6e'} />
          </linearGradient>
          <linearGradient id="pk-inside" x2="0" y2="1">
            <stop stopColor={box.suitcase ? '#e2cfb4' : '#e3c194'} />
            <stop offset="0.16" stopColor={box.suitcase ? '#f4e4cd' : '#f3dcb8'} />
            <stop offset="1" stopColor={box.suitcase ? '#f9eddb' : '#f7e5c8'} />
          </linearGradient>
          <pattern id="pk-dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#f7c6d8" />
            <circle cx="4" cy="4" r="1.6" fill="#fffaf0" />
          </pattern>
          <pattern id="pk-stripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="#bfe8d4" />
            <rect width="4" height="8" fill="#e9f8f0" />
          </pattern>
          <pattern id="pk-checks" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#d9c8f2" />
            <rect width="4" height="4" fill="#efe6fb" />
            <rect x="4" y="4" width="4" height="4" fill="#efe6fb" />
          </pattern>
        </defs>
        <rect x={boxX - 8} y={boxY - 8} width={box.w * C + 16} height={box.h * C + 16} rx={box.suitcase ? 13 : 9} fill="url(#pk-crate)" filter="url(#pk-lift)" />
        <g
          ref={boxRef}
          className="pk-box"
          role="button"
          tabIndex={done ? -1 : 0}
          aria-label={`The ${box.suitcase ? 'suitcase' : 'box'}, ${box.w} by ${box.h}${box.tricky ? ', an odd shape with a lamp in the corner' : ''}. Corner at column ${cursor.x + 1}, row ${cursor.y + 1}${sel ? `: Enter puts ${sel.label} here` : ''}`}
          onClick={onBoxClick}
          onKeyDown={onBoxKey}
        >
          <rect x={boxX} y={boxY} width={box.w * C} height={box.h * C} rx={3} fill="url(#pk-inside)" />
          {Array.from({ length: box.w - 1 }, (_, i) => (
            <path key={`v${i}`} d={`M${boxX + (i + 1) * C} ${boxY} V${boxY + box.h * C}`} className="pk-gridline" />
          ))}
          {Array.from({ length: box.h - 1 }, (_, i) => (
            <path key={`h${i}`} d={`M${boxX} ${boxY + (i + 1) * C} H${boxX + box.w * C}`} className="pk-gridline" />
          ))}
          {/* Tricky: the crate's odd shape and dividers, in the crate's own wood, and the lamp's corner */}
          {[...blocked].map((cell) =>
            lampCells.has(cell) ? null : <Divider key={`k${cell}`} file={box.suitcase ? 'pack-divider-case' : 'pack-divider'} x={boxX + (cell % box.w) * C} y={boxY + Math.floor(cell / box.w) * C} colour={crate} />,
          )}
          {box.lamp && <LampArt x={boxX + box.lamp.x * C} y={boxY + box.lamp.y * C} />}
          <rect className="pk-cursor" x={boxX + cursor.x * C + 2} y={boxY + cursor.y * C + 2} width={C - 4} height={C - 4} rx={3} />
        </g>
        {hint && hintSize && <rect className="pk-hint" x={boxX + hint.spot.x * C} y={boxY + hint.spot.y * C} width={hintSize.w * C} height={hintSize.h * C} rx={4} />}
        {!done && (
          <text x={width / 2} y={boxY + box.h * C + GAP - 8} textAnchor="middle" className="pk-table-text">
            {out.length ? 'On the table' : ''}
          </text>
        )}
        {box.pieces.map((p) => {
          if (done && !placed[p.id]) return null
          const isTurned = placed[p.id] ? placed[p.id].r : !!turned[p.id]
          const { w, h } = sizeOf(p, isTurned)
          const dragging = drag?.id === p.id && drag.moved
          const pos = dragging ? { x: drag.x, y: drag.y } : posOf(p)
          const cls = ['pk-piece', dragging ? 'pk-dragging' : '', selected === p.id ? 'pk-selected' : '', hint?.id === p.id ? 'pk-hinted' : '', placed[p.id] ? 'pk-in' : ''].filter(Boolean).join(' ')
          return (
            <g
              key={p.id}
              ref={(el) => {
                if (el) pieceRefs.current.set(p.id, el)
                else pieceRefs.current.delete(p.id)
              }}
              className={cls}
              style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
              role="button"
              tabIndex={done ? -1 : 0}
              aria-label={`${nameOf(p)}, ${w} by ${h}${placed[p.id] ? ', in the box' : ''}`}
              aria-pressed={selected === p.id}
              onPointerDown={(e) => onDown(p, e)}
              onPointerMove={onMove}
              onPointerUp={(e) => onUp(p, e)}
              onPointerCancel={() => setDrag(null)}
              onClick={() => onPieceClick(p.id)}
              onKeyDown={(e) => onPieceKey(p.id, e)}
            >
              <rect className="pk-grab" x={-2} y={-2} width={w * C + 4} height={h * C + 4} rx={5} />
              <PieceArt piece={p} w={w} h={h} />
            </g>
          )
        })}
        {done && (
          <g className="pk-lid">
            <rect x={boxX - 10} y={boxY - 10} width={box.w * C + 20} height={box.h * C + 20} rx={box.suitcase ? 12 : 5} fill={crate} />
            {box.suitcase ? (
              <path d={`M${boxX - 10} ${boxY + (box.h * C) / 2} H${boxX + box.w * C + 10}`} stroke="#4f8a82" strokeWidth={8} />
            ) : (
              <TapeBand tape={tape} x={boxX} y={boxY - 10} w={box.w * C} h={box.h * C + 20} />
            )}
            <rect x={boxX + (box.w * C) / 2 - labelW / 2} y={boxY + (box.h * C) / 2 - 14} width={labelW} height={28} rx={4} fill="#fffaf0" />
            <text x={boxX + (box.w * C) / 2} y={boxY + (box.h * C) / 2 + 5} textAnchor="middle" className="pk-lid-label" style={{ fontSize: labelFont }}>
              {label}
              {lidMarks}
            </text>
          </g>
        )}
      </svg>
      <p ref={saidRef} className="small-text tidy-said" role="status" aria-live="polite">
        {said}
      </p>
      {done && (
        <div className="dash-card tidy-finished">
          <p>
            <strong>{done.star ? '⭐ A perfect pack!' : 'Packed!'}</strong>{' '}
            {done.star ? `Every cell filled, nothing left out. ${label} is in the attic.` : `${label} is in the attic.`}
          </p>
          {tapes && <TapePicker tape={tape} onPick={onTape} heading="Pick a tape for the box" />}
          <div className="chips">
            <button type="button" className="btn primary" onClick={onBack}>
              To the attic
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** One closed cell of a Tricky box: a cushion of cardboard, or of the suitcase's green. */
function Divider({ file, x, y, colour }: { file: string; x: number; y: number; colour: string }) {
  const src = useGamePicture(file)
  return src ? <image className="pk-blocked" href={src} x={x} y={y} width={C} height={C} /> : <rect className="pk-blocked" x={x} y={y} width={C} height={C} fill={colour} />
}

/** Tricky's lamp in the box's corner (2 by 2 cells). */
function LampArt({ x, y }: { x: number; y: number }) {
  const S = 2 * C
  const src = useGamePicture('pack-lamp')
  if (src) return <image className="pk-lamp" href={src} x={x} y={y} width={S} height={S} filter="url(#pk-lift)" />
  return (
    <g className="pk-lamp" aria-hidden>
      <rect x={x} y={y} width={S} height={S} fill="#efe2cc" />
      <ellipse cx={x + S / 2} cy={y + S - 4} rx={10} ry={3} fill="#9a7452" />
      <rect x={x + S / 2 - 1.5} y={y + 18} width={3} height={S - 22} fill="#9a7452" />
      <path d={`M${x + S / 2 - 13} ${y + 20} L${x + S / 2 - 7} ${y + 5} H${x + S / 2 + 7} L${x + S / 2 + 13} ${y + 20} Z`} fill="#f6d77e" stroke="#c99a4a" />
    </g>
  )
}

/** Night in the attic's round window: from 8 in the evening to 7 in the morning. */
function nightNow() {
  const h = new Date().getHours()
  return h >= 20 || h < 7
}
