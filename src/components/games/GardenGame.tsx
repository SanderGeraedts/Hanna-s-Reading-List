import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import type { Book } from '#/lib/library'
import {
  COLS,
  PACKET_SIZE,
  canOpen,
  cellsOf,
  isAnimal,
  isTop,
  mergeOf,
  moveCell,
  movePlaced,
  nameOf,
  openPacket,
  packetItems,
  packetsEarned,
  packetsWaiting,
  plant,
  readPlaced,
  spotFor,
} from '#/lib/walledGarden'
import type { Code, Garden } from '#/lib/walledGarden'
import { playChime, playPop } from './gameSound'
import { useGamePicturesSoon } from '#/lib/gameArt/pictures'
import { GARDEN_VIEWS, UNIT, backToFront, freeSpot, fromLawn, lawnPoint } from '#/lib/gameArt/lawn'
import type { GardenView } from '#/lib/gameArt/lawn'
import { EmptyLine, GardenThing, WalledBackdrop, middleAbove, thingFile } from './GardenArt'
import { useSecondTap } from '../useSecondTap'
import { useStillTouch } from './useStillTouch'

interface Props {
  books: readonly Book[]
  /** her reading days (readingDays) */
  days: Iterable<string>
  garden: Garden | undefined
  onChange: (change: (now: Garden | undefined) => Garden | undefined) => void
  volume: number
}

type Sel = { kind: 'cell' | 'placed'; i: number }

interface Drag {
  from: Sel
  pointerId: number
  x: number
  y: number
  sx: number
  sy: number
  moved: boolean
}

/** A phone has a taller picture of its own,. */
const TALL = '(max-width: 599px)'
function watchTall(tell: () => void) {
  const m = globalThis.matchMedia?.(TALL)
  m?.addEventListener?.('change', tell)
  return () => m?.removeEventListener?.('change', tell)
}
const useGardenView = (): GardenView =>
  useSyncExternalStore(
    watchTall,
    () => (globalThis.matchMedia?.(TALL).matches ? 'tall' : 'wide'),
    () => 'wide',
  )

/** "acorn" -> "Acorn", for a line that starts with the name (UX review, T-0176) */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const a = (code: Code) => (/^[aeiou]/.test(nameOf(code)) ? `an ${nameOf(code)}` : `a ${nameOf(code)}`)
const plural = (code: Code) => {
  const n = nameOf(code)
  return n.endsWith('ch') ? `${n}es` : n === 'path' ? 'paths' : `${n}s`
}

/**
 * The walled garden (Hanna, 5 December 2026): the basket of seed packets, the 6 × 5 board and the
 * garden picture. Drag a thing onto its twin to grow it (or tap one, then the other; Enter on a
 * cell works the same); the last of a chain is placed in the garden by dragging it onto the
 * picture, tapping it and then a spot, or "Place it in the garden". Things in the garden can be
 * dragged, or moved with the arrow keys.
 */
