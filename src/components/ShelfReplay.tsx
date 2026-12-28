import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Book } from '#/lib/library'
import type { SortKey } from '#/lib/sortKeys'
import type { Wood } from '#/lib/room'
import { bookDims } from '#/lib/shelfLayout'
import type { BookDims } from '#/lib/shelfLayout'
import { finishedTitles, paleColour, replayBooks, replayEvents, replayOrder, tickerDay } from '#/lib/replay'
import { CASE, MOTION, dayAt, highlightAt, planReplay, poseAt, rowFloor } from '#/lib/replayPlan'
import type { PlannedHighlight, ReplayPlan } from '#/lib/replayPlan'
import { woodColour } from './textures'
import { useReducedMotion } from './creatures/pose'
import { useNarrow } from './common'

/**
 * The shelf replay (T-0250, "Watch your shelf grow"): her year on a little bookcase, books she
 * got arriving pale on the bottom shelves and finished books flying up to the top in their real
 * colours. `ReplayPlayer` is the bookcase with its ticker, highlight line and buttons; the
 * pop-up (`ShelfReplayDialog`) and the year story's slide both use it. Nothing is saved.
 */

export interface ReplayProps {
  books: Book[]
  year: number
  /** the last day it plays (today, or 31 December) */
  to: string
  arrangement: SortKey | null | undefined
  wood: Wood
}

function useAccent(): string {
  return useMemo(() => {
    if (typeof document === 'undefined') return '#e0a040'
    const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
    try {
      return v ? `#${new THREE.Color(v).getHexString()}` : '#e0a040'
    } catch {
      return '#e0a040'
    }
  }, [])
}

/** The books' sizes, from bookLooks via the shelf's own bookDims. */
function useDims(books: Book[]): Map<string, BookDims> {
  return useMemo(() => new Map(books.map((b) => [b.id, bookDims(b)])), [books])
}

export function useReplayPlan({ books, year, to, arrangement }: Omit<ReplayProps, 'wood'>) {
  const dims = useDims(books)
  return useMemo(() => {
    const shelf = replayBooks(books, to)
    const order = replayOrder(shelf, arrangement)
    const events = replayEvents(books, year, to, order)
    const plan = planReplay(events, `${year}-01-01`, to, order, (id) => dims.get(id)?.t ?? 0.03)
    return { plan, events, titles: finishedTitles(events, books) }
  }, [books, year, to, arrangement, dims])
}

/** Is anything moving at `t` (an event's animation, the case growing, a glow)? Then draw. */
function moving(plan: ReplayPlan, t: number): boolean {
  for (const s of plan.pacing.steps) {
    if (s.start > t + 0.05) return false
    if (t <= s.end + MOTION.camera) return true
  }
  return false
}

