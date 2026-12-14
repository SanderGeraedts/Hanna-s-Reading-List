import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, MutableRefObject, PointerEvent as ReactPointerEvent } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { Globe, GlobeYear } from '#/lib/snowGlobes'
import { globeLabelLines, roomButtonName } from '#/lib/snowGlobes'
import { FILL_COLOURS, GROUND_Y, blink, drift, particleCount, restingParticles, shake, step } from '#/lib/globeArt'
import type { Particle } from '#/lib/globeArt'

import { GLOBE_HEIGHT, globeParts } from './globeModel'
import { paint } from '../ChristmasRoom'
import { CASE_W, ROOM_K, SHELF_H, ballAt, globeAt, roomGeometry, shelfCount } from './globeRoomModel'

const FOV = 40
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180)
const GLIDE_MS = 600
const LIVE_MAX = 60

function webglOk(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

interface Spot {
  key: string
  globe: Globe | null
  shelf: number
  slot: number
}

/** What the camera looks at: a shelf height (panning) or a globe (zoomed). */
interface View {
  y: number
  zoom: Spot | null
}

interface Props {
  years: readonly GlobeYear[]
  current: Globe
  onClose: () => void
  reduce: boolean
}

/**
 * The globe room (T-0222 Design, D-0141 §5): its own 3D scene, the light-wood wall display shelf
 * with one shelf per globe year and the globes resting on it; a tap on a globe glides the camera to
 * it (jumps, with reduced motion) and lets her shake it as on the page. Labels and a button per
 * globe sit over the canvas as real text, in shelf order, for the keyboard and screen readers.
 */
export function GlobeRoom({ years, current, onClose, reduce }: Props) {
  const [ok] = useState(() => webglOk())
  const n = shelfCount(years.length)
  const spots = useMemo<Spot[]>(() => years.flatMap((y, shelf) => y.globes.map((globe, slot) => ({ key: `${y.year}-${slot}`, globe, shelf, slot }))), [years])
  const currentShelf = Math.max(0, years.findIndex((y) => y.year === current.year))
  const shelfY = (i: number) => (n - 1 - i) * SHELF_H + SHELF_H / 2
  const view = useRef<View>({ y: shelfY(currentShelf), zoom: null })
  const [zoom, setZoom] = useState<Spot | null>(null)
  const [focusShelf, setFocusShelf] = useState(currentShelf)
  const labels = useRef(new Map<string, HTMLElement>())
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const backRef = useRef<HTMLButtonElement | null>(null)
  const zoomRef = useRef<HTMLButtonElement | null>(null)
  const invalidate = useRef<() => void>(() => {})
  const project = useRef<(p: THREE.Vector3) => { x: number; y: number; r: number }>(() => ({ x: 0, y: 0, r: 0 }))
  const live = useRef<{ shake: (at: { x: number; y: number } | null, push: { vx: number; vy: number }) => void }>({ shake: () => {} })

  useEffect(() => {
    backRef.current?.focus()
  }, [])

  const zoomTo = (s: Spot) => {
    if (!s.globe) return
    view.current.zoom = s
    setZoom(s)
    invalidate.current()
    requestAnimationFrame(() => zoomRef.current?.focus())
  }
  const unzoom = () => {
    const s = view.current.zoom
    if (!s) return
    view.current.zoom = null
    view.current.y = shelfY(s.shelf)
    setZoom(null)
    invalidate.current()
    requestAnimationFrame(() => buttons.current.get(s.key)?.focus())
  }

  // Escape: back to the shelf, then out of the room
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      if (view.current.zoom) unzoom()
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose])

  // pointer on the room: drag pans the shelves; a tap picks the globe under it (or, zoomed, shakes or goes back)
  const drag = useRef<{ x: number; y: number; startX: number; startY: number; t: number; moved: boolean; startView: number } | null>(null)
  const nearest = (cx: number, cy: number): Spot | null => {
    let best: Spot | null = null
    let bestD = Infinity
    for (const s of spots) {
      if (!s.globe) continue
      const p = project.current(new THREE.Vector3(...ballAt(s.shelf, s.slot, n)))
      const d = Math.hypot(p.x - cx, p.y - cy)
      if (d < p.r * 1.3 && d < bestD) {
        best = s
        bestD = d
      }
    }
    return best
  }
  const zoomCircle = () => {
    const s = view.current.zoom
    return s ? project.current(new THREE.Vector3(...ballAt(s.shelf, s.slot, n))) : null
  }
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    drag.current = { x, y, startX: x, startY: y, t: performance.now(), moved: false, startView: view.current.y }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // tests
    }
  }
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    if (Math.hypot(x - d.startX, y - d.startY) > 6) d.moved = true
    const c = zoomCircle()
    const now = performance.now()
    if (c && d.moved && !reduce) {
      const dt = Math.max(0.016, (now - d.t) / 1000)
      live.current.shake(null, { vx: Math.max(-3, Math.min(3, (x - d.x) / c.r / dt)) * 0.25, vy: Math.max(-3, Math.min(3, -(y - d.y) / c.r / dt)) * 0.25 })
    } else if (!c && d.moved) {
      // pan: a screen's height of drag moves the view by what the screen shows
      const h = r.height || 1
      const seen = (2 * camDistance(r.width / h, n) * TAN) / h
      const top = shelfY(0)
      const bottom = shelfY(n - 1)
      view.current.y = Math.max(bottom, Math.min(top, d.startView + (y - d.startY) * seen))
      invalidate.current()
    }
    Object.assign(d, { x, y, t: now })
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    const c = zoomCircle()
    if (c) {
      if (d.moved) return
      const inside = Math.hypot(d.startX - c.x, d.startY - c.y) <= c.r
      if (!inside) unzoom()
      else if (!reduce) live.current.shake({ x: (d.startX - c.x) / c.r, y: -(d.startY - c.y) / c.r }, { vx: 0, vy: 0 })
      return
    }
    if (d.moved) {
      // the shelf now in view gets the detailed drawing
      setFocusShelf(Math.round((n - 1) - (view.current.y - SHELF_H / 2) / SHELF_H))
      return
    }
    const hit = nearest(d.startX, d.startY)
    if (hit) zoomTo(hit)
  }

  const onZoomKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && !reduce) {
      e.preventDefault()
      live.current.shake({ x: 0, y: GROUND_Y }, { vx: 0, vy: 0 })
    }
  }

  return (
    <div className="globe-room" role="dialog" aria-modal="true" aria-label="Globe room">
      <div className="globe-room-top">
        <button ref={backRef} type="button" className="globe-room-back" aria-label="Back to the snow globes" onClick={onClose}>
          ← Back
        </button>
        <h2 className="globe-room-title">Globe room</h2>
      </div>
      {!ok ? (
        <p className="globe-room-loading">The globe room can't open on this device. Your globe is still on the Snow globes page.</p>
      ) : (
        <>
          <div className="globe-room-stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => (drag.current = null)}>
            <Canvas
              className="globe-room-canvas"
              aria-hidden="true"
              tabIndex={-1}
              dpr={[1, 2]}
              frameloop="demand"
              camera={{ fov: FOV, near: 0.05, far: 60, position: [0, view.current.y, 6] }}
              gl={{ antialias: true, alpha: false }}
            >
              <Room
                years={years}
                n={n}
                spots={spots}
                view={view}
                zoom={zoom}
                focusShelf={focusShelf}
                reduce={reduce}
                labels={labels}
                invalidateRef={invalidate}
                projectRef={project}
                liveRef={live}
              />
            </Canvas>
          </div>
          {/* the labels and the globes' buttons, in shelf order (top shelf, left to right) */}
          <div className="globe-room-labels" hidden={!!zoom}>
            {spots.map((s) => {
              const [a, b] = globeLabelLines(s.globe?.season ?? (['winter', 'spring', 'summer', 'autumn'] as const)[s.slot], years[s.shelf].year)
              const isNow = !!s.globe && s.globe.season === current.season && s.globe.year === current.year
              const text = (
                <>
                  <span className="globe-label-line">
                    {isNow && <span className="globe-label-dot" aria-hidden="true" />}
                    {a}
                  </span>
                  <span className="globe-label-line">{b}</span>
                </>
              )
              return s.globe ? (
                <button
                  key={s.key}
                  type="button"
                  className="globe-label"
                  aria-label={roomButtonName(s.globe)}
                  ref={(el) => {
                    if (el) {
                      labels.current.set(s.key, el)
                      buttons.current.set(s.key, el)
                    }
                  }}
                  onClick={() => zoomTo(s)}
                >
                  {text}
                </button>
              ) : (
                <div key={s.key} className="globe-label globe-label-muted" aria-hidden="true" ref={(el) => void (el && labels.current.set(s.key, el))}>
                  {text}
                </div>
              )
            })}
          </div>
          {zoom?.globe && (
            <>
              <p className="globe-room-zoomlabel" aria-hidden="true">
                {globeLabelLines(zoom.globe.season, zoom.globe.year).join(' ')}
              </p>
              <button ref={zoomRef} type="button" className="globe-room-zoomed visually-hidden" aria-label="Shake the snow globe" onKeyDown={onZoomKey}>
                Shake the snow globe
              </button>
              <button type="button" className="btn primary globe-room-shelf" onClick={unzoom}>
                Back to the shelf
              </button>
            </>
          )}
        </>
      )}
    </div>
  )
}

