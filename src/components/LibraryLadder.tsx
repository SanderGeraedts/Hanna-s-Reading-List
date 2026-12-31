import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode, RefObject } from 'react'
import * as THREE from 'three'
import { softBox } from './soft'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { CASE } from '#/lib/bookcase'
import { SHELF } from '#/lib/shelfLayout'
import { LADDER, TRAY, besideWood, holdLadder, ladderDragX, ladderOutAt, ladderShape, ladderStep, newLadderMind, stepLadder, trayHeight } from '#/lib/libraryLadder'
import type { LadderSight, Spot } from '#/lib/libraryLadder'
import { TAP_SECONDS, swayAt } from '#/lib/roomTaps'
import { useRoomTap } from './RoomTaps'

/**
 * While she holds the ladder to move it, the scene's wall drag and swipe leave the view alone
 * (like `dogGrab`): her drag moves only the ladder.
 */
export const ladderGrab = { active: false }

/** what the ladder reads from the scene's scroll every frame */
export interface LadderScroll {
  y: number | null
  min: number
  max: number
  x: number
  roomX: number
  camZ: number
}

/** What the ladder asks the scene every frame: what she wants to see (D-0160). */
export interface LadderAsks extends Pick<LadderSight, 'open' | 'under' | 'spotOf' | 'dropSpot'> {
  /** what she opened or found since the last time this was asked */
  takeNow: () => Spot | null
  drag: () => { x: number; y: number } | null
  /** whether it is a finger that touches the screen, not a mouse */
  finger: () => boolean
  /** her finger takes the ladder: the book it came down on is let go */
  dropBook: () => void
  /** the camera is still on its way to where the view is scrolled, panned and zoomed to */
  easing: (camera: THREE.Camera) => boolean
}

const BRASS = '#c9a24a'
/** a tap on its wood sways it a little (T-0287); her drag moves it as before */
const TAPPED = { roomTap: 'ladder' }
const nothing = () => null
const stop = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.stopPropagation()

/**
 * A hit shape wider than what is drawn, for a finger only: under a mouse it isn't there, because it
 * lies over books she can plainly see and point at (T-0284 review).
 */
export const fingerOnly = (finger: () => boolean) =>
  function raycast(this: THREE.Mesh, ray: THREE.Raycaster, hits: THREE.Intersection[]) {
    if (finger()) THREE.Mesh.prototype.raycast.call(this, ray, hits)
  }

/** Moves each piece to its place and makes them one piece, so they are one draw. */
function merged(pieces: Array<[THREE.BufferGeometry, number, number, number]>): THREE.BufferGeometry {
  const parts = pieces.map(([g, x, y, z]) => g.translate(x, y, z))
  const one = mergeGeometries(parts, false)
  parts.forEach((g) => g.dispose())
  return one
}
/** the ladder's wood has no picture on it: only the shape itself */
const smooth = (g: THREE.BufferGeometry) => g.deleteAttribute('uv')
/** a round bar lying along the case */
const bar = (r: number, w: number, sides: number) => new THREE.CylinderGeometry(r, r, w, sides).rotateZ(Math.PI / 2)

/**
 * The two brass hooks over the rail, in the ladder's own space (its top at the rail). No deeper than
 * the stiles: aside, they hang in front of the column's top block (T-0285).
 */
export const ladderHooks = (): THREE.BufferGeometry =>
  merged([-1, 1].map((s) => [new THREE.BoxGeometry(0.02, 0.05, 0.032), (s * (LADDER.w - LADDER.stile)) / 2, 0.01, 0]))

/** The rail's two brackets, from the columns, a little to the outside so the ladder aside passes them (T-0285). */
export const railBrackets = (innerWidth: number): THREE.BufferGeometry => {
  const deep = LADDER.railOut - CASE.round.out + 0.003
  return merged([-1, 1].map((s) => [new THREE.BoxGeometry(0.007, 0.015, deep), s * (innerWidth / 2 + CASE.columnAt + 0.0035), 0, -deep / 2]))
}

