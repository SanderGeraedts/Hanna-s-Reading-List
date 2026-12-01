import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { flatPlace, flatPoint, sceneAspect, sceneColumns, scenePlace, scenePoint } from '#/components/garden/gardenView'
import { SPOTS_PER_BED } from './numbers'
import type { PathStone } from './path'
import { PATH_PLACES, pathFit, pathPoint, yearLayout } from './pathView'
import { GOLD_BUTTON_PX, stoneButtons } from './pathButtons'

/**
 * The gold stones' buttons (T-0135 Done when 10): each at least 36 × 36 px, never over a plant's
 * button, and gold stones whose buttons would overlap share one button that holds all of them —
 * on a phone (320 and 390 px wide screens) and in the 3D garden on a computer.
 */

const goldEvery = (n: number): PathStone[] =>
  Array.from({ length: PATH_PLACES }, (_, i) => i)
    .filter((i) => i % n === 0)
    .map((i) => ({ day: addDays('2026-01-01', i), color: '#333', book: {} as Book, marks: [{ kind: 'gold', books: [] }], place: i }))

const VIEWS = [
  { name: 'phone, 320 px screen', flat: true, width: 288, phone: true },
  { name: 'phone, 390 px screen', flat: true, width: 358, phone: true },
  { name: 'computer without 3D', flat: true, width: 760, phone: false },
  // the 3D stage at windows from small to big, 900 × 700 and 1280 × 860 among them (check 13)
  ...[620, 700, 820, 960, 1100, 1240].map((width) => ({ name: `computer, 3D, ${width} px stage`, flat: false, width, phone: false })),
]

describe('the gold stones’ buttons (T-0135 Done when 10)', () => {
  for (const view of VIEWS)
    for (const beds of [1, 3, 6, 12])
      for (const every of [1, 4])
        it(`${view.name}, ${beds} beds, a gold stone every ${every === 1 ? 'day' : `${every} days`}: no button over a plant’s or another’s`, () => {
          const columns = view.flat ? 1 : sceneColumns(beds)
          const layout = yearLayout(beds, columns, true)
          const fit = pathFit(beds, columns)
          const height = view.flat ? (view.width * layout.depth) / layout.width : view.width / sceneAspect(layout)
          const px = (p: { left: number; top: number }) => ({ x: (p.left / 100) * view.width, y: (p.top / 100) * height })
          const plants = Array.from({ length: beds * SPOTS_PER_BED }, (_, i) =>
            px(view.flat ? flatPlace(layout, Math.floor(i / SPOTS_PER_BED), i % SPOTS_PER_BED) : scenePlace(layout, Math.floor(i / SPOTS_PER_BED), i % SPOTS_PER_BED)),
          )
          const plantPx = Math.max(Math.min(view.width * 0.11, view.width / layout.width), view.phone ? 44 : 36)
          const gold = goldEvery(every)
          const buttons = stoneButtons(gold, (s) => px((view.flat ? flatPoint : scenePoint)(layout, pathPoint(fit, s.place))), {
            width: view.width,
            height,
            plants,
            plantPx,
          })
          // every gold stone is in exactly one button
          expect(buttons.flatMap((b) => b.stones.map((s) => s.day)).sort()).toEqual(gold.map((s) => s.day).sort())
          expect(GOLD_BUTTON_PX).toBeGreaterThanOrEqual(36)
          // measured on the boxes, as the browser draws them: square, and apart along x or along y
          const apart = (a: { x: number; y: number }, b: { x: number; y: number }, gap: number) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= gap
          // a shared button holds neighbouring gold stones only
          const order = gold.map((s) => s.day)
          for (const b of buttons) {
            const at = b.stones.map((s) => order.indexOf(s.day))
            expect(at, 'a shared button holds neighbouring days').toEqual(at.map((_, i) => at[0] + i))
          }
          for (const b of buttons) {
            for (const p of plants) expect(apart(b, p, (plantPx + GOLD_BUTTON_PX) / 2), `button ${b.stones[0].day} over a plant`).toBe(true)
            expect(b.x - GOLD_BUTTON_PX / 2).toBeGreaterThanOrEqual(-0.01)
            expect(b.x + GOLD_BUTTON_PX / 2).toBeLessThanOrEqual(view.width + 0.01)
          }
          for (let i = 0; i < buttons.length; i++)
            for (let j = i + 1; j < buttons.length; j++)
              expect(apart(buttons[i], buttons[j], GOLD_BUTTON_PX), 'two buttons overlap or touch').toBe(true)
        })

  it('gives two gold stones side by side one shared button, and far-apart ones a button each', () => {
    const [a, b] = goldEvery(1)
    const far = goldEvery(1)[200]
    const at = (s: PathStone) => (s === a ? { x: 100, y: 100 } : s === b ? { x: 110, y: 100 } : { x: 300, y: 300 })
    const buttons = stoneButtons([a, b, far], at, { width: 400, height: 400, plants: [], plantPx: 44 })
    expect(buttons.map((x) => x.stones.length)).toEqual([2, 1])
  })
})
