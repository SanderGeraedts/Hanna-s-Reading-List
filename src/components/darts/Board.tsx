import { useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { BOARD_ORDER, BULL, BULL_GOALS, GOALS, RINGS, dartboard, segmentLabel, swapGoal as swapBoard, swapOffers } from '#/lib/darts/board'
import type { Board, BoardSwaps, SegmentState } from '#/lib/darts/board'
import { DART_EDGE, DART_INK } from '#/lib/darts/dartColours'
import { BOARD_R, boardDarts } from '#/lib/darts/boardDarts'
import type { BoardDart } from '#/lib/darts/boardDarts'
import { confetti } from '../Confetti'

/**
 * The Dartboard card (T-0151 *Design* §1): this year's board of reading goals.
 * Every segment is a button (clockwise from 20); a tap opens its goal sheet,
 * where a segment with no ring reached on this year's board can be swapped.
 */

/**
 * A normal dartboard's colours (Hanna, 29 November: not pastels): black and cream singles, red
 * and green doubles and trebles in turn (red on the black segments), a green outer bull and a red
 * bullseye, silver wires and a black rim with white numbers. Her darts carry the pastels.
 */
export const BOARD_COLOURS = {
  face: ['#1c1a1d', '#f1e6c8'] as const,
  ring: ['#c8372d', '#2f8a4c'] as const,
  double: '#c8372d',
  treble: '#c8372d',
  outerBull: '#2f8a4c',
  bull: '#c8372d',
  wire: '#b9bcc2',
  rim: '#141214',
  number: '#ffffff',
}

/** The pastel board the darts look's medals keep (D-0119): only the dartboard itself turned classic. */
export const PASTEL_BOARD = {
  face: ['#d9c9f0', '#fbf6ec'] as const,
  double: '#b5e3d0',
  treble: '#f6c6d6',
  outerBull: '#b5e3d0',
  bull: '#f6c6d6',
  wire: '#8f7bb0',
}

const R = BOARD_R
const rad = (deg: number) => (deg * Math.PI) / 180
/** Angle (degrees, clockwise from the top) of the centre of the segment at clockwise position i. */
const centre = (i: number) => i * 18

function arc(r1: number, r2: number, a1: number, a2: number) {
  const p = (r: number, a: number) => `${(r * Math.sin(rad(a))).toFixed(2)} ${(-r * Math.cos(rad(a))).toFixed(2)}`
  return `M ${p(r1, a1)} L ${p(r2, a1)} A ${r2} ${r2} 0 0 1 ${p(r2, a2)} L ${p(r1, a2)} A ${r1} ${r1} 0 0 0 ${p(r1, a1)} Z`
}

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** The board's drawing, shared by the card (buttons) and the room's wall board (a picture). */
export function BoardSvg({
  board,
  dart,
  onPick,
  interactive,
}: {
  board: Board
  /** her flights' colour, for the tiny dart on a treble */
  dart: string
  onPick?: (s: SegmentState, el: SVGGElement) => void
  interactive?: boolean
}) {
  const bySeg = board.segments
  // a goal hit shows as its dart (one per goal hit, boardDarts); the board keeps its colours
  const darts = boardDarts(board, dart)
  return (
    <svg viewBox="-122 -122 244 244" className="dart-board-svg" role={interactive ? 'group' : 'img'} aria-label={interactive ? `Dartboard ${board.year}` : `Dartboard ${board.year}, score ${board.score}`}>
      <circle r={R.rim} fill={BOARD_COLOURS.rim} />
      <circle r={R.doubleOut + 0.6} fill="none" stroke={BOARD_COLOURS.wire} strokeWidth="1" />
      {BOARD_ORDER.map((n, i) => {
        const s = bySeg[n - 1]
        const a1 = centre(i) - 9
        const a2 = centre(i) + 9
        const face = BOARD_COLOURS.face[i % 2]
        const ring = BOARD_COLOURS.ring[i % 2]
        const props = interactive
          ? {
              role: 'button',
              tabIndex: 0,
              'aria-label': segmentLabel(s),
              onClick: (e: React.MouseEvent<SVGGElement>) => onPick?.(s, e.currentTarget),
              onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onPick?.(s, e.currentTarget)
                }
              },
            }
          : {}
        const tx = R.numbers * Math.sin(rad(centre(i)))
        const ty = -R.numbers * Math.cos(rad(centre(i)))
        return (
          <g key={n} className="dart-seg" {...props}>
            <path d={arc(R.outer, R.trebleIn, a1, a2)} fill={face} />
            <path d={arc(R.trebleIn, R.trebleOut, a1, a2)} fill={ring} stroke={BOARD_COLOURS.wire} strokeWidth="0.4" />
            <path d={arc(R.trebleOut, R.doubleIn, a1, a2)} fill={face} />
            <path d={arc(R.doubleIn, R.doubleOut, a1, a2)} fill={ring} stroke={BOARD_COLOURS.wire} strokeWidth="0.4" />
            <path className="dart-seg-outline" d={arc(R.outer, R.doubleOut, a1, a2)} fill="none" stroke={BOARD_COLOURS.wire} strokeWidth="0.6" />
            <text x={tx} y={ty} className="dart-board-number" fill={BOARD_COLOURS.number} textAnchor="middle" dominantBaseline="central" aria-hidden>
              {n}
            </text>
          </g>
        )
      })}
      {(() => {
        const s = bySeg[BULL]
        const props = interactive
          ? {
              role: 'button',
              tabIndex: 0,
              'aria-label': segmentLabel(s),
              onClick: (e: React.MouseEvent<SVGGElement>) => onPick?.(s, e.currentTarget),
              onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onPick?.(s, e.currentTarget)
                }
              },
            }
          : {}
        return (
          <g className="dart-seg" {...props}>
            <circle r={R.outer} fill={BOARD_COLOURS.outerBull} stroke={BOARD_COLOURS.wire} strokeWidth="0.6" />
            <circle r={R.bull} fill={BOARD_COLOURS.bull} stroke={BOARD_COLOURS.wire} strokeWidth="0.6" />
            <circle className="dart-seg-outline" r={R.outer} fill="none" />
          </g>
        )
      })()}
      {/* the darts on top, never catching a tap: the segment under each stays its button */}
      <g className="board-darts" pointerEvents="none" aria-hidden>
        {darts.map((d) => (
          <BoardDartMark key={`${d.number}-${d.ring}`} dart={d} />
        ))}
      </g>
    </svg>
  )
}