export function GardenGame({ books, days, garden, onChange, volume }: Props) {
  const earned = useMemo(() => packetsEarned(days, books), [days, books])
  const cells = cellsOf(garden)
  const waiting = packetsWaiting(garden, earned)
  const placed = (garden?.p ?? []).map(readPlaced)
  const view = useGardenView()
  const { w: wide, h: high } = GARDEN_VIEWS[view]
  const [selected, setSelected] = useState<Sel | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [said, setSaid] = useState('')
  const justDragged = useRef(false)
  const svgRef = useRef<SVGSVGElement>(null)
  useStillTouch(svgRef, '.wg-placed')
  // "Place it" by keyboard: the button goes, so the focus goes on to the thing it placed
  const focusPlaced = useRef<number | null>(null)
  useEffect(() => {
    if (focusPlaced.current === null) return
    svgRef.current?.querySelector<SVGGElement>(`[data-placed="${focusPlaced.current}"]`)?.focus()
    focusPlaced.current = null
  }, [garden?.p.length])
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([])
  const now = () => Date.now()
  const next = earned[garden?.o ?? 0]
  // what two twins on the board grow into, and what is in the next packet: their pictures are there before they are
  const twins = cells.map((code, i) => (cells.indexOf(code) < i ? mergeOf(code, code) : null))
  useGamePicturesSoon([...twins, ...(waiting > 0 && next ? packetItems(next) : [])].flatMap((c) => (c ? [thingFile(c)] : [])))
  // the button stays where it is with the next packet behind it: a double tap opens one (T-0307)
  const secondTap = useSecondTap()

  const open = () => {
    if (!next) return
    const items = packetItems(next)
    onChange((g) => openPacket(g, earned, now()))
    playPop(volume)
    setSaid(`Out of the ${next.golden ? 'golden ' : ''}packet: ${items.map(nameOf).join(', ')}.`)
  }

  const moveTo = (from: number, to: number) => {
    const here = cells[from]
    const there = cells[to]
    if (!here || from === to) return
    const grown = mergeOf(here, there)
    onChange((g) => moveCell(g, from, to, now()))
    setSelected(null)
    if (grown) {
      if (isTop(grown)) {
        playChime(volume)
        setSaid(`Two ${plural(here)} grew into ${a(grown)}! Place it in the garden.`)
        setSelected({ kind: 'cell', i: to })
      } else {
        playPop(volume)
        setSaid(`Two ${plural(here)} grew into ${a(grown)}.`)
      }
    } else setSaid(there ? `The ${nameOf(here)} and the ${nameOf(there)} swapped places.` : `The ${nameOf(here)} moved.`)
  }

  const plantAt = (cell: number, x: number, y: number) => {
    const code = cells[cell]
    if (!code || !isTop(code)) return
    onChange((g) => plant(g, cell, x, y, now()))
    setSelected(null)
    playPop(volume)
    setSaid(`The ${nameOf(code)} is in the garden. Drag it to move it.`)
  }

  /** Where a new thing can be seen and pressed: as near as can be to this spot, or to the next one in turn. */
  const freeFor = (code: Code, near = spotFor(placed.length)) => freeSpot(placed, code, near)

  const svgPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM?.()
    if (!svg || !m) return null
    const pt = svg.createSVGPoint()
    pt.x = clientX
    pt.y = clientY
    const p = pt.matrixTransform(m.inverse())
    return { px: p.x, py: p.y }
  }

  const onCellClick = (i: number) => {
    if (justDragged.current) {
      justDragged.current = false
      return
    }
    if (selected?.kind === 'cell') {
      if (selected.i === i) {
        setSelected(null)
        setSaid('')
      } else moveTo(selected.i, i)
      return
    }
    const code = cells[i]
    if (!code) return
    setSelected({ kind: 'cell', i })
    setSaid(isTop(code) ? `${cap(nameOf(code))} picked up: tap a spot in the garden, or a cell.` : `${cap(nameOf(code))} picked up: now tap its twin, or a free cell.`)
  }

  const onCellKey = (i: number, e: KeyboardEvent<HTMLButtonElement>) => {
    const by: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }
    if (by[e.key] === undefined) return
    e.preventDefault()
    const j = i + by[e.key]
    if (j >= 0 && j < cells.length) cellRefs.current[j]?.focus()
  }

  const onDown = (from: Sel, e: ReactPointerEvent<Element>) => {
    if (e.button !== undefined && e.button !== 0) return
    if (from.kind === 'cell' && !cells[from.i]) return
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    setDrag({ from, pointerId: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false })
  }
  const onMove = (e: ReactPointerEvent<Element>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved })
  }
  const onUp = (e: ReactPointerEvent<Element>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const d = drag
    setDrag(null)
    if (!d.moved) return
    justDragged.current = true
    // the click after a drag doesn't come everywhere: forget it soon
    setTimeout(() => (justDragged.current = false), 0)
    const el = globalThis.document?.elementFromPoint?.(e.clientX, e.clientY) ?? null
    const cellEl = el?.closest?.('[data-cell]')
    const onPicture = !!el?.closest?.('.wg-picture')
    if (d.from.kind === 'cell') {
      if (cellEl) moveTo(d.from.i, Number(cellEl.getAttribute('data-cell')))
      else if (onPicture) {
        const at = svgPoint(e.clientX, e.clientY)
        const code = cells[d.from.i]
        if (at && code && isTop(code)) {
          // it hangs by its middle: its feet come down under that
          const p = fromLawn(view, at.px, at.py + middleAbove(view, code))
          plantAt(d.from.i, p.x, p.y)
        }
        else if (code) setSaid(`The ${nameOf(code)} can grow more first: find its twin.`)
      }
    } else if (onPicture) {
      // as far as it was dragged from where it stood: put back where it was, it stands there exactly
      const [from, to, was] = [svgPoint(d.sx, d.sy), svgPoint(e.clientX, e.clientY), placed[d.from.i]]
      if (from && to && was) {
        const feet = lawnPoint(view, was.x, was.y)
        const p = fromLawn(view, feet.px + to.px - from.px, feet.py + to.py - from.py)
        if (Math.round(p.x) !== was.x || Math.round(p.y) !== was.y) onChange((g) => movePlaced(g, d.from.i, p.x, p.y, now()))
      }
    }
  }

  /** A tap in the picture while something of the board is picked up; `onThing`: on something that stands there already. */
  const onPictureClick = (e: ReactMouseEvent<SVGElement>, onThing = false) => {
    if (selected?.kind !== 'cell') return
    const code = cells[selected.i]
    if (!code) return
    if (!isTop(code)) {
      setSaid(`The ${nameOf(code)} can grow more first: find its twin.`)
      return
    }
    const at = svgPoint(e.clientX, e.clientY)
    const tapped = at ? fromLawn(view, at.px, at.py) : undefined
    // on the lawn exactly there; on a thing beside it, or the new one would vanish behind it
    const p = tapped && !onThing ? tapped : freeFor(code, tapped)
    plantAt(selected.i, p.x, p.y)
  }

  const onPlacedKey = (i: number, e: KeyboardEvent<SVGGElement>) => {
    const by: Record<string, [number, number]> = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }
    const step = by[e.key]
    const p = placed[i]
    if (!step || !p) return
    e.preventDefault()
    onChange((g) => movePlaced(g, i, p.x + step[0], p.y + step[1], now()))
  }

  const sel = selected?.kind === 'cell' ? cells[selected.i] : null
  const dragCode = drag?.moved ? (drag.from.kind === 'cell' ? cells[drag.from.i] : placed[drag.from.i]?.code) : null

  return (
    <div className="wg">
      <div className="wg-basket">
        <svg viewBox="-24 -20 48 40" className="wg-basket-art" aria-hidden>
          <path d="M-20 -2 H20 L16 16 H-16 Z" fill="#d9b48c" />
          <path d="M-14 -2 Q0 -24 14 -2" fill="none" stroke="#b48a5e" strokeWidth={3} />
          {waiting > 0 && <rect x={-8} y={-12} width={12} height={14} rx={2} fill={next?.golden ? '#f3cf7a' : '#c8b1ee'} />}
        </svg>
        <p className="wg-basket-text">
          {waiting > 0 ? (
            <>
              <strong>
                {waiting} {waiting === 1 ? 'seed packet' : 'seed packets'}
              </strong>{' '}
              in the basket{next?.golden ? ', a golden one first' : ''}.
            </>
          ) : (
            <>The basket is empty. Every reading day brings a seed packet, every finished book a golden one.</>
          )}
        </p>
        {waiting > 0 && (
          <button type="button" className="btn primary" onClick={(e) => !secondTap(e) && open()} disabled={!canOpen(garden, earned)}>
            {next?.golden ? '✨ Open the golden packet' : '🌱 Open a packet'}
          </button>
        )}
        {waiting > 0 && !canOpen(garden, earned) && <p className="muted small-text">Make room for {PACKET_SIZE} things first: grow some together, or place the biggest in the garden. The packets wait.</p>}
        {cells.every((code) => !code) && <p className="small-text wg-hint">New here? Open a packet, then drag two the same together to grow them into something new.</p>}
      </div>

      <div className="wg-play">
        <div className="wg-board" role="grid" aria-label="Your garden board">
          {Array.from({ length: cells.length / COLS }, (_, r) => (
            <div role="row" key={r} className="wg-row">
              {cells.slice(r * COLS, r * COLS + COLS).map((code, c) => {
                const i = r * COLS + c
                const isSel = selected?.kind === 'cell' && selected.i === i
                const twin = !!sel && !isSel && mergeOf(sel, code) !== null
                return (
                  <div role="gridcell" key={i}>
                    <button
                      type="button"
                      ref={(el) => {
                        cellRefs.current[i] = el
                      }}
                      data-cell={i}
                      className={`wg-cell${code ? '' : ' wg-empty'}${isSel ? ' wg-selected' : ''}${twin ? ' wg-twin' : ''}${code && isTop(code) ? ' wg-top' : ''}`}
                      aria-label={`Row ${r + 1}, column ${c + 1}: ${code ? nameOf(code) : 'empty'}`}
                      aria-pressed={isSel}
                      onClick={() => onCellClick(i)}
                      onKeyDown={(e) => onCellKey(i, e)}
                      onPointerDown={(e) => onDown({ kind: 'cell', i }, e)}
                      onPointerMove={onMove}
                      onPointerUp={onUp}
                      onPointerCancel={() => setDrag(null)}
                    >
                      {code && (
                        <svg viewBox="-22 -22 44 44" aria-hidden className={drag?.moved && drag.from.kind === 'cell' && drag.from.i === i ? 'wg-lifted' : ''}>
                          <GardenThing code={code} />
                        </svg>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        <div className="wg-garden">
          <svg ref={svgRef} className={`wg-picture${sel && isTop(sel) ? ' wg-planting' : ''}`} viewBox={`0 0 ${wide * UNIT} ${high * UNIT}`} role="group" aria-label={`The walled garden: ${placed.filter(Boolean).length} things placed`} onClick={(e) => onPictureClick(e)}>
            <WalledBackdrop view={view} />
            {/* the nearest stands in front: only the drawing's order, what is saved keeps its own */}
            {backToFront(placed).map(({ p, i }) => {
              const { px, py } = lawnPoint(view, p.x, p.y)
              const lifted = drag?.moved && drag.from.kind === 'placed' && drag.from.i === i
              return (
                <g
                  key={i}
                  data-placed={i}
                  className={`wg-placed${lifted ? ' wg-lifted' : ''}`}
                  transform={`translate(${px} ${py})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${nameOf(p.code)}: drag, or use the arrow keys, to move it`}
                  onKeyDown={(e) => onPlacedKey(i, e)}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    onDown({ kind: 'placed', i }, e)
                  }}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={() => setDrag(null)}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (justDragged.current) justDragged.current = false
                    else onPictureClick(e, true)
                  }}
                >
                  <g className={isAnimal(p.code) ? `wg-wander wg-wander-${i % 3}` : undefined}>
                    <GardenThing code={p.code} view={view} />
                  </g>
                </g>
              )
            })}
            {placed.length === 0 && <EmptyLine view={view}>Grow something big to place here</EmptyLine>}
          </svg>
          {sel && isTop(sel) && selected?.kind === 'cell' && (
            <button
              type="button"
              className="btn primary"
              onClick={(e) => {
                const s = freeFor(sel)
                if (e.detail === 0) focusPlaced.current = placed.length
                plantAt(selected.i, s.x, s.y)
              }}
            >
              🌳 Place the {nameOf(sel)} in the garden
            </button>
          )}
        </div>
      </div>

      <p className="small-text wg-said" role="status" aria-live="polite">
        {said}
      </p>
      {drag?.moved && dragCode && (
        <svg className="wg-ghost" viewBox="-22 -22 44 44" aria-hidden style={{ left: drag.x, top: drag.y }}>
          <GardenThing code={dragCode} size={44} />
        </svg>
      )}
    </div>
  )
}
