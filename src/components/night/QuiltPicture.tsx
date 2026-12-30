import { useLayoutEffect, useRef, useState } from 'react'
import type { Painted } from '#/lib/blanket/painter'
import type { Quilt, QuiltSquare } from '#/lib/night/quilt'
import { quiltRows, squareMonth } from '#/lib/night/quilt'
import { QUILT_COLS } from '#/lib/night/quiltYarn'
import { PlainQuilt, quiltOutline } from './QuiltDrawing'
import { deviceScale, useQuiltYarn } from './useQuiltYarn'

/** A square is at most this wide: then the whole quilt fits on a computer's screen. */
const LARGEST = 160
/** Grass round the quilt, on every side. */
const GRASS = 10

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "January, 31 sheep, 7 rare" */
export function monthWords(sq: QuiltSquare): string {
  const rare = sq.sheep.filter((s) => s.kind !== 'white').length
  return `${MONTHS[squareMonth(sq) - 1]}, ${sq.sheep.length || 'no'} sheep${rare ? `, ${rare} rare` : ''}`
}

/** A quilt flat on grass, large enough to see its strands, with its months under it: the album's page and the card (T-0302). */
export function QuiltPicture({ quilt, label }: { quilt: Quilt; label: string }) {
  const room = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = room.current!
    const read = () => setWidth(el.clientWidth)
    read()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  const side = Math.min(LARGEST, Math.floor(((width || 320) - 2 * GRASS) / QUILT_COLS))
  const { made, settled } = useQuiltYarn(quilt, width ? Math.round(side * deviceScale()) : 0, false, async (p) => {
    put(canvas.current, p)
    return { at: p.x / p.side, w: canvas.current!.width / p.side, h: canvas.current!.height / p.side }
  })
  const rows = Math.max(1, quiltRows(quilt.squares.length))
  const box = { width: QUILT_COLS * side, height: rows * side }
  const view = { viewBox: `0 0 ${QUILT_COLS} ${rows}`, ...box }
  return (
    <div ref={room} className="quilt-room">
      <div className="quilt-grass" role="img" aria-label={label} style={{ padding: GRASS }}>
        <div className={`quilt-flat${made ? ' there' : ''}`} style={box}>
          <svg className="quilt-shadow" {...view} aria-hidden="true" focusable="false">
            <path d={quiltOutline(quilt.squares.length, 0.04)} fill="#1c2a14" />
          </svg>
          {!settled && (
            <svg className="quilt-plain" {...view} aria-hidden="true" focusable="false">
              <PlainQuilt quilt={quilt} />
            </svg>
          )}
          <canvas ref={canvas} className="yarn-canvas" style={made ? { left: made.at * side, top: made.at * side, width: made.w * side, height: made.h * side } : undefined} />
        </div>
      </div>
      <ul className="quilt-months" style={{ width: box.width }}>
        {quilt.squares.map((sq) => (
          <li key={sq.month}>
            <span aria-hidden="true">
              {sq.label} · {sq.sheep.length}
            </span>
            <span className="visually-hidden">{monthWords(sq)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The painted piece moves into the canvas as it is, without a copy. */
function put(canvas: HTMLCanvasElement | null, { bitmap }: Painted) {
  if (!canvas) throw new Error('the page is gone')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  canvas.getContext('bitmaprenderer')!.transferFromImageBitmap(bitmap)
}