/**
 * The rolling library ladder on the computer's bookcase (D-0134 §4, D-0160): a brass rail across the
 * case's top and a wooden ladder hooked on it, leaning out to the floor. Where it stands is
 * `stepLadder`'s to say: aside when it covers the books she wants, rolling with the scroll otherwise.
 * She can also drag it along the rail by its stiles, rungs and tray board (Hanna, 2 December);
 * between the rungs the books behind stay tappable. Five draws: its parts are merged by material.
 * `tray`: the books she is reading now, on a small wooden tray hooked onto the ladder that follows
 * the view up and down (Hanna, 2 December).
 */
export function LibraryLadder({
  caseHeight,
  innerWidth,
  wood,
  scroll,
  zoom,
  asks,
  reduced,
  tray,
  pile,
}: {
  caseHeight: number
  innerWidth: number
  /** the case's wood colour */
  wood: string
  scroll: RefObject<LadderScroll>
  zoom: number
  asks: RefObject<LadderAsks>
  reduced: RefObject<boolean>
  /** what rides on the tray (laid out from the tray's floor at y 0), or nothing: then no tray */
  tray?: ReactNode
  /** how high the books on the tray lie, or null without a tray */
  pile: number | null
}) {
  const front = SHELF.depth / 2
  const shape = useMemo(() => ladderShape(caseHeight), [caseHeight])
  const ladder = useRef<THREE.Group>(null)
  const trayGroup = useRef<THREE.Group>(null)
  const woodMesh = useRef<THREE.Mesh>(null)
  const boardMesh = useRef<THREE.Mesh>(null)
  // where it stands and why, kept out of React: nothing here renders again while it moves
  const mind = useMemo(newLadderMind, [])
  const trayY = useRef<number | null>(null)
  const parts = useMemo(() => {
    const half = (LADDER.w - LADDER.stile) / 2
    const inner = LADDER.w - LADDER.stile
    // the ladder hangs from the rail and leans out: in its own space it runs down from the hooks
    const rungs = shape.rungs.map((y) => -(shape.top - y) / Math.cos(shape.angle))
    const both = [-1, 1]
    return {
      // the brass rail across the case's top, on two small brackets from its columns
      rail: merged([
        [bar(LADDER.railR, innerWidth + SHELF.side * 2, 14), 0, 0, 0],
        [railBrackets(innerWidth), 0, 0, 0],
      ]),
      wood: merged([
        ...both.map((s): [THREE.BufferGeometry, number, number, number] => [smooth(softBox(LADDER.stile, shape.length, LADDER.stileDepth, 0.0085)), s * half, -shape.length / 2, 0]),
        ...rungs.map((y): [THREE.BufferGeometry, number, number, number] => [smooth(bar(LADDER.rungR, inner, 12)), 0, y, 0]),
      ]),
      hooks: ladderHooks(),
      trayBase: softBox(TRAY.w, TRAY.h * 0.4, TRAY.d, 0.004),
      // a flat board, no raised edge, so every spine in the stack shows (Hanna, 2 December); a thin
      // brass rail at the back, on two posts, keeps it looking safe
      trayBrass: merged([
        [bar(0.004, TRAY.w, 10), 0, TRAY.h * 0.4 + TRAY.lip, -TRAY.d / 2 + 0.004],
        ...both.map((s): [THREE.BufferGeometry, number, number, number] => [new THREE.CylinderGeometry(0.003, 0.003, TRAY.lip, 10), s * (TRAY.w / 2 - 0.004), TRAY.h * 0.4 + TRAY.lip / 2, -TRAY.d / 2 + 0.004]),
      ]),
      // for a finger only: invisible, a little fatter than the wood, so the thin stiles, rungs and board are easy to drag
      hit: merged([
        ...both.map((s): [THREE.BufferGeometry, number, number, number] => [new THREE.BoxGeometry(LADDER.stile * 2.4, shape.length, LADDER.stileDepth * 1.6), s * half, -shape.length / 2, 0]),
        ...rungs.map((y): [THREE.BufferGeometry, number, number, number] => [bar(LADDER.rungR * 2.4, inner, 6), 0, y, 0]),
      ]),
      trayHit: new THREE.BoxGeometry(TRAY.w, TRAY.h, TRAY.d).translate(0, -TRAY.h * 0.1, 0),
    }
  }, [shape, innerWidth])
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])
  const woodMat = useMemo(() => new THREE.MeshStandardMaterial({ color: wood, roughness: 0.7 }), [wood])
  const brassMat = useMemo(() => new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.35, metalness: 0.7 }), [])
  useEffect(() => () => woodMat.dispose(), [woodMat])
  useEffect(() => () => brassMat.dispose(), [brassMat])

  // moved by hand (Hanna, 2 December): `grab` while she holds it
  const grab = useRef<{ id: number; x: number; hitX: number } | null>(null)
  /** she presses a book on the tray: the ladder waits for her to let go, so her click lands on it */
  const pressed = useRef(false)
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), [])
  const hit = useMemo(() => new THREE.Vector3(), [])
  /** where her pointer meets the ladder's front, along the rail in the ladder's own space, or null */
  const railX = (ray: THREE.Ray): number | null => {
    const parent = ladder.current?.parent
    if (!parent) return null
    hit.set(0, 0, front + LADDER.railOut)
    parent.localToWorld(hit)
    plane.constant = -hit.z
    if (!ray.intersectPlane(plane, hit)) return null
    return parent.worldToLocal(hit).x
  }
  const hold = () => {
    const s = scroll.current
    if (mind.x !== null && s) holdLadder(mind, mind.x, { y: s.y, x: s.x, zoom })
  }
  const letGo = (e: ThreeEvent<PointerEvent>) => {
    const g = grab.current
    if (!g || e.pointerId !== g.id) return
    e.stopPropagation()
    ;(e.target as Element).releasePointerCapture?.(e.pointerId)
    hold()
    grab.current = null
    ladderGrab.active = false
  }
  const take = (e: ThreeEvent<PointerEvent>) => {
    const x = railX(e.ray)
    if (x === null || mind.x === null) return
    ;(e.target as Element).setPointerCapture(e.pointerId)
    hold()
    grab.current = { id: e.pointerId, x: mind.x, hitX: x }
    ladderGrab.active = true
  }
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (e.nativeEvent.pointerType !== 'mouse' || e.button === 0) take(e)
  }
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const g = grab.current
    if (!g || e.pointerId !== g.id) return
    e.stopPropagation()
    const x = railX(e.ray)
    if (x !== null) mind.x = ladderDragX(g.x, g.hitX, x, innerWidth)
  }
  // the drawn wood takes her pointer, so no book behind it lifts or counts as pointed at
  const handle = { onPointerDown: onDown, onPointerMove: onMove, onPointerUp: letGo, onPointerCancel: letGo, onLostPointerCapture: letGo, onPointerOver: stop, onClick: stop }
  // beside the wood a finger is on the book she sees there: only a quick sideways drag takes the ladder
  const beside = useRef<{ id: number; x: number; y: number; t: number } | null>(null)
  const wide = useMemo(() => fingerOnly(() => asks.current.finger()), [asks])
  const margin = {
    raycast: wide,
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      beside.current = null
      // on the wood itself: the wood takes it
      if (e.intersections.some((i) => i.object === woodMesh.current || i.object === boardMesh.current)) return
      // it goes on to the book, which holds the pointer from here; the moves are followed on the window
      beside.current = { id: e.pointerId, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY, t: performance.now() }
    },
  }
  const three = useThree((s) => s.get)
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const besideMove = (e: PointerEvent) => {
    const b = beside.current
    if (!b || b.id !== e.pointerId) return
    const railAt = () => {
      const { camera, gl } = three()
      const r = gl.domElement.getBoundingClientRect()
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
      return railX(ray.ray)
    }
    if (!grab.current) {
      const does = besideWood(e.clientX - b.x, e.clientY - b.y, performance.now() - b.t)
      if (does === 'book') beside.current = null
      if (does !== 'ladder') return
      const x = railAt()
      if (x === null || mind.x === null) return
      asks.current.dropBook()
      hold()
      grab.current = { id: e.pointerId, x: mind.x, hitX: x }
      ladderGrab.active = true
      return
    }
    const x = railAt()
    if (x !== null) mind.x = ladderDragX(grab.current.x, grab.current.hitX, x, innerWidth)
  }
  const besideMoveRef = useRef(besideMove)
  besideMoveRef.current = besideMove
  const holdRef = useRef(hold)
  holdRef.current = hold
  useEffect(() => {
    const up = (e: PointerEvent) => {
      pressed.current = false
      if (beside.current?.id !== e.pointerId) return
      beside.current = null
      if (!grab.current) return
      holdRef.current()
      grab.current = null
      ladderGrab.active = false
    }
    // a second finger is a pinch, not a drag
    const second = (e: PointerEvent) => {
      if (!grab.current && e.pointerId !== beside.current?.id) beside.current = null
    }
    const move = (e: PointerEvent) => besideMoveRef.current(e)
    // before the shelf's own swipe hears of the move
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerdown', second)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerdown', second)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      ladderGrab.active = false
    }
  }, [])

  useFrame(({ camera }, dt) => {
    const s = scroll.current
    const g = ladder.current
    if (!s || !g) return
    const hangs = trayHeight(s.y ?? s.min, shape.top)
    const a = asks.current
    if (grab.current) {
      a.takeNow()
      hold()
      g.position.x = mind.x ?? 0
    } else {
      g.position.x = stepLadder(mind, {
        dt,
        reduced: !!reduced.current,
        innerWidth,
        body: { caseHeight, trayY: hangs, pile },
        scroll: s,
        zoom,
        eye: { x: camera.position.x, y: camera.position.y, d: camera.position.z - front },
        arrive: { x: s.x + s.roomX, y: s.y ?? s.min, d: s.camZ - front },
        easing: a.easing(camera),
        now: a.takeNow(),
        open: a.open,
        drag: a.drag(),
        under: a.under,
        spotOf: a.spotOf,
        dropSpot: a.dropSpot,
        pressed: pressed.current,
      })
    }
    const t = trayGroup.current
    if (t) {
      trayY.current = ladderStep(trayY.current ?? hangs, hangs, dt, trayY.current === null || !!reduced.current)
      t.position.set(0, trayY.current, front + ladderOutAt(trayY.current, caseHeight) + LADDER.stileDepth / 2 + TRAY.d / 2)
    }
  })

  const hookZ = front + LADDER.railOut
  // it rolls a finger's breadth along its rail and back, with the books on its tray
  const rolls = useRef<THREE.Group>(null)
  useRoomTap('ladder', { object: rolls, seconds: TAP_SECONDS.sway, move: (k) => void (rolls.current && (rolls.current.position.x = 0.012 * swayAt(k))) })
  return (
    <group>
      <mesh geometry={parts.rail} material={brassMat} position={[0, shape.top, hookZ]} raycast={nothing} />
      <group ref={rolls}>
      <group ref={ladder}>
        <group position={[0, shape.top, hookZ]} rotation={[-shape.angle, 0, 0]}>
          <mesh ref={woodMesh} userData={TAPPED} geometry={parts.wood} material={woodMat} castShadow {...handle} />
          <mesh geometry={parts.hooks} material={brassMat} raycast={nothing} />
          <mesh geometry={parts.hit} visible={false} {...margin} />
        </group>
        {tray && (
          <group ref={trayGroup}>
            <mesh ref={boardMesh} userData={TAPPED} geometry={parts.trayBase} material={woodMat} position={[0, TRAY.h * 0.2, 0]} castShadow {...handle} />
            <mesh geometry={parts.trayBrass} material={brassMat} raycast={nothing} />
            <mesh geometry={parts.trayHit} visible={false} {...margin} />
            {/* the books keep their own taps; a press on one goes no further, to the books behind it */}
            <group
              position={[0, TRAY.h * 0.4, 0]}
              onPointerDown={(e) => {
                e.stopPropagation()
                pressed.current = true
              }}
            >
              {tray}
            </group>
          </group>
        )}
      </group>
      </group>
    </group>
  )
}