/** How far the camera stands for the whole case (phone: the case's width fills about 92 % of it; computer: 3 shelves fill about 70 % of the height). */
function camDistance(aspect: number, _n: number): number {
  if (aspect < 1) return (CASE_W + 0.1) / 0.92 / (2 * TAN * aspect)
  return (3 * SHELF_H + 0.06) / 0.7 / (2 * TAN)
}

interface RoomProps {
  years: readonly GlobeYear[]
  n: number
  spots: Spot[]
  view: MutableRefObject<View>
  zoom: Spot | null
  focusShelf: number
  reduce: boolean
  labels: MutableRefObject<Map<string, HTMLElement>>
  invalidateRef: MutableRefObject<() => void>
  projectRef: MutableRefObject<(p: THREE.Vector3) => { x: number; y: number; r: number }>
  liveRef: MutableRefObject<{ shake: (at: { x: number; y: number } | null, push: { vx: number; vy: number }) => void }>
}

function Room({ years, n, spots, view, zoom, focusShelf, reduce, labels, invalidateRef, projectRef, liveRef }: RoomProps) {
  const { camera, size, invalidate } = useThree()
  invalidateRef.current = invalidate
  const geo = useMemo(() => roomGeometry(years, zoom?.globe ?? null, focusShelf), [years, zoom, focusShelf])
  useEffect(() => () => [geo.solid, geo.glass, geo.glow].forEach((g) => g?.dispose()), [geo])
  // the zoomed globe on its own, in the shelf globe's detail (its fill is drawn live below)
  const zoomGeo = useMemo(() => {
    if (!zoom?.globe) return null
    const p = globeParts(zoom.globe, globeAt(zoom.shelf, zoom.slot, n), ROOM_K, 'shelf', { fill: false })
    return { solid: paint(p.solid), glass: paint(p.glass), glow: paint(p.glow) }
  }, [zoom, n])
  useEffect(() => () => [zoomGeo?.solid, zoomGeo?.glass, zoomGeo?.glow].forEach((g) => g?.dispose()), [zoomGeo])
  const mats = useMemo(
    () => ({
      solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
      glass: new THREE.MeshStandardMaterial({ color: '#eef6ff', transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      wall: new THREE.MeshStandardMaterial({ color: '#e9d3c0', roughness: 1 }),
    }),
    [],
  )
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])

  // the camera glides (or jumps) to its target
  const glide = useRef<{ from: THREE.Vector3; to: THREE.Vector3; t0: number } | null>(null)
  const target = () => {
    const aspect = size.width / Math.max(1, size.height)
    const z = view.current.zoom
    if (z) {
      const b = ballAt(z.shelf, z.slot, n)
      // the globe fills about 70 % of the screen's width, and leaves room for its label and the button below
      const front = b[2] + ROOM_K
      const d = Math.max((2 * ROOM_K) / 0.7 / (2 * TAN * aspect), (GLOBE_HEIGHT * ROOM_K) / 0.62 / (2 * TAN))
      // the ball a little above the middle of the screen
      return new THREE.Vector3(b[0], b[1] - 0.2 * d * TAN, front + d)
    }
    return new THREE.Vector3(0, view.current.y + 0.12, camDistance(aspect, n))
  }
  useEffect(() => {
    const to = target()
    if (reduce || !glide.current) camera.position.copy(to)
    glide.current = { from: camera.position.clone(), to, t0: performance.now() }
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, size.width, size.height])

  projectRef.current = (p) => {
    const v = p.clone().project(camera)
    const edge = p.clone().add(new THREE.Vector3(ROOM_K, 0, 0)).project(camera)
    return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height, r: Math.abs(edge.x - v.x) * size.width * 0.5 }
  }

  // the zoomed globe's live fill
  const ps = useRef<Particle[]>([])
  const inst = useRef<THREE.InstancedMesh | null>(null)
  const count = zoom?.globe ? particleCount(zoom.globe.fill, LIVE_MAX) : 0
  useEffect(() => {
    ps.current = zoom?.globe ? restingParticles(count, zoom.globe.season) : []
    const m = inst.current
    if (m && zoom?.globe) {
      const cols = FILL_COLOURS[zoom.globe.season]
      const c = new THREE.Color()
      for (let i = 0; i < count; i++) m.setColorAt(i, c.set(cols[i % cols.length]))
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    invalidate()
  }, [zoom, count, invalidate])
  const moving = useRef(false)
  liveRef.current.shake = (at, push) => {
    shake(ps.current, at, push, 1)
    moving.current = true
    invalidate()
  }

  const t = useRef(0)
  const tmp = useMemo(() => new THREE.Object3D(), [])
  useFrame((_, dt) => {
    t.current += dt
    let again = false
    // camera
    const g = glide.current
    if (g) {
      // a pan changes the target without a glide
      if (!view.current.zoom && !zoom) g.to.copy(target())
      const u = reduce ? 1 : Math.min(1, (performance.now() - g.t0) / GLIDE_MS)
      const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2
      camera.position.lerpVectors(g.from, g.to, e)
      if (u < 1) again = true
      else g.from.copy(g.to)
    }
    camera.lookAt(camera.position.x, camera.position.y - (view.current.zoom ? 0 : 0.12), camera.position.z - 6)
    camera.updateMatrixWorld()
    // labels under each globe
    for (const s of spots) {
      const el = labels.current.get(s.key)
      if (!el) continue
      const a = globeAt(s.shelf, s.slot, n)
      const p = projectRef.current(new THREE.Vector3(a[0], a[1] - 0.03, a[2] + 0.08))
      el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, 0)`
    }
    // the zoomed globe's fill
    const m = inst.current
    if (m && zoom?.globe) {
      const season = zoom.globe.season
      if (!reduce && moving.current) moving.current = step(ps.current, dt, season, t.current)
      if (!reduce) drift(ps.current, t.current)
      const b = ballAt(zoom.shelf, zoom.slot, n)
      ps.current.forEach((p, i) => {
        tmp.position.set(b[0] + p.x * ROOM_K * 0.92, b[1] + p.y * ROOM_K * 0.92, b[2] + (((i * 37) % 11) / 11 - 0.5) * ROOM_K)
        const s = season === 'summer' && !reduce ? 0.6 + 0.4 * blink(p, t.current) : 1
        tmp.scale.setScalar(s)
        tmp.updateMatrix()
        m.setMatrixAt(i, tmp.matrix)
      })
      m.instanceMatrix.needsUpdate = true
      if (!reduce) again = true
    }
    if (again) invalidate()
  })

  const wallH = n * SHELF_H + 4
  return (
    <>
      <hemisphereLight args={['#fff4e6', '#8a6a50', 1.1]} />
      <directionalLight position={[1.5, 3, 4]} intensity={1.1} />
      <mesh material={mats.wall} position={[0, wallH / 2 - 2, -0.1]}>
        <planeGeometry args={[30, wallH]} />
      </mesh>
      {geo.solid && <mesh geometry={geo.solid} material={mats.solid} />}
      {geo.glow && <mesh geometry={geo.glow} material={mats.glow} />}
      {geo.glass && <mesh geometry={geo.glass} material={mats.glass} renderOrder={2} />}
      {zoomGeo?.solid && <mesh geometry={zoomGeo.solid} material={mats.solid} />}
      {zoomGeo?.glow && <mesh geometry={zoomGeo.glow} material={mats.glow} />}
      {zoomGeo?.glass && <mesh geometry={zoomGeo.glass} material={mats.glass} renderOrder={3} />}
      {count > 0 && (
        <instancedMesh key={`${zoom?.key}-${count}`} ref={inst} args={[undefined, undefined, count]} frustumCulled={false}>
          <icosahedronGeometry args={[ROOM_K * 0.022, 0]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      )}
    </>
  )
}

