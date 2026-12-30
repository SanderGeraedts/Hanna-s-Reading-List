import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { SHELF, clearOfPost, rowFloorY } from '#/lib/shelfLayout'
import type { ShelfLayout } from '#/lib/shelfLayout'
import type { Book } from '#/lib/library'
import { pepernootBooks, pepernootCandidates } from '#/lib/sinterklaasShoe'
import type { Pepernoot } from '#/lib/sinterklaasShoe'

/**
 * Pepernoten hiding between her books (Hanna, 5 December 2026): on a reading day in the
 * Sinterklaas weeks one to three little pepernoten lie on the shelf board, just right of a
 * standing book, at the front, on a shelf she sees without scrolling (`rows`). A tap collects one
 * (`onCollect`). Each is one small mesh from one shared geometry and material, with a small
 * invisible box round it so a finger finds it: low and leaning away from the book it hides by, so
 * a tap on that book or its neighbour still opens the book. At most three a day, so at most three
 * draw calls. Nothing moves.
 */

const R = 0.012
const NONE: ReadonlyArray<readonly [number, number]> = []
/** On the board's front lip, just in front of the books (whose fronts stand 12 mm in): seen between them, never inside the next book. */
const PEPERNOOT_Z = SHELF.depth / 2 - R * 0.3
/** The tap area round each pepernoot (Hanna, 5 December 2026: smaller, it caught taps meant for a book): width, height, depth. */
const HIT = { w: 0.024, h: 0.02, d: 0.03 }
/** …it starts just left of the pepernoot's middle, so it barely reaches over the book it hides by. */
const HIT_X = HIT.w / 2 - R * 0.6

export function ShelfPepernoten({
  list,
  books,
  layout,
  rows,
  hidden = NONE,
  onCollect,
  lite,
}: {
  list: readonly Pepernoot[]
  books: readonly Book[]
  layout: ShelfLayout
  /** the rows in her first view */
  rows: readonly number[]
  /** where something covers the books in the first view (stretches from x to x) */
  hidden?: ReadonlyArray<readonly [number, number]>
  onCollect: (i: number) => void
  lite: boolean
}) {
  const shown = useMemo(() => {
    // her standing books in shelf order: a pepernoot hides right of one (any book, when none stands)
    // only on the shelves in her first view (Hanna, 5 December 2026)
    const candidates = pepernootCandidates(
      books.filter((b) => layout.slots.has(b.id) && layout.dims.has(b.id)).map((b) => ({ id: b.id, row: layout.slots.get(b.id)!.row, x: layout.slots.get(b.id)!.x })),
      rows,
      hidden,
    )
    // right of a standing book's spine; beside a lying or face-out book, past its cover
    const besideX = (id: string, i: number) => {
      const slot = layout.slots.get(id)!
      const dims = layout.dims.get(id)!
      const half = slot.pose === 'standing' ? dims.t / 2 : Math.max(dims.w, dims.h) / 2
      // two by the same pile lie side by side
      return slot.x + half + R * 0.6 + i * R * 2.4
    }
    // never where the middle post stands (D-0161)
    const last = Math.max(0, ...list.map((p) => p.i))
    const placed = candidates.filter((b) => clearOfPost(besideX(b.id, 0) - R, besideX(b.id, last) + R, layout.post))
    const standing = placed.filter((b) => layout.slots.get(b.id)!.pose === 'standing')
    const ids = (standing.length ? standing : placed).map((b) => b.id)
    const where = pepernootBooks(list, ids)
    return list.flatMap((p) => {
      const id = where.get(p.i)
      const slot = id ? layout.slots.get(id) : undefined
      if (!id || !slot) return []
      const at: [number, number, number] = [besideX(id, p.i), rowFloorY(slot.row, layout.rows) + R * 0.7, PEPERNOOT_Z]
      return [{ i: p.i, at }]
    })
  }, [list, books, layout, rows, hidden])
  const look = useMemo(
    () => ({
      geometry: new THREE.SphereGeometry(R, 9, 7),
      hit: new THREE.BoxGeometry(HIT.w, HIT.h, HIT.d),
      material: new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 0.9 }),
    }),
    [],
  )
  useEffect(
    () => () => {
      look.geometry.dispose()
      look.hit.dispose()
      look.material.dispose()
    },
    [look],
  )
  const [hover, setHover] = useState<number | null>(null)
  return (
    <>
      {shown.map(({ i, at }) => (
        <group key={i} position={at}>
          <mesh geometry={look.geometry} material={look.material} scale={hover === i ? [1.25, 0.95, 1.25] : [1, 0.75, 1]} castShadow={!lite} />
          <mesh
            geometry={look.hit}
            position={[HIT_X, HIT.h / 2 - R * 0.7, 0]}
            visible={false}
            name="pepernoot"
            onClick={(e) => {
              // a tap never starts a pan, and a drag is not a tap
              e.stopPropagation()
              if (e.delta < 5) {
                document.body.style.cursor = ''
                onCollect(i)
              }
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHover(i)
              if (!lite) document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              setHover(null)
              document.body.style.cursor = ''
            }}
          />
        </group>
      ))}
    </>
  )
}
