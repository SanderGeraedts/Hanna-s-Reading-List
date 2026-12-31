import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { isTap, tapAnswer, tapPoints } from '#/lib/roomTaps'
import { keepPressesOf } from './ownPress'
import type { Press, Under } from '#/lib/roomTaps'
import { SHELF } from '#/lib/shelfLayout'
import type { Spot } from '#/lib/libraryLadder'

/**
 * The room's things that answer a tap (T-0287, D-0174). A thing says where it is and how it moves
 * (`useRoomTap`); this file listens to the taps, looks once under the finger, and plays the movement.
 * At rest it costs nothing: nothing is looked up while nobody taps.
 */
export interface RoomThing {
  /** what she taps: it and everything in it */
  object: RefObject<THREE.Object3D | null>
  seconds: number
  /** moves it, `k` from 0 to 1; at 0 and 1 it is at rest */
  move: (k: number) => void
  /** with reduced motion, instead of `move`; left out: it doesn't move at all */
  still?: (k: number) => void
  /** what the tap changes, a moment after it (`at`, a share of the movement); with reduced motion at once */
  change?: { at: number; now: () => void }
}

const things = new Map<string, () => RoomThing>()

/** The things that answer now, for the tests and the pictures. */
export const roomThingIds = (): string[] => [...things.keys()]

/** Lets a thing answer a tap; `thing` may be a new object each render. */
export function useRoomTap(id: string | null, thing: RoomThing) {
  const latest = useRef(thing)
  latest.current = thing
  useEffect(() => {
    if (!id) return
    const get = () => latest.current
    things.set(id, get)
    return () => {
      if (things.get(id) === get) things.delete(id)
    }
  }, [id])
}

/** Plays the movements, one per thing; a second tap while it moves changes nothing. */
export function newTapPlayer() {
  const playing = new Map<string, { thing: () => RoomThing; t: number; changed: boolean }>()
  return {
    tap(id: string, reduced: boolean): boolean {
      const get = things.get(id)
      if (!get || playing.has(id)) return false
      const { change, still } = get()
      if (reduced) change?.now()
      if (!reduced || still) playing.set(id, { thing: get, t: 0, changed: reduced })
      return true
    },
    step(dt: number, reduced: boolean) {
      if (playing.size === 0) return
      for (const [id, p] of playing) {
        const { move, still, change, seconds } = p.thing()
        p.t += dt
        const k = Math.min(1, p.t / seconds)
        ;(reduced ? still : move)?.(k)
        if (change && !p.changed && k >= change.at) {
          p.changed = true
          change.now()
        }
        if (k < 1) continue
        // at rest, whichever way it moved
        move(1)
        still?.(1)
        playing.delete(id)
      }
    },
    /** nothing moves */
    resting: () => playing.size === 0,
  }
}

type Handled = THREE.Object3D & { __r3f?: { handlers?: Record<string, unknown> } }

/** What of the shelf's own handlers lies under the ray: a book, the ladder's wood, or something that opens. */
function ownUnder(ray: THREE.Raycaster, objects: readonly THREE.Object3D[]): Under {
  const hits = ray.intersectObjects([...objects], true).sort((a, b) => a.distance - b.distance)
  for (const h of hits) {
    let shown = true
    let takes = false
    let book: string | undefined
    let thing: string | undefined
    for (let o: Handled | null = h.object as Handled; o; o = o.parent as Handled | null) {
      shown &&= o.visible
      const on = o.__r3f?.handlers
      takes ||= !!(on?.onPointerDown || on?.onPointerUp || on?.onClick)
      book ??= o.userData.bookId as string | undefined
      thing ??= o.userData.roomTap as string | undefined
    }
    if (!shown || !takes) continue
    return thing ? { thing, front: true } : book ? { book } : { own: true }
  }
  return {}
}

/** Where the ray meets a thing first; also the parts whose own hover and taps are switched off. */
function meets(ray: THREE.Raycaster, root: THREE.Object3D): number {
  const hits: THREE.Intersection[] = []
  root.traverseVisible((o) => {
    if (o instanceof THREE.InstancedMesh) THREE.InstancedMesh.prototype.raycast.call(o, ray, hits)
    else if (o instanceof THREE.Mesh) THREE.Mesh.prototype.raycast.call(o, ray, hits)
  })
  return hits.reduce((n, h) => Math.min(n, h.distance), Infinity)
}

