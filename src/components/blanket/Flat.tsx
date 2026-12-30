import { useLayoutEffect, useRef } from 'react'
import type { Grid } from '#/lib/blanket/grid'
import type { Square } from '#/lib/blanket/paintBook'
import { lookOf } from '#/lib/blanket/paintBook'
import { CREAM } from '#/lib/blanket/yarnColours'
import { RINGS } from './yarn'

/** What lies under the yarn of a flat blanket (T-0293): its shadow, and plain squares until the yarn is there. */

type Laid = Pick<Grid, 'cols' | 'rows'>

/** The soft shadow on the rose background, in the shape of the first `n` squares. */
export function Shadow({ n, grid }: { n: number; grid: Laid }) {
  const rest = n % grid.cols
  const full = Math.floor(n / grid.cols)
  const box = (key: string, row: number, cols: number, rows: number) => <span key={key} className="blanket-shadow" style={{ '--r': row, '--w': cols, '--h': rows } as React.CSSProperties} />
  return (
    <>
      {rest > 0 && box('rest', Math.max(0, full - 0.5), rest, full ? 1.5 : 1)}
      {full > 0 && box('full', 0, grid.cols, full)}
    </>
  )
}

const lookKey = (s: Square) => `${s.id}|${lookOf(s).key}${s.open ? '|open' : ''}`
/**
 * The same list as long as the squares look the same. Her books change all the time (a sync, a cover that
 * was found): the blanket is only painted again when that changes a square.
 */
export function useAlike<T extends Square>(squares: readonly T[]): readonly T[] {
  const kept = useRef({ squares, key: '' })
  if (kept.current.squares !== squares || !kept.current.key) {
    const key = squares.map(lookKey).join(',')
    if (kept.current.key !== key) kept.current = { squares, key }
  }
  return kept.current.squares
}

/** Px per square of the flat blanket; it is shown with hard edges, so it never blurs. */
const FLAT = 32
/** Every square's rings as plain squares, there from the first moment. `bare` are places without one. */
export function FlatCanvas({ squares, grid, bare }: { squares: readonly Square[]; grid: Laid; bare?: ReadonlySet<number> }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!
    c.width = grid.cols * FLAT
    c.height = grid.rows * FLAT
    const g = c.getContext('2d')
    if (!g) return
    squares.forEach((s, i) => {
      if (bare?.has(i)) return
      const [x, y] = [(i % grid.cols) * FLAT, Math.floor(i / grid.cols) * FLAT]
      g.fillStyle = CREAM
      g.fillRect(x, y, FLAT, FLAT)
      const { rings } = lookOf(s).colours
      for (let r = 3; r >= 0; r--) {
        const half = Math.round(RINGS[r] * FLAT)
        g.fillStyle = rings[r]
        g.fillRect(x + FLAT / 2 - half, y + FLAT / 2 - half, half * 2, half * 2)
      }
    })
  }, [squares, grid, bare])
  return <canvas ref={ref} className="blanket-plain" style={{ '--w': grid.cols, '--h': grid.rows } as React.CSSProperties} />
}