export function ReplayPlayer({
  props,
  endDay,
  endLine,
  skip,
  closeButton,
  focusPause = false,
  playing: playingFromOutside = true,
}: {
  props: ReplayProps
  /** the ticker at the end: "Today, 15 July" or "31 December" */
  endDay: string
  /** the highlight line at the end: "Your year so far" or "Your year" */
  endLine: string
  /** offer Skip to today (the pop-up; in the story a tap is the skip) */
  skip?: boolean
  /** the end state's Close button (the pop-up) */
  closeButton?: React.ReactNode
  /** focus Pause when it opens (the pop-up) */
  focusPause?: boolean
  /** false holds it (the story's slide before it is reached) */
  playing?: boolean
}) {
  const { plan, titles } = useReplayPlan(props)
  const reduced = useReducedMotion()
  const time = useRef(0)
  const [playing, setPlaying] = useState(playingFromOutside)
  const [ended, setEnded] = useState(false)
  const [day, setDay] = useState(() => dayAt(plan.pacing, 0))
  const [hl, setHl] = useState<PlannedHighlight | null>(null)
  const draw = useRef<() => void>(() => {})
  const pauseBtn = useRef<HTMLButtonElement>(null)
  const againBtn = useRef<HTMLButtonElement>(null)
  const focusNext = useRef<'pause' | 'again' | null>(null)

  const show = useCallback(
    (t: number) => {
      setDay(dayAt(plan.pacing, t))
      setHl(highlightAt(plan.pacing, t)?.highlight ?? null)
      draw.current()
    },
    [plan],
  )

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const dt = Math.min(0.25, (now - last) / 1000)
      last = now
      time.current = Math.min(plan.pacing.total, time.current + dt)
      const t = time.current
      setDay((d) => {
        const n = dayAt(plan.pacing, t)
        return n === d ? d : n
      })
      const h = highlightAt(plan.pacing, t)?.highlight ?? null
      setHl((old) => (old === h || (old && h && old.start === h.start) ? old : h))
      if (moving(plan, t)) draw.current()
      if (t >= plan.pacing.total) {
        draw.current()
        setPlaying(false)
        setEnded(true)
        focusNext.current = 'again'
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, plan])

  // Focus on open (the pop-up) is its own mount effect, so StrictMode's second run focuses Pause
  // again after the pop-up's simulated cleanup has sent the focus back to the pill (T-0250).
  useEffect(() => {
    if (focusPause) pauseBtn.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [])

  useEffect(() => {
    if (focusNext.current === 'pause' && pauseBtn.current) pauseBtn.current.focus()
    else if (focusNext.current === 'again' && againBtn.current) againBtn.current.focus()
    else return
    focusNext.current = null
  })

  const skipToEnd = () => {
    time.current = plan.pacing.total
    setPlaying(false)
    setEnded(true)
    focusNext.current = 'again'
    show(plan.pacing.total)
  }
  const again = () => {
    time.current = 0
    setEnded(false)
    setPlaying(true)
    focusNext.current = 'pause'
    show(0)
  }

  return (
    <div className="replay">
      <p className="replay-ticker">{ended ? endDay : day ? tickerDay(day) : ''}</p>
      <p className="replay-highlight" aria-live="polite">
        {ended ? (
          <>
            {endLine}
            {titles.length > 0 && <span className="visually-hidden"> Finished this year: {titles.join(', ')}.</span>}
          </>
        ) : hl ? (
          hl.kind === 'five' ? (
            <>
              <span aria-hidden>★★★★★ </span>
              <span className="visually-hidden">Five stars: </span>
              {hl.title}
            </>
          ) : (
            hl.text
          )
        ) : null}
      </p>
      <ReplayCanvas plan={plan} props={props} time={time} reduced={reduced} drawRef={draw} />
      <div className="replay-controls" onClick={(e) => e.stopPropagation()}>
        {ended ? (
          <>
            <button type="button" className="btn primary small" ref={againBtn} onClick={again}>
              Play again
            </button>
            {closeButton}
          </>
        ) : (
          <>
            <button type="button" className="btn primary small" ref={pauseBtn} onClick={() => setPlaying((p) => !p)}>
              {playing ? 'Pause' : 'Play'}
            </button>
            {skip && (
              <button type="button" className="btn small" onClick={skipToEnd}>
                Skip to today
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function ReplayCanvas({ plan, props, time, reduced, drawRef }: { plan: ReplayPlan; props: ReplayProps; time: React.RefObject<number>; reduced: boolean; drawRef: React.RefObject<() => void> }) {
  const narrow = useNarrow()
  return (
    <div className="replay-canvas" aria-hidden="true">
      <Canvas frameloop="demand" dpr={narrow ? [1, 1.5] : [1, 1.5]} camera={{ fov: 30, position: [0, -0.5, 4], near: 0.1, far: 30 }} gl={{ antialias: true, alpha: true }} tabIndex={-1}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[1.5, 2.5, 4]} intensity={1.6} />
        <ReplayScene plan={plan} props={props} time={time} reduced={reduced} drawRef={drawRef} />
      </Canvas>
    </div>
  )
}

const box = new THREE.BoxGeometry(1, 1, 1)

/** An instanced Lambert material with a fade and a soft glow per book. */
function bookMaterial(accent: string): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ transparent: true })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = { value: new THREE.Color(accent) }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFade;\nattribute float aGlow;\nvarying float vFade;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;\nvGlow = aGlow;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uGlow;\nvarying float vFade;\nvarying float vGlow;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uGlow, vGlow * 0.45);\ngl_FragColor.a *= vFade;')
  }
  return m
}

