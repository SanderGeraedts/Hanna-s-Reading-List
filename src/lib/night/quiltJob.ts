import { hash } from '../seeded'
import type { QuiltJob, QuiltSquareJob } from './paintQuilt'
import type { Quilt } from './quilt'
import { squareMonth } from './quilt'

/** What the painter gets of a quilt (T-0302): every square's month and one sheep per night, tilted by its night so they don't look printed. */
export function quiltJob(quilt: Pick<Quilt, 'squares'>, px: number, onGrass = false): QuiltJob {
  const squares = quilt.squares.map((sq): QuiltSquareJob => ({ month: squareMonth(sq), sheep: sq.sheep.map((s) => ({ kind: s.kind, tilt: hash(s.day) % 3 })) }))
  return { px, squares, onGrass }
}

/** Two quilts with the same key look the same: her books change all the time, her nights hardly ever. */
export const quiltKey = (quilt: Pick<Quilt, 'squares'>) => quilt.squares.map((sq) => `${sq.month}:${sq.sheep.map((s) => s.day.slice(8) + s.kind[0]).join('')}`).join('|')
