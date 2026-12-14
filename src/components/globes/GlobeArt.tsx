import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { Season } from '#/lib/garden/seasons'
import type { Globe } from '#/lib/snowGlobes'
import { globeDescription } from '#/lib/snowGlobes'
import { FILL_COLOURS, GROUND_COLOUR, GROUND_Y, WATER_TINT, blink, drift, particleCount, piecePlaces, restingParticles, shake, step } from '#/lib/globeArt'
import type { Particle, PiecePlace } from '#/lib/globeArt'
import { FeltFilter } from '../VillagerArt'

/* ---- reduced motion, as a live value --------------------------------------------------- */

const MQ = '(prefers-reduced-motion: reduce)'
const subscribeMotion = (cb: () => void) => {
  const m = typeof window !== 'undefined' ? window.matchMedia?.(MQ) : undefined
  m?.addEventListener?.('change', cb)
  return () => m?.removeEventListener?.('change', cb)
}
const readMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.(MQ).matches
/** Whether she asked for less motion (follows the setting while the page is open). */
export const useReducedMotion = () => useSyncExternalStore(subscribeMotion, readMotion, () => false)

/* ---- tilt (iPhone asks first) ---------------------------------------------------------- */

type MotionCtor = { requestPermission?: () => Promise<'granted' | 'denied'> }
/** True where the browser asks before giving tilt (Safari on iPhone). */
export const tiltNeedsAsking = () => typeof window !== 'undefined' && typeof (window as unknown as { DeviceMotionEvent?: MotionCtor }).DeviceMotionEvent?.requestPermission === 'function'
export async function askTilt(): Promise<boolean> {
  try {
    const r = await (window as unknown as { DeviceMotionEvent: MotionCtor }).DeviceMotionEvent.requestPermission!()
    return r === 'granted'
  } catch {
    return false
  }
}

/* ---- the drawing ----------------------------------------------------------------------- */

const R = 100
const GROUND_SY = -GROUND_Y * R + 8 // the ground's middle in SVG units (y down)
const sx = (x: number) => x * R
const sy = (y: number) => -y * R

function MainScene({ season }: { season: Season }) {
  const y = GROUND_SY + 6
  if (season === 'winter')
    return (
      <g>
        {/* the frozen pond and the skater */}
        <ellipse cx={30} cy={y + 8} rx={26} ry={6} fill="#bfe0f2" />
        <path d={`M30 ${y - 14} l-5 12 h10 z`} fill="#c0392b" />
        <circle cx={30} cy={y - 17} r={4} fill="#f2d3b8" />
        <rect x={27} y={y - 2} width={2} height={6} fill="#5a3e2b" />
        <rect x={31} y={y - 2} width={2} height={6} fill="#5a3e2b" />
        {/* the cottage */}
        <rect x={-38} y={y - 22} width={34} height={24} fill="#c98b5a" />
        <path d={`M-42 ${y - 22} L-21 ${y - 40} L0 ${y - 22} z`} fill="#ffffff" />
        <rect x={-26} y={y - 12} width={8} height={14} fill="#6b4226" />
        <rect x={-36} y={y - 17} width={7} height={6} fill="#ffe08a" />
        <rect x={-10} y={y - 38} width={5} height={10} fill="#8a5a3c" />
      </g>
    )
  if (season === 'spring')
    return (
      <g>
        <ellipse cx={0} cy={y + 4} rx={52} ry={10} fill="#86c06a" />
        {[-28, 0, 26].map((x, i) => (
          <g key={x}>
            <ellipse cx={x} cy={y - 4 + (i % 2) * 3} rx={10} ry={7} fill="#fffaf0" />
            <circle cx={x + 9} cy={y - 8 + (i % 2) * 3} r={4} fill="#3b3030" />
            <rect x={x - 6} y={y + 1 + (i % 2) * 3} width={2} height={5} fill="#3b3030" />
            <rect x={x + 4} y={y + 1 + (i % 2) * 3} width={2} height={5} fill="#3b3030" />
          </g>
        ))}
      </g>
    )
  if (season === 'summer')
    return (
      <g>
        <ellipse cx={0} cy={y + 6} rx={50} ry={9} fill="#f2e2b0" />
        <rect x={-20} y={y - 28} width={40} height={30} fill="#fffaf0" />
        {[-16, -6, 4, 14].map((x) => (
          <rect key={x} x={x} y={y - 28} width={4} height={30} fill="#6fa8dc" />
        ))}
        <path d={`M-25 ${y - 28} L0 ${y - 44} L25 ${y - 28} z`} fill="#e86a6a" />
        <rect x={-5} y={y - 14} width={10} height={16} fill="#8a5a3c" />
      </g>
    )
  return (
    <g>
      <ellipse cx={0} cy={y + 6} rx={50} ry={9} fill="#8a6a3a" />
      {[-26, -6, 14, 32].map((x, i) => (
        <g key={x}>
          <ellipse cx={x} cy={y - 2 + (i % 2) * 2} rx={11 - (i % 2) * 3} ry={8 - (i % 2) * 2} fill="#f28c28" />
          <rect x={x - 1} y={y - 12 + (i % 2) * 3} width={2.5} height={5} fill="#5f8a45" />
        </g>
      ))}
    </g>
  )
}