/**
 * One dart (T-0153): a dark plum shaft and barrel with a cream edge, so it shows on black and on
 * cream alike, and her flight in a strong pastel with a dark outline inside a cream edge. Drawn tip at the origin along
 * +y (17 units long), then turned into place.
 */
function BoardDartMark({ dart }: { dart: BoardDart }) {
  return (
    <g className="board-dart" transform={`translate(${dart.x.toFixed(2)} ${dart.y.toFixed(2)}) rotate(${dart.rotate.toFixed(1)})`}>
      <line x1="0" y1="0.6" x2="0" y2="12" stroke={DART_EDGE} strokeWidth="3" strokeLinecap="round" />
      <line x1="0" y1="0.6" x2="0" y2="12" stroke={DART_INK} strokeWidth="1.7" strokeLinecap="round" />
      <rect x="-1.6" y="2" width="3.2" height="5.2" rx="1.2" fill={DART_INK} stroke={DART_EDGE} strokeWidth="0.5" />
      <path d="M 0 9.5 L -4.9 17 L 0 15.4 L 4.9 17 Z" fill="none" stroke={DART_EDGE} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M 0 9.5 L -4.9 17 L 0 15.4 L 4.9 17 Z" fill={dart.flight} stroke={DART_INK} strokeWidth="0.9" strokeLinejoin="round" />
    </g>
  )
}

function GoalSheet({
  s,
  board,
  canSwap,
  swaps,
  onSwap,
  onClose,
}: {
  s: SegmentState
  board: Board
  canSwap: boolean
  swaps: BoardSwaps | undefined
  onSwap: (place: number, goal: number) => void
  onClose: () => void
}) {
  const [swapping, setSwapping] = useState(false)
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('h3')?.focus()
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const down = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as Element).closest?.('.dart-seg')) onClose()
    }
    document.addEventListener('keydown', key)
    document.addEventListener('mousedown', down)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('mousedown', down)
    }
  }, [onClose])
  const bull = s.place === BULL
  const offers = swapping ? swapOffers(swaps, board.year, s.place) : []
  const ringName = (r: number) => (bull ? (r === 25 ? 'Outer bull' : 'Bull') : ['', 'Single', 'Double', 'Treble'][r])
  const ringScore = (r: number) => (bull ? r : r * s.number)
  return (
    <>
      <div className="dart-sheet-backdrop" onClick={onClose} aria-hidden />
      <section ref={ref} className="dart-sheet" role="dialog" aria-modal="false" aria-labelledby="dart-sheet-title">
        <div className="dart-sheet-head">
          <h3 id="dart-sheet-title" tabIndex={-1}>
            {bull ? 'Bull' : s.number}
          </h3>
          <button className="btn icon small" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        {s.swapped && <p className="muted small-text">Swapped</p>}
        <ul className="dart-rings">
          {s.rings.map((r) => (
            <li key={r.ring} className={r.on ? 'done' : ''}>
              <strong>{`${ringName(r.ring)} · ${ringScore(r.ring)}`}</strong>
              <span>{r.text}</span>
              <span className="dart-ring-state">{r.on ? `✓ ${day(r.on)}` : `${r.have} of ${r.need}`}</span>
            </li>
          ))}
        </ul>
        <p>{`Scores now: ${s.score}`}</p>
        {canSwap && !swapping && (
          <button className="btn small" onClick={() => setSwapping(true)}>
            Swap this goal
          </button>
        )}
        {swapping && (
          <div className="bingo-swap">
            <div className="bingo-swap-list" role="group" aria-label="Pick another goal">
              {offers.map((g) => {
                const label = bull ? `${BULL_GOALS[g].label} · ${BULL_GOALS[g].outer.text} / ${BULL_GOALS[g].bull.text}` : `${GOALS[g].label} · ${GOALS[g].counts.join(' / ')}`
                return (
                  <button key={g} className="btn" onClick={() => onSwap(s.place, g)}>
                    {label}
                  </button>
                )
              })}
            </div>
            <button className="btn small ghost" onClick={onClose}>
              Keep this one
            </button>
          </div>
        )}
      </section>
    </>
  )
}

