import { AtticArt } from './AtticArt'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import type { Book } from '#/lib/library'
import { allIn, atticNext, atticThings, booksOfMonth, fits, hintFor, makeBox, monthLabel, packMonth, readPackProgress, readyMonths, sizeOf, writePackProgress } from '#/lib/packing'
import type { BoxPuzzle, Piece, Spot } from '#/lib/packing'
import { playChime, playPop } from './gameSound'

interface Props {
  books: readonly Book[]
  pack: string[] | undefined
  today: string
  onChange: (change: (now: string[] | undefined) => string[] | undefined) => void
  volume: number
  onShowBook?: (id: string) => void
}

/**
 * Packing (Hanna, 5 December 2026): the attic with her packed boxes, the months ready to pack,
 * and the box she is packing.
 */
export function PackingGame({ books, pack, today, onChange, volume, onShowBook }: Props) {
  const ready = readyMonths(books, today)
  const toPack = ready.filter((m) => !pack?.includes(m))
  const packed = pack ?? []
  const [month, setMonth] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const halfway = useMemo(() => new Set(Object.keys(readPackProgress())), [month])

  if (month) {
    const monthBooks = booksOfMonth(books, month)
    return (
      <PackBox
        key={month}
        box={makeBox(monthBooks, month)}
        volume={volume}
        onBack={() => setMonth(null)}
        onPacked={() => onChange((now) => packMonth(now, month))}
      />
    )
  }

  return (
    <div className="pk">
      {toPack.length > 0 ? (
        <ul className="pk-months">
          {toPack.map((m) => {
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
                <button type="button" className="btn small primary" onClick={() => setMonth(m)}>
                  {halfway.has(m) ? 'Carry on' : 'Pack it'}
                  <span className="visually-hidden"> {monthLabel(m)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="muted small-text">Nothing to pack right now. A month is ready from the first day of the next one.</p>
      )}

      <h3 className="pk-attic-title">The attic</h3>
      <div className="pk-attic">
        {/* the attic grows with her boxes (Hanna, 5 Dec 2026): a new thing every second box */}
        <AtticArt part="roof" things={atticThings(packed)} night={nightNow()} />
        {packed.length === 0 ? (
          <p className="pk-attic-empty">Your packed boxes will stack up here.</p>
        ) : (
          <ul className="pk-stack">
            {packed.map((m) => (
              <li key={m}>
                <button type="button" className={`pk-crate${open === m ? ' pk-crate-open' : ''}`} aria-expanded={open === m} onClick={() => setOpen(open === m ? null : m)}>
                  <span className="pk-label">{monthLabel(m)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <AtticArt part="floor" things={atticThings(packed)} night={nightNow()} />
      </div>
      {atticNext(packed) && <p className="muted small-text pk-attic-next">{atticNext(packed)}</p>}
      {open && (
        <div className="pk-contents">
          <h4>In the box: {monthLabel(open)}</h4>
          <ul className="pk-books">
            {booksOfMonth(books, open).map((b) => (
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
        </div>
      )}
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

export function PieceArt({ piece, w, h }: { piece: Piece; w: number; h: number }) {
  const W = w * C
  const H = h * C
  if (piece.kind === 'book') {
    const flat = W >= H
    return (
      <g>
        <rect x={1} y={1} width={W - 2} height={H - 2} rx={3} fill={piece.colour} stroke="rgba(60,40,60,0.45)" strokeWidth={1.5} />
        {flat ? (
          <rect x={W - 9} y={3} width={6} height={H - 6} rx={1} fill="#fffaf0" opacity={0.85} />
        ) : (
          <rect x={3} y={H - 9} width={W - 6} height={6} rx={1} fill="#fffaf0" opacity={0.85} />
        )}
        {piece.accent && (flat ? <rect x={10} y={2} width={4} height={H - 4} fill={piece.accent} /> : <rect x={2} y={10} width={W - 4} height={4} fill={piece.accent} />)}
      </g>
    )
  }
  if (piece.kind === 'mug') {
    return (
      <g>
        <rect x={6} y={8} width={W - 18} height={H - 12} rx={5} fill={piece.colour} stroke="rgba(60,40,60,0.35)" />
        <path d={`M${W - 12} ${14} q10 0 10 ${(H - 20) / 2} t-10 ${(H - 20) / 2}`} fill="none" stroke={piece.colour} strokeWidth={4} />
        <path d={`M${W / 2 - 6} 6 q-3 -3 0 -5 M${W / 2} 6 q-3 -3 0 -5`} stroke="rgba(120,100,110,0.5)" fill="none" />
      </g>
    )
  }
  if (piece.kind === 'candle') {
    const flat = W > H
    return flat ? (
      <g>
        <rect x={10} y={5} width={W - 14} height={H - 10} rx={3} fill={piece.colour} stroke="#e0c47a" />
        <path d="M8 12 q-6 0 -6 0 q2 -5 6 0" fill="#f2a06b" />
      </g>
    ) : (
      <g>
        <rect x={5} y={10} width={W - 10} height={H - 14} rx={3} fill={piece.colour} stroke="#e0c47a" />
        <path d={`M${W / 2} 9 q-4 -4 0 -8 q4 4 0 8`} fill="#f2a06b" />
      </g>
    )
  }
  // bookmark
  const flat = W > H
  return flat ? (
    <g>
      <rect x={4} y={H / 2 - 5} width={W - 8} height={10} rx={2} fill={piece.colour} />
      <path d={`M${W - 4} ${H / 2} l6 -4 v8 z`} fill="#9b6fd6" />
    </g>
  ) : (
    <g>
      <rect x={W / 2 - 5} y={4} width={10} height={H - 8} rx={2} fill={piece.colour} />
      <path d={`M${W / 2} ${H - 4} l-4 6 h8 z`} fill="#9b6fd6" />
    </g>
  )
}

interface BoxProps {
  box: BoxPuzzle
  volume: number
  onBack: () => void
  onPacked: () => void
}

/**
 * One month's box (Hanna, 5 December 2026): drag each piece into the box, or tap it and then the
 * spot for its top-left corner; ↻ Turn (or R) lays it the other way. Enter on a piece, then the
 * arrow keys and Enter on the box, works too. A piece that doesn't fit slides back; one dragged out
 * of the box goes back to the table. No timer. Full: the lid closes and the label goes on.
 */
export function PackBox({ box, volume, onBack, onPacked }: BoxProps) {
  const [placed, setPlaced] = useState<Record<string, Spot>>(() => {
    const saved = readPackProgress()[box.month] ?? {}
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
  const [done, setDone] = useState(() => allIn(box, placed))
  const svgRef = useRef<SVGSVGElement>(null)
  const boxRef = useRef<SVGGElement>(null)
  const pieceRefs = useRef(new Map<string, SVGGElement>())
  const justDragged = useRef(false)

  const width = Math.max(box.w, 12) * C + 2 * PADDING
  const boxX = (width - box.w * C) / 2
  const boxY = PADDING + 18
  const out = box.pieces.filter((p) => !placed[p.id])
  const tray = trayLayout(out, turned, width, boxY + box.h * C + GAP)
  const height = done ? boxY + box.h * C + PADDING + 30 : tray.bottom

  useEffect(() => {
    if (!done) writePackProgress(box.month, placed)
  }, [placed, done, box.month])

  const pieceOf = (id: string) => box.pieces.find((p) => p.id === id)!

  const finish = () => {
    setDone(true)
    setSelected(null)
    setHint(null)
    setSaid(`Packed! The lid is on: ${monthLabel(box.month)}.`)
    playChime(volume)
    writePackProgress(box.month, null)
    onPacked()
  }

  /** Put a piece with its top-left at this cell: true when it fits. */
  const placeAt = (id: string, spot: Spot): boolean => {
    const rest = { ...placed }
    delete rest[id]
    const piece = pieceOf(id)
    if (!fits(box, rest, id, spot)) {
      setSaid(`${piece.label[0].toUpperCase()}${piece.label.slice(1)} doesn't fit there.`)
      return false
    }
    const next = { ...rest, [id]: spot }
    setPlaced(next)
    setSelected(null)
    if (hint?.id === id) setHint(null)
    playPop(volume)
    if (allIn(box, next)) finish()
    else {
      const left = box.pieces.filter((p) => !next[p.id]).length
      setSaid(`${piece.label[0].toUpperCase()}${piece.label.slice(1)} is in. ${left} to go.`)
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
    setSaid(`${pieceOf(id).label} turned.`)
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
    const cx = Math.round((d.x - boxX) / C)
    const cy = Math.round((d.y - boxY) / C)
    const { w, h } = sizeOf(p, turned[p.id])
    const overBox = d.x + (w * C) / 2 > boxX && d.x + (w * C) / 2 < boxX + box.w * C && d.y + (h * C) / 2 > boxY && d.y + (h * C) / 2 < boxY + box.h * C
    if (overBox) placeAt(p.id, { x: cx, y: cy, r: !!turned[p.id] })
    else if (placed[p.id]) takeOut(p.id)
  }

  const select = (id: string) => {
    if (done) return
    const on = selected === id ? null : id
    setSelected(on)
    if (on) setSaid(`${pieceOf(id).label} picked up. Tap where its top-left corner goes, or ↻ Turn it.`)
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
    if (!h) return
    setHint(h)
    setTurned((t) => ({ ...t, [h.id]: h.spot.r }))
    setSaid(`Try ${pieceOf(h.id).label}: the glowing outline shows where.`)
  }

  const hintPiece = hint ? pieceOf(hint.id) : null
  const hintSize = hintPiece && hint ? sizeOf(hintPiece, hint.spot.r) : null
  const sel = selected ? pieceOf(selected) : null

  return (
    <div className="pk-play">
      <div className="tidy-play-head">
        <button type="button" className="btn small" onClick={onBack}>
          ← All months
        </button>
        <h2>📦 {monthLabel(box.month)}</h2>
        {!done && (
          <>
            {sel && (
              <button type="button" className="btn small" onClick={() => turn(sel.id)}>
                ↻ Turn
              </button>
            )}
            {sel && placed[sel.id] && (
              <button type="button" className="btn small" onClick={() => takeOut(sel.id)}>
                Take it out
              </button>
            )}
            <button type="button" className="btn small" onClick={showHint}>
              💡 Hint
            </button>
          </>
        )}
      </div>
      <p className="muted small-text tidy-play-line">{done ? 'All packed.' : `${out.length} of ${box.pieces.length} things still to pack.`}</p>
      <svg ref={svgRef} className={`pk-svg${done ? ' pk-done' : ''}`} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={`The box for ${monthLabel(box.month)}`}>
        <rect x={boxX - 8} y={boxY - 8} width={box.w * C + 16} height={box.h * C + 16} rx={4} fill="#d9a873" />
        <g
          ref={boxRef}
          className="pk-box"
          role="button"
          tabIndex={done ? -1 : 0}
          aria-label={`The box, ${box.w} by ${box.h}. Corner at column ${cursor.x + 1}, row ${cursor.y + 1}${sel ? `: Enter puts ${sel.label} here` : ''}`}
          onClick={onBoxClick}
          onKeyDown={onBoxKey}
        >
          <rect x={boxX} y={boxY} width={box.w * C} height={box.h * C} fill="#f3dcb8" />
          {Array.from({ length: box.w - 1 }, (_, i) => (
            <path key={`v${i}`} d={`M${boxX + (i + 1) * C} ${boxY} V${boxY + box.h * C}`} className="pk-gridline" />
          ))}
          {Array.from({ length: box.h - 1 }, (_, i) => (
            <path key={`h${i}`} d={`M${boxX} ${boxY + (i + 1) * C} H${boxX + box.w * C}`} className="pk-gridline" />
          ))}
          <rect className="pk-cursor" x={boxX + cursor.x * C + 2} y={boxY + cursor.y * C + 2} width={C - 4} height={C - 4} rx={3} />
        </g>
        {hint && hintSize && <rect className="pk-hint" x={boxX + hint.spot.x * C} y={boxY + hint.spot.y * C} width={hintSize.w * C} height={hintSize.h * C} rx={4} />}
        {!done && (
          <text x={width / 2} y={boxY + box.h * C + GAP - 8} textAnchor="middle" className="pk-table-text">
            {out.length ? 'On the table' : ''}
          </text>
        )}
        {box.pieces.map((p) => {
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
              aria-label={`${p.kind === 'book' ? `Book: ${p.label}` : p.label}, ${w} by ${h}${placed[p.id] ? ', in the box' : ''}`}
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
            <rect x={boxX - 10} y={boxY - 10} width={box.w * C + 20} height={box.h * C + 20} rx={5} fill="#d9a873" />
            <path d={`M${boxX + (box.w * C) / 2} ${boxY - 10} V${boxY + box.h * C + 10}`} stroke="#c28f5a" strokeWidth={6} />
            <rect x={boxX + (box.w * C) / 2 - 60} y={boxY + (box.h * C) / 2 - 14} width={120} height={28} rx={4} fill="#fffaf0" />
            <text x={boxX + (box.w * C) / 2} y={boxY + (box.h * C) / 2 + 5} textAnchor="middle" className="pk-lid-label">
              {monthLabel(box.month)}
            </text>
          </g>
        )}
      </svg>
      <p className="small-text tidy-said" role="status" aria-live="polite">
        {said}
      </p>
      {done && (
        <div className="tidy-finished">
          <p>
            <strong>Packed!</strong> {monthLabel(box.month)} is in the attic.
          </p>
          <div className="chips">
            <button type="button" className="btn small primary" onClick={onBack}>
              To the attic
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Night in the attic's round window: from 8 in the evening to 7 in the morning. */
function nightNow() {
  const h = new Date().getHours()
  return h >= 20 || h < 7
}