function ReplayScene({ plan, props, time, reduced, drawRef }: { plan: ReplayPlan; props: ReplayProps; time: React.RefObject<number>; reduced: boolean; drawRef: React.RefObject<() => void> }) {
  const { invalidate, camera, size } = useThree()
  const accent = useAccent()
  const dims = useDims(props.books)
  const byId = useMemo(() => new Map(props.books.map((b) => [b.id, b])), [props.books])
  const ids = useMemo(() => [...new Set(plan.pacing.steps.map((s) => s.event.id))], [plan])
  const slot = useMemo(() => new Map(ids.map((id, i) => [id, i])), [ids])
  const count = ids.length + 1 // one more for a reduced-motion finish's fading pale copy
  const mesh = useRef<THREE.InstancedMesh>(null)
  const material = useMemo(() => bookMaterial(accent), [accent])
  const colours = useMemo(() => {
    const real = new Map<string, THREE.Color>()
    const pale = new Map<string, THREE.Color>()
    for (const id of ids) {
      const c = byId.get(id)?.color ?? '#888888'
      real.set(id, new THREE.Color(/^#[0-9a-f]{6}$/i.test(c) ? c : '#888888'))
      pale.set(id, new THREE.Color(paleColour(c)))
    }
    return { real, pale }
  }, [ids, byId])
  const attrs = useMemo(() => ({ fade: new THREE.InstancedBufferAttribute(new Float32Array(count), 1), glow: new THREE.InstancedBufferAttribute(new Float32Array(count), 1) }), [count])
  const [rows, setRows] = useState({ top: 1, bottom: 1, height: plan.layouts[0].height })
  const wood = woodColour(props.wood)

  useLayoutEffect(() => {
    drawRef.current = invalidate
    invalidate()
  }, [drawRef, invalidate])
  useEffect(() => () => material.dispose(), [material])
  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    m.geometry = box.clone()
    m.geometry.setAttribute('aFade', attrs.fade)
    m.geometry.setAttribute('aGlow', attrs.glow)
    invalidate()
  }, [attrs, invalidate])

  const o = useMemo(() => new THREE.Object3D(), [])
  const c = useMemo(() => new THREE.Color(), [])
  useFrame(() => {
    const m = mesh.current
    if (!m) return
    const { poses, height, topRows, bottomRows } = poseAt(plan, time.current ?? 0, reduced)
    if (topRows !== rows.top || bottomRows !== rows.bottom || Math.abs(height - rows.height) > 1e-4) setRows({ top: topRows, bottom: bottomRows, height })
    // hide every instance, then place the ones with a pose
    for (let i = 0; i < count; i++) {
      o.position.set(0, 0, 0)
      o.rotation.set(0, 0, 0)
      o.scale.set(0, 0, 0)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      attrs.fade.setX(i, 0)
    }
    for (const p of poses) {
      const ghost = p.id.startsWith('ghost:')
      const id = ghost ? p.id.slice(6) : p.id
      const i = ghost ? count - 1 : slot.get(id)
      const d = dims.get(id)
      if (i === undefined || !d) continue
      o.position.set(p.x, p.y + d.h / 2, -CASE.depth / 2 + d.w / 2 + 0.01 + p.z)
      o.rotation.set(0, p.turn, 0)
      o.scale.set(d.t, d.h, d.w)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      c.copy(colours.pale.get(id)!).lerp(colours.real.get(id)!, p.real)
      m.setColorAt(i, c)
      attrs.fade.setX(i, p.opacity)
      attrs.glow.setX(i, p.glow ? 1 : 0)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    attrs.fade.needsUpdate = true
    attrs.glow.needsUpdate = true
    // the camera fits the whole case (it eases with the case's height)
    const cam = camera as THREE.PerspectiveCamera
    const w = CASE.width + CASE.side * 2 + 0.12
    const h = height + 0.12
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const aspect = size.width / Math.max(1, size.height)
    const dist = Math.max(h / 2 / tan, w / 2 / (tan * aspect)) + CASE.depth / 2
    cam.position.set(0, -height / 2, dist)
    cam.lookAt(0, -height / 2, 0)
  })

  const total = rows.top + rows.bottom
  const planks: Array<{ y: number; t: number }> = [{ y: 0, t: CASE.plank }]
  for (let r = 0; r < total; r++) planks.push({ y: rowFloor(r, rows.top), t: r === rows.top - 1 ? CASE.divider : CASE.plank })
  return (
    <group>
      <instancedMesh ref={mesh} args={[undefined, material, count]} frustumCulled={false}>
        <instancedBufferAttribute attach="instanceColor" args={[new Float32Array(count * 3), 3]} />
      </instancedMesh>
      <group>
        {planks.map((p, i) => (
          <mesh key={i} position={[0, p.y - p.t / 2, 0]} geometry={box} scale={[CASE.width + CASE.side * 2, p.t, CASE.depth]}>
            <meshLambertMaterial color={wood} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (CASE.width / 2 + CASE.side / 2), -rows.height / 2, 0]} geometry={box} scale={[CASE.side, rows.height, CASE.depth]}>
            <meshLambertMaterial color={wood} />
          </mesh>
        ))}
        <mesh position={[0, -rows.height / 2, -CASE.depth / 2 - 0.005]} geometry={box} scale={[CASE.width + CASE.side * 2, rows.height, 0.01]}>
          <meshLambertMaterial color={wood} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * The pop-up (T-0250 Design 2): "Your 2027 so far", playing at once, focus on Pause; Escape, ×
 * or a tap outside closes it and the focus goes back to where it came from (`returnFocus`).
 */
export function ShelfReplayDialog({ props, onClose, returnFocus }: { props: ReplayProps; onClose: () => void; returnFocus?: () => HTMLElement | null | undefined }) {
  const sheet = useRef<HTMLElement>(null)
  const keys = useRef({ onClose, returnFocus })
  keys.current = { onClose, returnFocus }
  useEffect(() => {
    const came = document.activeElement
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        keys.current.onClose()
        return
      }
      if (e.key !== 'Tab' || !sheet.current) return
      // Tab stays inside the pop-up
      const all = [...sheet.current.querySelectorAll<HTMLElement>('button:not([disabled])')]
      if (!all.length) return
      const first = all[0]
      const last = all[all.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      } else if (!sheet.current.contains(document.activeElement)) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      const back = keys.current.returnFocus?.() ?? (came instanceof HTMLElement && came !== document.body ? came : null)
      if (back && document.contains(back)) back.focus()
    }
  }, [])
  const end = `Today, ${tickerDay(props.to)}`
  // over the whole app, never under the bottom bar (T-0273)
  return createPortal(
    <div className="quick-backdrop replay-backdrop" onClick={onClose}>
      <section className="quick-sheet replay-sheet" role="dialog" aria-modal="true" aria-labelledby="replay-heading" ref={sheet} onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          <h2 id="replay-heading">Your {props.year} so far</h2>
          <button type="button" className="btn icon small" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <ReplayPlayer
          props={props}
          endDay={end}
          endLine="Your year so far"
          skip
          focusPause
          closeButton={
            <button type="button" className="btn small" onClick={onClose}>
              Close
            </button>
          }
        />
      </section>
    </div>,
    document.body,
  )
}