export interface DartboardCardProps {
  books: Book[]
  sleep: ReadonlySet<string>
  swaps: BoardSwaps | undefined
  onSwap: (next: BoardSwaps) => void
  /** her flights' main colour */
  dart: string
  today: string
  /** the year of the kick-off day: no board before it */
  fromYear: number
  /** her books are still loading: the card waits */
  loading?: boolean
}

export function DartboardCard({ books, sleep, swaps, onSwap, dart, today, fromYear, loading }: DartboardCardProps) {
  const thisYear = Number(today.slice(0, 4))
  const [year, setYear] = useState(thisYear)
  const board = useMemo(() => dartboard(books, year, swaps, sleep, today), [books, year, swaps, sleep, today])
  // a perfect board today: gold confetti and the caller's line, once on this device (Hanna, 29 November)
  const perfectToday = year === thisYear && board.perfect.includes(today) ? board.perfect.lastIndexOf(today) + 1 : 0
  const [party, setParty] = useState(false)
  useEffect(() => {
    if (!perfectToday || loading) return
    const key = `hannas-reading-list:perfect-board:${today}:${perfectToday}`
    try {
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, '1')
    } catch {
      /* no storage: the party still shows */
    }
    setParty(true)
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) confetti({ gold: true })
  }, [perfectToday, today, loading])
  const [open, setOpen] = useState<number | null>(null)
  const opener = useRef<SVGGElement | null>(null)
  const close = () => {
    setOpen(null)
    opener.current?.focus()
  }
  const seg = open === null ? null : board.segments[open]
  return (
    <section className="dash-card dart-board-card darts-wide" id="dartboard" aria-labelledby="dartboard-title">
      <div className="dash-card-head">
        <h2 id="dartboard-title" tabIndex={-1}>{`Dartboard ${year}`}</h2>
        {!loading && <span className="dart-score">{`Score ${board.yearScore}`}</span>}
      </div>
      {loading ? (
        <p className="muted">Loading darts…</p>
      ) : (
        <>
          {perfectToday > 0 && (
            <p className={`dart-perfect-caller${party ? ' party' : ''}`} role="status">
              PERFECT BOARD!
            </p>
          )}
          {board.perfect.length > 0 && (
            <p className="small-text dart-perfect-cups" aria-label={`Perfect boards this year: ${board.perfect.length}`}>
              {'🏆'.repeat(Math.min(board.perfect.length, 5))} {`Perfect board${board.perfect.length > 1 ? ` × ${board.perfect.length}` : ''}`}
            </p>
          )}
          <p className="muted small-text">
            {board.hit === 0 && year === thisYear && year > fromYear ? `Your ${year} board is ready.` : 'Every ring you hit scores: single 1 ×, double 2 ×, treble 3 ×.'}
          </p>
          <div className="dart-board-wrap">
            <div className="dart-board-box">
              <BoardSvg
                board={board}
                dart={dart}
                interactive
                onPick={(s, el) => {
                  opener.current = el
                  setOpen(s.place)
                }}
              />
              <div className="dart-board-foot">
                <button className="btn icon small" aria-label="Previous year" disabled={year <= fromYear} onClick={() => (setOpen(null), setYear(year - 1))}>
                  ‹
                </button>
                <span>{`Board ${board.board} · ${board.hit} of ${RINGS} hit`}</span>
                <button className="btn icon small" aria-label="Next year" disabled={year >= thisYear} onClick={() => (setOpen(null), setYear(year + 1))}>
                  ›
                </button>
              </div>
            </div>
            {seg && (
              <GoalSheet
                key={seg.place}
                s={seg}
                board={board}
                swaps={swaps}
                canSwap={year === thisYear && board.board === 1 && seg.reached === 0}
                onClose={close}
                onSwap={(place, goal) => {
                  onSwap(swapBoard(swaps, year, place, goal))
                  close()
                }}
              />
            )}
          </div>
        </>
      )}
    </section>
  )
}
