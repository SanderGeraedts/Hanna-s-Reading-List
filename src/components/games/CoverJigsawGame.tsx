import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import type { Book } from '#/lib/library'
import { coverAtSize } from '#/lib/cover'
import {
  PIECE_COUNTS,
  cellOf,
  coverAspect,
  cutCover,
  hangFrame,
  homeOf,
  jigsawBooks,
  knobReach,
  piecePath,
  readGallery,
  readProgress,
  scatter,
  scatterHeight,
  snaps,
  writeGallery,
  writeProgress,
} from '#/lib/coverJigsaw'
import type { Frame, PieceCount, Progress } from '#/lib/coverJigsaw'
import { playChime, playPop } from './gameSound'

interface Props {
  books: readonly Book[]
  today: string
  /** 0 when her sounds are off */
  volume?: number
  onShowBook?: (id: string) => void
}

type Layout = 'below' | 'side'
const WIDE = '(min-width: 48rem)'

/** The loose pieces lie under the board on a phone, beside it on a wide screen. */
function useLayout(): Layout {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(WIDE).matches)
  useEffect(() => {
    const mq = typeof window !== 'undefined' ? window.matchMedia?.(WIDE) : undefined
    if (!mq) return
    const on = () => setWide(mq.matches)
    on()
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return wide ? 'side' : 'below'
}

const dayLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * 🧩 Cover jigsaw (Hanna, 9 December 2026, T-0183): pick a finished book with a cover, choose 12,
 * 24 or 48 pieces and put the cover together; finished puzzles hang framed on the gallery wall.
 * The puzzle in progress and the wall are kept on this device.
 */
export function CoverJigsawGame({ books, today, volume = 0, onShowBook }: Props) {
  const offered = useMemo(() => jigsawBooks(books), [books])
  const [progress, setProgress] = useState<Progress | null>(() => readProgress())
  const [gallery, setGallery] = useState<Frame[]>(() => readGallery())
  const [playing, setPlaying] = useState<{ book: Book; n: PieceCount } | null>(null)
  const [pick, setPick] = useState<string | null>(null)
  const [count, setCount] = useState<PieceCount>(12)
  const [asking, setAsking] = useState(false)
  const [justHung, setJustHung] = useState<Frame | null>(null)
  const layout = useLayout()

  const halfBook = progress ? books.find((b) => b.id === progress.b && b.coverUrl) : undefined

  if (playing) {
    const own = progress && progress.b === playing.book.id && progress.n === playing.n ? progress : null
    return (
      <JigsawBoard
        key={`${playing.book.id}|${playing.n}|${layout}`}
        book={playing.book}
        n={playing.n}
        layout={layout}
        saved={own}
        volume={volume}
        onSave={(p) => {
          setProgress(p)
          writeProgress(p)
        }}
        onBack={() => setPlaying(null)}
        onFinished={() => {
          const f: Frame = { b: playing.book.id, n: playing.n, d: today }
          const g = hangFrame(gallery, f)
          setGallery(g)
          writeGallery(g)
          setProgress(null)
          writeProgress(null)
          setJustHung(f)
        }}
        onToWall={() => setPlaying(null)}
      />
    )
  }

  const start = (book: Book, n: PieceCount, sure = false) => {
    if (!sure && progress && halfBook && (progress.b !== book.id || progress.n !== n) && progress.in.length) {
      setAsking(true)
      return
    }
    if (progress && (progress.b !== book.id || progress.n !== n)) {
      setProgress(null)
      writeProgress(null)
    }
    setAsking(false)
    setJustHung(null)
    setPlaying({ book, n })
  }
  const picked = offered.find((b) => b.id === pick) ?? null

  return (
    <div className="jg">
      <GalleryWall frames={gallery} books={books} onShowBook={onShowBook} fresh={justHung} />

      {halfBook && progress && (
        <div className="jg-card">
          <p>
            <strong>On the table:</strong> {halfBook.title}, {progress.n} pieces ({progress.in.length} in).
          </p>
          <button type="button" className="btn small primary" onClick={() => start(halfBook, progress.n, true)}>
            Carry on
          </button>
        </div>
      )}

      <section className="jg-card" aria-labelledby="jg-pick-head">
        <h2 id="jg-pick-head" className="jg-h">
          Pick a finished book
        </h2>
        {offered.length === 0 ? (
          <p className="muted small-text">Finish a book that has a cover picture, and its cover can become a jigsaw here.</p>
        ) : (
          <ul className="jg-covers">
            {offered.map((b) => (
              <li key={b.id}>
                <button type="button" className="jg-cover" aria-pressed={pick === b.id} aria-label={b.title} onClick={() => setPick(pick === b.id ? null : b.id)}>
                  <img src={coverAtSize(b.coverUrl!, 'M')} alt="" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {picked && (
          <div className="jg-start">
            <p className="jg-picked">
              <strong>{picked.title}</strong>
            </p>
            <div className="chips" role="group" aria-label="How many pieces?">
              {PIECE_COUNTS.map((n) => (
                <button key={n} type="button" className={`btn small${count === n ? ' primary' : ''}`} aria-pressed={count === n} onClick={() => setCount(n)}>
                  {n} pieces
                </button>
              ))}
            </div>
            {asking && halfBook && progress ? (
              <div className="jg-ask" role="alertdialog" aria-label="Start a new puzzle?">
                <p>
                  {halfBook.title} is half done on the table. Start this one instead? That puzzle will be put away.
                </p>
                <div className="chips">
                  <button type="button" className="btn small primary" onClick={() => start(picked, count, true)}>
                    Start this one
                  </button>
                  <button type="button" className="btn small" onClick={() => setAsking(false)}>
                    Keep the other
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn primary" onClick={() => start(picked, count)}>
                🧩 Start the puzzle
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

/* ---- the gallery wall ------------------------------------------------------------------------ */

function GalleryWall({ frames, books, onShowBook, fresh }: { frames: readonly Frame[]; books: readonly Book[]; onShowBook?: (id: string) => void; fresh: Frame | null }) {
  const byId = useMemo(() => new Map(books.map((b) => [b.id, b])), [books])
  const shown = frames.filter((f) => byId.get(f.b)?.coverUrl)
  return (
    <section className="jg-wall" aria-label="Gallery wall">
      <div className="jg-rail" aria-hidden />
      {shown.length === 0 ? (
        <p className="jg-wall-empty">Finished puzzles hang here, framed.</p>
      ) : (
        <ul className="jg-frames">
          {shown.map((f) => {
            const b = byId.get(f.b)!
            const isNew = fresh && fresh.b === f.b && fresh.n === f.n && fresh.d === f.d
            return (
              <li key={`${f.b}|${f.n}|${f.d}`} className="jg-hang">
                <span className="jg-wire" aria-hidden />
                <button
                  type="button"
                  className={`jg-frame jg-frame-${f.n}${isNew ? ' jg-frame-new' : ''}`}
                  aria-label={`${b.title}: ${f.n} pieces, finished ${dayLabel(f.d)}`}
                  onClick={() => onShowBook?.(b.id)}
                >
                  <img src={coverAtSize(b.coverUrl!, 'M')} alt="" loading="lazy" style={{ aspectRatio: String(coverAspect(b)) }} />
                </button>
                <span className="jg-plate" aria-hidden>
                  {f.n}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      <div className="jg-skirting" aria-hidden />
    </section>
  )
}

/* ---- the board ------------------------------------------------------------------------------- */

interface Drag {
  i: number
  pointerId: number
  ox: number
  oy: number
  x: number
  y: number
  moved: boolean
}

interface BoardProps {
  book: Book
  n: PieceCount
  layout: Layout
  saved: Progress | null
  volume: number
  onSave: (p: Progress) => void
  onBack: () => void
  onFinished: () => void
  onToWall: () => void
}

function JigsawBoard({ book, n, layout, saved, volume, onSave, onBack, onFinished, onToWall }: BoardProps) {
  const cut = useMemo(() => cutCover(book.id, n, coverAspect(book)), [book, n])
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const pad = Math.ceil(knobReach(cut)) + 6
  const gap = 16
  const area = layout === 'below' ? { x: -pad, y: cut.h + gap, w: cut.w + 2 * pad } : { x: cut.w + gap, y: -pad, w: cut.w + 2 * pad }
  const tableW = layout === 'below' ? cut.w + 2 * pad : area.x + pad + area.w
  const tableH = layout === 'below' ? area.y + pad + scatterHeight(cut, area.w) : Math.max(cut.h + 2 * pad, scatterHeight(cut, area.w))
  const start = useMemo(() => scatter(cut, area, book.id), [cut, area.x, area.y, area.w, book.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const src = coverAtSize(book.coverUrl!, 'L')

  const [placed, setPlaced] = useState<Set<number>>(() => new Set(saved?.in ?? []))
  const [pos, setPos] = useState<Array<{ x: number; y: number }>>(() =>
    start.map((p, i) => {
      if (saved?.in.includes(i)) return homeOf(cut, i)
      const at = saved?.l === layout ? saved.at?.[String(i)] : undefined
      return at ? { x: at[0], y: at[1] } : p
    }),
  )
  const [order, setOrder] = useState<number[]>(() => Array.from({ length: n }, (_, i) => i))
  const [drag, setDrag] = useState<Drag | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [said, setSaid] = useState('')
  const [ghost, setGhost] = useState(false)
  const [done, setDone] = useState(() => (saved?.in.length ?? 0) === n)
  const svgRef = useRef<SVGSVGElement>(null)
  const pieceRefs = useRef(new Map<number, SVGGElement>())
  const justDragged = useRef(false)

  useEffect(() => {
    if (done) return
    const at: Record<string, [number, number]> = {}
    pos.forEach((p, i) => {
      if (!placed.has(i) && (p.x !== start[i].x || p.y !== start[i].y)) at[String(i)] = [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]
    })
    onSave({ b: book.id, n, in: [...placed].sort((a, b) => a - b), ...(Object.keys(at).length && { at }), l: layout })
  }, [placed, pos, done]) // eslint-disable-line react-hooks/exhaustive-deps

  const raise = (i: number) => setOrder((o) => [...o.filter((k) => k !== i), i])

  const putIn = (i: number) => {
    const next = new Set(placed)
    next.add(i)
    setPlaced(next)
    setPos((ps) => ps.map((p, k) => (k === i ? homeOf(cut, i) : p)))
    setSelected(null)
    playPop(volume)
    if (next.size === n) {
      setDone(true)
      setSaid(`Finished! ${book.title} hangs on your gallery wall now.`)
      playChime(volume)
      onFinished()
      return
    }
    const left = n - next.size
    setSaid(`In place. ${left} ${left === 1 ? 'piece' : 'pieces'} to go.`)
    return next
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

  /** a dragged piece stays on the table */
  const clamp = (p: { x: number; y: number }) => ({
    x: Math.min(Math.max(p.x, -pad + 2 - cut.cw / 2), -pad + tableW - cut.cw / 2),
    y: Math.min(Math.max(p.y, -pad + 2 - cut.ch / 2), -pad + tableH - cut.ch / 2),
  })

  const onDown = (i: number, e: ReactPointerEvent<SVGGElement>) => {
    if (done || placed.has(i)) return
    const pt = toSvg(e)
    if (!pt) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    raise(i)
    setDrag({ i, pointerId: e.pointerId, ox: pt.x - pos[i].x, oy: pt.y - pos[i].y, x: pos[i].x, y: pos[i].y, moved: false })
  }
  const onMove = (e: ReactPointerEvent<SVGGElement>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const pt = toSvg(e)
    if (!pt) return
    const p = clamp({ x: pt.x - drag.ox, y: pt.y - drag.oy })
    setDrag({ ...drag, ...p, moved: drag.moved || Math.hypot(p.x - pos[drag.i].x, p.y - pos[drag.i].y) > 4 })
  }
  const onUp = (e: ReactPointerEvent<SVGGElement>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const d = drag
    setDrag(null)
    if (!d.moved) return
    justDragged.current = true
    if (snaps(cut, d.i, d)) putIn(d.i)
    else setPos((ps) => ps.map((p, k) => (k === d.i ? { x: d.x, y: d.y } : p)))
  }

  const label = (i: number) => {
    const { r, col } = cellOf(cut, i)
    return `Piece ${i + 1} of ${n}, belongs in row ${r + 1}, column ${col + 1}`
  }

  const select = (i: number) => {
    if (done || placed.has(i)) return
    if (selected === i) {
      setSelected(null)
      setSaid('')
      return
    }
    setSelected(i)
    raise(i)
    setSaid('Piece picked up. Arrow keys move it over the board, Enter puts it down, Escape lets go.')
  }
  const onClick = (i: number) => {
    if (justDragged.current) {
      justDragged.current = false
      return
    }
    select(i)
  }

  /** the board cell a piece is over, or null when it lies on the table */
  const cellAt = (p: { x: number; y: number }) => {
    const col = Math.round(p.x / cut.cw)
    const r = Math.round(p.y / cut.ch)
    if (col < 0 || r < 0 || col >= cut.cols || r >= cut.rows) return null
    if (Math.abs(p.x - col * cut.cw) > 0.5 || Math.abs(p.y - r * cut.ch) > 0.5) return null
    return { r, col }
  }

  const onKey = (i: number, e: KeyboardEvent<SVGGElement>) => {
    if (done || placed.has(i)) return
    const by: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    if (e.key === 'Escape') {
      if (selected === i) {
        setSelected(null)
        setSaid('')
      }
      return
    }
    if (by[e.key]) {
      if (selected !== i) return
      e.preventDefault()
      const now = cellAt(pos[i])
      let to: { r: number; col: number }
      if (!now) {
        const first = Array.from({ length: n }, (_, k) => k).find((k) => !placed.has(k)) ?? 0
        to = cellOf(cut, first)
      } else {
        to = { col: Math.max(0, Math.min(cut.cols - 1, now.col + by[e.key][0])), r: Math.max(0, Math.min(cut.rows - 1, now.r + by[e.key][1])) }
      }
      setPos((ps) => ps.map((p, k) => (k === i ? { x: to.col * cut.cw, y: to.r * cut.ch } : p)))
      setSaid(`Over row ${to.r + 1}, column ${to.col + 1}.`)
      return
    }
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (selected !== i) {
      select(i)
      return
    }
    if (snaps(cut, i, pos[i])) {
      const next = putIn(i)
      if (next) {
        const after = order.find((k) => !next.has(k) && k !== i)
        if (after !== undefined) requestAnimationFrame(() => pieceRefs.current.get(after)?.focus())
      }
    } else {
      setSaid(cellAt(pos[i]) ? 'Not its spot: try another one with the arrow keys.' : 'Move it over the board with the arrow keys first.')
    }
  }

  const outline = (i: number) => piecePath(cut, i)
  const drawOrder = [...order].sort((a, b) => Number(!placed.has(a)) - Number(!placed.has(b)))

  return (
    <div className={`jg-play${done ? ' jg-done' : ''}`}>
      <div className="jg-play-head">
        <button type="button" className="btn small" onClick={onBack}>
          ← Covers and wall
        </button>
        <h2 className="jg-h">{book.title}</h2>
        {!done && (
          <button type="button" className="btn small" aria-pressed={ghost} onClick={() => setGhost(!ghost)}>
            {ghost ? 'Hide the faint picture' : 'Show a faint picture'}
          </button>
        )}
      </div>
      <p className="jg-line small-text">{done ? `All ${n} pieces in.` : `${placed.size} of ${n} pieces in. Drag a piece near its spot and it snaps in.`}</p>
      <svg ref={svgRef} className={`jg-svg jg-${done ? 'below' : layout}`} viewBox={done ? `${-pad} ${-pad} ${cut.w + 2 * pad} ${cut.h + 2 * pad}` : `${-pad} ${-pad} ${tableW} ${tableH}`} role="group" aria-label={`Jigsaw of ${book.title}, ${n} pieces in ${cut.cols} columns and ${cut.rows} rows`}>
        <defs>
          {Array.from({ length: n }, (_, i) => (
            <clipPath key={i} id={`jg-${uid}-${i}`} clipPathUnits="userSpaceOnUse">
              <path d={outline(i)} />
            </clipPath>
          ))}
        </defs>
        {/* once finished, only the board is shown: the empty table goes */}
        <rect className="jg-table" x={-pad} y={-pad} width={done ? cut.w + 2 * pad : tableW} height={done ? cut.h + 2 * pad : tableH} rx={12} />
        <rect className="jg-board" x={-4} y={-4} width={cut.w + 8} height={cut.h + 8} rx={4} />
        {ghost && !done && <image href={src} x={0} y={0} width={cut.w} height={cut.h} preserveAspectRatio="xMidYMid slice" opacity={0.22} />}
        {drawOrder.map((i) => {
          const isIn = placed.has(i)
          const dragging = drag?.i === i && drag.moved
          const p = dragging ? { x: drag.x, y: drag.y } : pos[i]
          const home = homeOf(cut, i)
          const cls = ['jg-piece', isIn ? 'jg-in' : '', dragging ? 'jg-dragging' : '', selected === i ? 'jg-selected' : ''].filter(Boolean).join(' ')
          return (
            <g
              key={i}
              ref={(el) => {
                if (el) pieceRefs.current.set(i, el)
                else pieceRefs.current.delete(i)
              }}
              className={cls}
              style={{ transform: `translate(${p.x - home.x}px, ${p.y - home.y}px)` }}
              role={isIn ? undefined : 'button'}
              tabIndex={isIn || done ? -1 : 0}
              aria-label={isIn ? undefined : label(i)}
              aria-hidden={isIn || undefined}
              aria-pressed={isIn ? undefined : selected === i}
              onPointerDown={(e) => onDown(i, e)}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={() => setDrag(null)}
              onClick={() => onClick(i)}
              onKeyDown={(e) => onKey(i, e)}
            >
              <g clipPath={`url(#jg-${uid}-${i})`}>
                <image href={src} x={0} y={0} width={cut.w} height={cut.h} preserveAspectRatio="xMidYMid slice" />
              </g>
              <path className="jg-edge" d={outline(i)} />
            </g>
          )
        })}
        {done && <rect className="jg-finished-frame" x={-6} y={-6} width={cut.w + 12} height={cut.h + 12} rx={5} />}
      </svg>
      <p className="small-text jg-said" role="status" aria-live="polite">
        {said}
      </p>
      {done && (
        <div className="jg-card">
          <p>
            <strong>Finished!</strong> It hangs framed on your gallery wall.
          </p>
          <button type="button" className="btn small primary" onClick={onToWall}>
            To the gallery wall
          </button>
        </div>
      )}
    </div>
  )
}