function PieceShape({ p }: { p: PiecePlace }) {
  // depth: the back sits higher and a little smaller
  const x = sx(p.x) * 0.86
  const y = GROUND_SY + p.d * 20 + 8
  const k = 0.75 + (p.d + 1) * 0.15
  const c = p.colour
  let body: ReactNode
  if (p.size === 'big')
    body = (
      <g>
        <rect x={-11} y={-36} width={22} height={36} rx={2} fill="#c9a27a" />
        <rect x={-7} y={-30} width={14} height={14} rx={7} fill="#ffe8a8" />
        <path d="M-7 -23 h14 M0 -30 v14" stroke="#8a5a3c" strokeWidth={1.5} />
        <rect x={-9} y={-12} width={18} height={4} fill={c} />
        <rect x={-9} y={-7} width={18} height={4} fill="#6fa8dc" />
      </g>
    )
  else if (p.size === 'medium')
    body = (
      <g>
        <rect x={-8} y={-10} width={16} height={4} fill={c} />
        <rect x={-7} y={-6} width={14} height={3.5} fill="#8a5a3c" />
        <rect x={-6} y={-3} width={2} height={3} fill="#5a3e2b" />
        <rect x={4} y={-3} width={2} height={3} fill="#5a3e2b" />
      </g>
    )
  else
    body = (
      <g>
        <circle cx={0} cy={-3.2} r={3} fill={c} />
        <rect x={-0.6} y={-1} width={1.2} height={1.6} fill="#5a3e2b" />
      </g>
    )
  return <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(2)})`}>{body}</g>
}

function particleShape(season: Season, i: number, ref: (el: SVGElement | null) => void): ReactNode {
  const cols = FILL_COLOURS[season]
  const fill = cols[i % cols.length]
  if (season === 'winter') return <circle key={i} ref={ref} r={2.2} fill={fill} />
  if (season === 'summer') return <circle key={i} ref={ref} r={2.4} fill={fill} />
  if (season === 'spring') return <ellipse key={i} ref={ref} rx={3} ry={1.8} fill={fill} />
  return <ellipse key={i} ref={ref} rx={3.4} ry={1.9} fill={fill} />
}

interface Props {
  globe: Globe
  /** drawn width in CSS px */
  size: number
  /** what shakes it may do; false: a still globe (reduced motion, or a picture) */
  live: boolean
  /** a counter: bump it to shake (Enter, a tilt) */
  shakeSignal?: number
  className?: string
}

/**
 * The felt snow globe (T-0222 Design): a glass ball on a wooden base with the season's scene,
 * its pieces and the fill as soft particles. Live: a tap puffs the fill up from the tapped spot,
 * a drag rocks the globe (at most 8°) and flings the fill, a firm phone shake acts as a strong
 * drag; only while it is on screen. Not live: the fill rests still and taps change nothing.
 */
export function GlobeArt({ globe, size, live, shakeSignal = 0, className }: Props) {
  const felt = `globe-felt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const clip = `${felt}-clip`
  const places = useMemo(() => piecePlaces(globe).sort((a, b) => a.d - b.d), [globe])
  const n = particleCount(globe.fill)
  const particles = useRef<Particle[]>([])
  const els = useRef<Array<SVGElement | null>>([])
  const svgRef = useRef<SVGSVGElement | null>(null)
  const rock = useRef<SVGGElement | null>(null)
  const kick = useRef<() => void>(() => {})
  const anim = useRef({ angle: 0, va: 0, hop: 0, running: false, visible: true, t: 0 })
  const dragAt = useRef<{ x: number; y: number; t: number; startX: number; startY: number; moved: boolean } | null>(null)

  // the particles at rest; drawn where they lie
  useMemo(() => {
    particles.current = restingParticles(n, globe.season)
  }, [n, globe.season])

  const place = (t: number) => {
    const ps = particles.current
    for (let i = 0; i < ps.length; i++) {
      const el = els.current[i]
      if (!el) continue
      const p = ps[i]
      const rot = globe.season === 'spring' || globe.season === 'autumn' ? ` rotate(${((p.phase * 57 + t * 40 * Math.hypot(p.vx, p.vy) * 10) % 360).toFixed(0)})` : ''
      el.setAttribute('transform', `translate(${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)})${rot}`)
      if (globe.season === 'summer') el.setAttribute('opacity', live ? blink(p, t).toFixed(2) : '0.9')
    }
    if (rock.current) rock.current.setAttribute('transform', `translate(0 ${(-anim.current.hop).toFixed(2)}) rotate(${anim.current.angle.toFixed(2)} 0 130)`)
  }

  // the loop: runs while live, on screen, and something moves (or the resting drift)
  useEffect(() => {
    place(0)
    if (!live || typeof requestAnimationFrame === 'undefined') return
    const a = anim.current
    let raf = 0
    let last = 0
    const frame = (now: number) => {
      const dt = last ? (now - last) / 1000 : 0.016
      last = now
      a.t += dt
      const moving = step(particles.current, dt, globe.season, a.t)
      drift(particles.current, a.t)
      // the rock springs back with one small wobble; the hop falls back
      a.va += (-a.angle * 60 - a.va * 7) * Math.min(dt, 0.05)
      if (!dragAt.current) a.angle += a.va * Math.min(dt, 0.05)
      a.hop = Math.max(0, a.hop - dt * 15)
      place(a.t)
      if (a.visible) raf = requestAnimationFrame(frame)
      else a.running = false
      void moving
    }
    kick.current = () => {
      if (a.running || !a.visible) return
      a.running = true
      last = 0
      raf = requestAnimationFrame(frame)
    }
    let io: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined' && svgRef.current) {
      io = new IntersectionObserver((es) => {
        a.visible = es.some((e) => e.isIntersecting)
        if (a.visible) kick.current()
      })
      io.observe(svgRef.current)
    } else kick.current()
    return () => {
      cancelAnimationFrame(raf)
      a.running = false
      io?.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, n, globe.season])

  // Enter, Space or a phone shake from outside
  const firstSignal = useRef(shakeSignal)
  useEffect(() => {
    if (!live || shakeSignal === firstSignal.current) return
    shake(particles.current, { x: 0, y: GROUND_Y }, { vx: 0, vy: 0 }, 1.2)
    anim.current.hop = 3
    kick.current()
  }, [shakeSignal, live])

  // tilt: a firm shake of the phone acts like a strong drag its way
  useEffect(() => {
    if (!live || typeof window === 'undefined') return
    let lastAt = 0
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.acceleration
      if (!acc || acc.x == null || acc.y == null) return
      const m = Math.hypot(acc.x, acc.y)
      const now = Date.now()
      if (m < 12 || now - lastAt < 300) return
      lastAt = now
      shake(particles.current, null, { vx: -(acc.x / m) * 2.2, vy: (acc.y / m) * 2.2 }, 1)
      anim.current.va += -(acc.x / m) * 40
      kick.current()
    }
    window.addEventListener('devicemotion', onMotion)
    return () => window.removeEventListener('devicemotion', onMotion)
  }, [live])

  const toGlobe = (e: ReactPointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect()
    // the viewBox is 240 wide from -120, 270 tall from -112
    return { x: ((e.clientX - r.left) / r.width) * 240 - 120, y: ((e.clientY - r.top) / r.height) * 270 - 112 }
  }
  const onDown = (e: ReactPointerEvent) => {
    if (!live) return
    const p = toGlobe(e)
    dragAt.current = { x: p.x, y: p.y, t: performance.now(), startX: p.x, startY: p.y, moved: false }
    try {
      ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    } catch {
      // not every browser captures (tests)
    }
  }
  const onMove = (e: ReactPointerEvent) => {
    const d = dragAt.current
    if (!d || !live) return
    const p = toGlobe(e)
    const now = performance.now()
    const dt = Math.max(0.016, (now - d.t) / 1000)
    if (Math.hypot(p.x - d.startX, p.y - d.startY) > 6) d.moved = true
    if (d.moved) {
      const vx = (p.x - d.x) / R / dt
      const vy = -(p.y - d.y) / R / dt
      shake(particles.current, null, { vx: Math.max(-3, Math.min(3, vx)) * 0.25, vy: Math.max(-3, Math.min(3, vy)) * 0.25 }, 1)
      anim.current.angle = Math.max(-8, Math.min(8, ((p.x - d.startX) / R) * 16))
      anim.current.va = 0
      kick.current()
    }
    Object.assign(d, { x: p.x, y: p.y, t: now })
  }
  const onUp = () => {
    const d = dragAt.current
    dragAt.current = null
    if (!d || !live) return
    if (!d.moved) {
      shake(particles.current, { x: d.startX / R, y: -d.startY / R }, { vx: 0, vy: 0 }, 1)
      anim.current.hop = 3
    }
    kick.current()
  }

  const ps = particles.current
  const water = WATER_TINT[globe.season]
  return (
    <svg
      ref={svgRef}
      className={className}
      width={size}
      height={(size * 270) / 240}
      viewBox="-120 -112 240 270"
      aria-hidden="true"
      focusable="false"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      style={{ touchAction: live ? 'none' : undefined, display: 'block' }}
    >
      <defs>
        <FeltFilter id={felt} />
        <clipPath id={clip}>
          <circle cx={0} cy={0} r={R - 3} />
        </clipPath>
      </defs>
      <g ref={rock}>
        {/* the wooden base */}
        <g filter={`url(#${felt})`}>
          <path d="M-78 96 L78 96 L92 136 L-92 136 Z" fill="#b07a4a" />
          <rect x={-94} y={132} width={188} height={12} rx={4} fill="#8a5a3c" />
          <rect x={-70} y={108} width={140} height={6} rx={3} fill="#c98b5a" />
        </g>
        {/* the water, the ground, the scene and pieces */}
        <g clipPath={`url(#${clip})`}>
          <circle cx={0} cy={0} r={R} fill={water} />
          <g filter={`url(#${felt})`}>
            <rect x={-R} y={GROUND_SY} width={2 * R} height={R} fill={GROUND_COLOUR[globe.season]} />
            <ellipse cx={0} cy={GROUND_SY} rx={R} ry={22} fill={GROUND_COLOUR[globe.season]} />
            {/* snow lying on the ground grows with the fill (winter) */}
            {globe.season === 'winter' && globe.fill > 0 && <ellipse cx={0} cy={GROUND_SY + 2} rx={R} ry={14 + 10 * globe.fill} fill="#ffffff" opacity={0.35 + 0.6 * globe.fill} />}
            {places.filter((p) => p.size === 'big').map((p, i) => <PieceShape key={`b${i}`} p={p} />)}
            <MainScene season={globe.season} />
            {places.filter((p) => p.size !== 'big').map((p, i) => <PieceShape key={`p${i}`} p={p} />)}
          </g>
          <g>{ps.map((_, i) => particleShape(globe.season, i, (el) => (els.current[i] = el)))}</g>
        </g>
        {/* the glass */}
        <circle cx={0} cy={0} r={R - 1.5} fill="none" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={3} />
        <path d="M-62 -58 A82 82 0 0 1 -20 -86" fill="none" stroke="#ffffff" strokeOpacity={0.8} strokeWidth={6} strokeLinecap="round" />
      </g>
    </svg>
  )
}

/** The globe's one button (T-0222 Design: "Shake the snow globe", with its description). */
export function GlobeButton({ globe, size, live }: { globe: Globe; size: number; live: boolean }) {
  const desc = `globe-desc-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [sig, setSig] = useState(0)
  return (
    <button
      type="button"
      className="globe-button"
      aria-label="Shake the snow globe"
      aria-describedby={desc}
      onClick={(e) => {
        // a pointer's tap is handled by the globe itself; Enter and Space come here with detail 0
        if (e.detail === 0 && live) setSig((n) => n + 1)
      }}
    >
      <GlobeArt globe={globe} size={size} live={live} shakeSignal={sig} />
      <span id={desc} className="visually-hidden">
        {globeDescription(globe)}
      </span>
    </button>
  )
}
