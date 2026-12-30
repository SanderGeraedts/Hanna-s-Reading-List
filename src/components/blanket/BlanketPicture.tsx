import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Finish } from '#/lib/blanket/finishes'
import { inYear } from '#/lib/blanket/finishes'
import { borrowPainter } from '#/lib/blanket/painter'
import { squares as squaresText } from '#/lib/blanket/words'
import { FlatCanvas, Shadow, useAlike } from './Flat'
import { deviceScale, putOn } from './yarn'

/** Nine per row, as on the bed. */
const COLS = 9
const LARGEST = 56
/** Rose beside the blanket, both sides together. */
const ROSE = 16

/** One year's whole blanket, flat, as a page of the Blankets album (T-0293, §9 of docs/task-notes/T-0293.md). */
export function BlanketPage({ year, all, onOpen }: { year: number; all: Finish[]; onOpen: () => void }) {
  const squares = useAlike(useMemo(() => inYear(all, year), [all, year]))
  const said = squaresText(squares.length)
  const frame = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)
  const [there, setThere] = useState(false)
  useLayoutEffect(() => {
    const el = frame.current!
    const read = () => setWidth(el.clientWidth)
    read()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  const grid = useMemo(() => ({ cols: Math.min(COLS, squares.length), rows: Math.ceil(squares.length / COLS) }), [squares.length])
  const side = Math.min(LARGEST, Math.floor(((width || 320) - ROSE) / COLS))
  useEffect(() => {
    if (!width || typeof createImageBitmap === 'undefined') return
    const painter = borrowPainter()
    let gone = false
    const { cols, rows } = grid
    // with one place more all round: what lies next to it decides on the border
    const around = Array.from({ length: (rows + 2) * (cols + 2) }, (_, i) => {
      const [c, r] = [(i % (cols + 2)) - 1, Math.floor(i / (cols + 2)) - 1]
      return c < 0 || c >= cols || r < 0 ? undefined : squares[r * cols + c]
    })
    painter
      .paint({ do: 'piece', size: 'small', px: Math.round(side * deviceScale()), cols, rows, squares: around, sparkles: 5 })
      .then((p) => {
        if (gone || !canvas.current) return p.bitmap.close()
        putOn(canvas.current, p, p.side / side)
        setThere(true)
      })
      .catch(() => {
        // offline: the plain squares stay
      })
    return () => {
      gone = true
      painter.close()
    }
  }, [squares, grid, side, width])
  return (
    <div className="blanket-page">
      <div ref={frame} className="blanket-rose blanket-page-picture" role="img" aria-label={`The ${year} blanket, ${said}`} onClick={onOpen}>
        <div className={`blanket-page-flat${there ? ' there' : ''}`} style={{ '--s': `${side}px`, width: grid.cols * side, height: grid.rows * side } as React.CSSProperties}>
          <Shadow n={squares.length} grid={grid} />
          <FlatCanvas squares={squares} grid={grid} />
          <canvas ref={canvas} className="yarn-canvas" />
        </div>
      </div>
      <p className="small-text">
        {year} · {said}
      </p>
      <button type="button" className="btn primary" aria-label={`Open the ${year} blanket big`} onClick={onOpen}>
        Open it big
      </button>
    </div>
  )
}