function thingUnder(ray: THREE.Raycaster): string | undefined {
  let best: string | undefined
  let near = Infinity
  for (const [id, get] of things) {
    const root = get().object.current
    if (!root) continue
    const d = meets(ray, root)
    if (d < near) [best, near] = [id, d]
  }
  return best
}

/** The book whose own place on the shelf the ray goes through, of the ones on their way back. */
export function placeUnder(ray: THREE.Ray, away: Iterable<readonly [string, Spot]>): string | undefined {
  const at = new THREE.Vector3()
  for (const [id, s] of away) {
    const front = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(s.out + SHELF.depth / 2))
    if (ray.intersectPlane(front, at) && at.x >= s.x0 && at.x <= s.x1 && at.y >= s.y0 && at.y <= s.y1) return id
  }
  return undefined
}

export function RoomTaps({ on, reduced, away, onOpen }: { /** the books on their way back to the shelf, with their places there */ away?: () => Array<[string, Spot]>; /** no book is open or lifted, nothing is being arranged, the shelf is in view */ on: boolean; reduced: RefObject<boolean>; onOpen: (id: string) => void }) {
  const get = useThree((s) => s.get)
  const player = useRef<ReturnType<typeof newTapPlayer>>(null)
  player.current ??= newTapPlayer()
  const latest = useRef({ on, away, onOpen })
  latest.current = { on, away, onOpen }
  useFrame((_, dt) => player.current!.step(Math.min(dt, 0.1), reduced.current))

  useEffect(() => {
    const el = get().gl.domElement
    // whatever a tap opens, by RoomTaps or by the room's own handlers, that tap's click never presses it
    keepPressesOf(el)
    const ray = new THREE.Raycaster()
    /** what lies under a tap's points, looked up once, when she taps */
    const look = (x: number, y: number, touch: boolean): Under[] => {
      const { camera, internal } = get()
      const box = el.getBoundingClientRect()
      const at = ([dx, dy]: [number, number]) => ray.setFromCamera(new THREE.Vector2(((x + dx - box.left) / box.width) * 2 - 1, 1 - ((y + dy - box.top) / box.height) * 2), camera)
      const points = tapPoints(touch)
      at(points[0])
      const middle = ownUnder(ray, internal.interaction)
      // only the middle can take a tap for itself: then there is nothing more to look for
      if (middle.own || middle.book || middle.front) return [middle]
      const back = placeUnder(ray.ray, latest.current.away?.() ?? [])
      if (back) return [{ away: back }]
      const under: Under[] = []
      for (const p of points) {
        at(p)
        const book = ownUnder(ray, internal.interaction).book
        under.push({ book, thing: thingUnder(ray) })
        // the nearest book wins: nothing more to look for
        if (book) break
      }
      return under
    }
    let press: (Press & { id: number }) | null = null
    const fingers = new Set<number>()
    const down = (e: PointerEvent) => {
      fingers.add(e.pointerId)
      // a second finger is a pinch
      press = latest.current.on && e.button === 0 && fingers.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, touch: e.pointerType !== 'mouse' } : null
    }
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId)
      const p = press
      if (!p || p.id !== e.pointerId) return
      press = null
      if (!latest.current.on || e.type === 'pointercancel' || !isTap(p, { x: e.clientX, y: e.clientY, t: e.timeStamp })) return
      const does = tapAnswer(look(p.x, p.y, p.touch))
      if (!does) return
      if ('open' in does) latest.current.onOpen(does.open)
      else player.current!.tap(does.move, reduced.current)
    }
    // the dev server only: which things answer and where, for checks and pictures
    const w = window as unknown as { __taps?: unknown }
    if (import.meta.env.DEV) {
      w.__taps = {
        ids: roomThingIds,
        answer: (x: number, y: number, touch: boolean) => {
          const under = look(x, y, touch)
          return { does: tapAnswer(under), middle: under[0] }
        },
        tap: (id: string) => player.current!.tap(id, reduced.current),
        resting: () => player.current!.resting(),
      }
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      delete w.__taps
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [get, reduced])

  return null
}
