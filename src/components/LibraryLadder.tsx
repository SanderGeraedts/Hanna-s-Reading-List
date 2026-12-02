import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode, RefObject } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { SHELF } from '#/lib/shelfLayout'
import { LADDER, TRAY, handHolds, ladderDragX, ladderOutAt, ladderShape, ladderStep, ladderTarget, scrollShare, trayHeight } from '#/lib/libraryLadder'
import type { LadderHand } from '#/lib/libraryLadder'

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
}

const BRASS = '#c9a24a'
const nothing = () => null

/**
 * The rolling library ladder on the tall computer bookcase (D-0134 §4): a brass rail across the
 * case's top and a wooden ladder hooked on it, leaning out to the floor. It rolls along the rail with
 * the scroll, to the pan when zoomed in, and to a book she opens; eased, or a jump with reduced
 * motion. Low-poly scenery: only the stiles and rungs take her pointer, to drag the ladder along the
 * rail (Hanna, 2 December); between them the books behind stay tappable.
 * `tray`: the books she is reading now, on a small wooden tray hooked onto the ladder that follows
 * the view up and down (Hanna, 2 December).
 */
export function LibraryLadder({
  caseHeight,
  innerWidth,
  wood,
  scroll,
  openX,
  zoomed,
  reduced,
  tray,
}: {
  caseHeight: number
  innerWidth: number
  /** the case's wood colour */
  wood: string
  scroll: RefObject<LadderScroll>
  /** the open book's x, or null */
  openX: number | null
  zoomed: boolean
  reduced: RefObject<boolean>
  /** what rides on the tray (laid out from the tray's floor at y 0), or nothing: then no tray */
  tray?: ReactNode
}) {
  const front = SHELF.depth / 2
  const shape = useMemo(() => ladderShape(caseHeight), [caseHeight])
  const ladder = useRef<THREE.Group>(null)
  const trayGroup = useRef<THREE.Group>(null)
  const at = useRef<{ x: number | null; y: number | null }>({ x: null, y: null })
  const parts = useMemo(() => {
    const stile = new THREE.BoxGeometry(LADDER.stile, shape.length, LADDER.stileDepth)
    const rung = new THREE.CylinderGeometry(LADDER.rungR, LADDER.rungR, LADDER.w - LADDER.stile, 6)
    rung.rotateZ(Math.PI / 2)
    const rail = new THREE.CylinderGeometry(LADDER.railR, LADDER.railR, innerWidth + SHELF.side * 2, 8)
    rail.rotateZ(Math.PI / 2)
    const hook = new THREE.BoxGeometry(0.02, 0.05, 0.05)
    const bracket = new THREE.BoxGeometry(0.015, 0.015, LADDER.railOut)
    const trayBase = new THREE.BoxGeometry(TRAY.w, TRAY.h * 0.4, TRAY.d)
    // a flat board, no raised edge, so every spine in the stack shows (Hanna, 2 December); a thin
    // brass rail at the back keeps it looking safe
    const trayLip = new THREE.CylinderGeometry(0.004, 0.004, TRAY.w, 6)
    trayLip.rotateZ(Math.PI / 2)
    const traySide = new THREE.CylinderGeometry(0.003, 0.003, TRAY.lip, 6)
    // invisible, a little fatter than the wood, so the thin stiles and rungs are easy to take hold of
    const stileHit = new THREE.BoxGeometry(LADDER.stile * 2.4, shape.length, LADDER.stileDepth * 1.6)
    const rungHit = new THREE.CylinderGeometry(LADDER.rungR * 2.4, LADDER.rungR * 2.4, LADDER.w - LADDER.stile, 6)
    rungHit.rotateZ(Math.PI / 2)
    return { stile, rung, rail, hook, bracket, trayBase, trayLip, traySide, stileHit, rungHit }
  }, [shape.length, innerWidth])
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])
  const woodMat = useMemo(() => new THREE.MeshStandardMaterial({ color: wood, roughness: 0.7 }), [wood])
  const brassMat = useMemo(() => new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.35, metalness: 0.7 }), [])
  useEffect(
    () => () => {
      woodMat.dispose()
      brassMat.dispose()
    },
    [woodMat, brassMat],
  )

  // moved by hand (Hanna, 2 December): `grab` while she holds it, `hand` where she left it
  const grab = useRef<{ id: number; x: number; hitX: number } | null>(null)
  const hand = useRef<LadderHand | null>(null)
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), [])
  const hit = useMemo(() => new THREE.Vector3(), [])
  /** where her pointer meets the ladder's front, along the rail in the ladder's own space, or null */
  const railX = (e: ThreeEvent<PointerEvent>): number | null => {
    const parent = ladder.current?.parent
    if (!parent) return null
    hit.set(0, 0, front + LADDER.railOut)
    parent.localToWorld(hit)
    plane.constant = -hit.z
    if (!e.ray.intersectPlane(plane, hit)) return null
    return parent.worldToLocal(hit).x
  }
  const letGo = (e: ThreeEvent<PointerEvent>) => {
    const g = grab.current
    if (!g || e.pointerId !== g.id) return
    e.stopPropagation()
    ;(e.target as Element).releasePointerCapture?.(e.pointerId)
    grab.current = null
    ladderGrab.active = false
    const s = scroll.current
    if (s && at.current.x !== null) hand.current = { x: at.current.x, scrollY: s.y, panX: s.x }
  }
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.nativeEvent.pointerType === 'mouse' && e.button !== 0) return
    e.stopPropagation()
    const x = railX(e)
    if (x === null || at.current.x === null) return
    ;(e.target as Element).setPointerCapture(e.pointerId)
    grab.current = { id: e.pointerId, x: at.current.x, hitX: x }
    ladderGrab.active = true
  }
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const g = grab.current
    if (!g || e.pointerId !== g.id) return
    e.stopPropagation()
    const x = railX(e)
    if (x === null) return
    at.current.x = ladderDragX(g.x, g.hitX, x, innerWidth)
  }
  useEffect(
    () => () => {
      ladderGrab.active = false
    },
    [],
  )

  useFrame((_, dt) => {
    const s = scroll.current
    const g = ladder.current
    if (!s || !g) return
    if (grab.current) {
      g.position.x = at.current.x ?? 0
    } else {
      if (!handHolds(hand.current, { scrollY: s.y, panX: s.x }, openX !== null)) hand.current = null
      const target = ladderTarget({ innerWidth, share: scrollShare(s.y, s.min, s.max), panX: s.x, zoomed, openX, hand: hand.current?.x ?? null })
      const jump = at.current.x === null || !!reduced.current
      at.current.x = ladderStep(at.current.x ?? target, target, dt, jump)
      g.position.x = at.current.x
    }
    const t = trayGroup.current
    if (t) {
      const ty = trayHeight(s.y ?? s.min, shape.top)
      at.current.y = ladderStep(at.current.y ?? ty, ty, dt, at.current.y === null || !!reduced.current)
      t.position.set(0, at.current.y, front + ladderOutAt(at.current.y, caseHeight) + LADDER.stileDepth / 2 + TRAY.d / 2)
    }
  })

  // the ladder hangs from the rail and leans out: in its own space it runs down from the hooks
  const hookZ = front + LADDER.railOut
  const half = (LADDER.w - LADDER.stile) / 2
  return (
    <group>
      {/* the brass rail across the case's top, on two small brackets */}
      <mesh geometry={parts.rail} material={brassMat} position={[0, shape.top, hookZ]} raycast={nothing} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={parts.bracket} material={brassMat} position={[s * (innerWidth / 2 - 0.02), shape.top, front + LADDER.railOut / 2]} raycast={nothing} />
      ))}
      <group ref={ladder}>
        {/* the ladder itself takes hold of her pointer: drag it along the rail (the tray's books keep their own taps) */}
        <group
          position={[0, shape.top, hookZ]}
          rotation={[-shape.angle, 0, 0]}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onLostPointerCapture={letGo}
        >
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh geometry={parts.stile} material={woodMat} position={[s * half, -shape.length / 2, 0]} castShadow raycast={nothing} />
              <mesh geometry={parts.stileHit} position={[s * half, -shape.length / 2, 0]} visible={false} />
              <mesh geometry={parts.hook} material={brassMat} position={[s * half, 0.01, -0.01]} raycast={nothing} />
            </group>
          ))}
          {shape.rungs.map((y) => (
            <group key={y} position={[0, -(shape.top - y) / Math.cos(shape.angle), 0]}>
              <mesh geometry={parts.rung} material={woodMat} raycast={nothing} />
              <mesh geometry={parts.rungHit} visible={false} />
            </group>
          ))}
        </group>
        {tray && (
          <group ref={trayGroup}>
            <mesh geometry={parts.trayBase} material={woodMat} position={[0, TRAY.h * 0.2, 0]} castShadow raycast={nothing} />
            <mesh geometry={parts.trayLip} material={brassMat} position={[0, TRAY.h * 0.4 + TRAY.lip, -TRAY.d / 2 + 0.004]} raycast={nothing} />
            {[-1, 1].map((s) => (
              <mesh key={s} geometry={parts.traySide} material={brassMat} position={[s * (TRAY.w / 2 - 0.004), TRAY.h * 0.4 + TRAY.lip / 2, -TRAY.d / 2 + 0.004]} raycast={nothing} />
            ))}
            <group position={[0, TRAY.h * 0.4, -0.02]}>{tray}</group>
          </group>
        )}
      </group>
    </group>
  )
}
