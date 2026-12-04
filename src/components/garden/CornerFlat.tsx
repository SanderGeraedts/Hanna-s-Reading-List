import type { YearCorner } from '#/lib/garden/corner'
import type { CornerPlaces } from '#/lib/garden/cornerView'
import type { GardenDay } from '#/lib/garden/gardenDay'
import type { DayPlaces } from '#/lib/garden/dayView'
import type { VisitPlace } from '#/lib/garden/creatureVisits'
import type { CreaturePalette } from '#/lib/creatures/species'
import type { Stage } from '#/lib/creatures/creature'

/**
 * The reading corner in the flat garden (Garden part 1, D-0051: both views draw it): the year's
 * reading tree with a book-leaf per book, the series pond with its guests (or frozen), the bench
 * with her things on a reading day, and her dog lying beside it. Plain shapes only, like the rest
 * of the flat garden: no texture, image or filter. Seen from the front like the plants, upright.
 */

/** The flat garden draws the tree a little smaller than the 3D one, so it doesn't cover the path. */
const K = 0.7

const CANOPY = {
  blossom: ['#f6c6d8', '#fbe6ee'],
  green: ['#7fb069', '#98c47e'],
  golden: ['#e2b04a', '#d98f3a'],
  bare: ['#8a6a4e', '#8a6a4e'],
} as const
const LIGHTS = ['#ffd978', '#ffb3c8', '#bfe3ff', '#fff1b8']

const n3 = (v: number) => Math.round(v * 1000) / 1000

/** At most this many leaf colours in the flat view (D-0051 §6: the flat garden stays a few hundred shapes). */
export const FLAT_LEAF_COLOURS = 16

const rgb = (hex: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  const n = m ? parseInt(m[1], 16) : 0x888888
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Each leaf's colour, or with very many different colours the nearest of an even spread of them. */
export function leafColours(leaves: readonly string[]): string[] {
  const distinct = [...new Set(leaves)]
  if (distinct.length <= FLAT_LEAF_COLOURS) return [...leaves]
  const step = distinct.length / FLAT_LEAF_COLOURS
  const palette = Array.from({ length: FLAT_LEAF_COLOURS }, (_, i) => distinct[Math.floor(i * step)])
  const near = new Map<string, string>()
  for (const c of distinct) {
    const [r, g, b] = rgb(c)
    let best = palette[0]
    let d = Infinity
    for (const p of palette) {
      const [pr, pg, pb] = rgb(p)
      const e = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2
      if (e < d) (d = e), (best = p)
    }
    near.set(c, best)
  }
  return leaves.map((c) => near.get(c)!)
}

/** The book-leaves as one path per colour: each leaf a small tilted diamond at its place on the tree. */
function leafPaths(all: readonly string[], onTree: (i: number, n: number) => { x: number; y: number }): Map<string, string> {
  const out = new Map<string, string>()
  const leaves = leafColours(all)
  leaves.forEach((colour, i) => {
    const p = onTree(i, leaves.length)
    const a = (((i * 47) % 90) - 45) * (Math.PI / 180)
    const [lx, ly] = [Math.cos(a) * 0.045, Math.sin(a) * 0.045]
    const [wx, wy] = [-Math.sin(a) * 0.026, Math.cos(a) * 0.026]
    const d = `M${n3(p.x - lx)} ${n3(p.y - ly)}L${n3(p.x + wx)} ${n3(p.y + wy)}L${n3(p.x + lx)} ${n3(p.y + ly)}L${n3(p.x - wx)} ${n3(p.y - wy)}Z`
    out.set(colour, (out.get(colour) ?? '') + d)
  })
  return out
}

export function CornerFlat({
  corner,
  places,
  dog,
  today,
  creatures,
}: {
  corner: YearCorner
  places: CornerPlaces
  dog?: readonly string[] | null
  /** today's surprise, visitor and what her dog is up to (Garden part 2) */
  today?: { day: GardenDay; at: DayPlaces } | null
  /** her creatures visiting today (Hanna, 3 Dec 2026), sitting where what they do happens */
  creatures?: readonly FlatVisitor[] | null
}) {
  const { tree, pond, bench } = corner
  const g = tree.growth
  const r = (0.17 + 0.4 * g) * K
  const trunk = Math.max(0.16 * K, tree.height * K - r * 1.35)
  const blobs = 1 + Math.min(4, Math.floor(g * 5))
  const top = -trunk - r * 0.55
  const around: Array<[number, number]> = [
    [-0.75, 0.15],
    [0.75, 0.1],
    [0, -0.45],
    [0, 0.25],
  ]
  const centres = [{ x: 0, y: top, r }, ...around.slice(0, blobs - 1).map(([dx, dy]) => ({ x: dx * r, y: top + dy * r, r: r * 0.72 }))]
  const bare = tree.look === 'bare'
  const golden = Math.PI * (3 - Math.sqrt(5))
  const onTree = (i: number, n: number, lift = 1) => {
    const c = bare ? { x: 0, y: -trunk * 0.95, r: r * 0.8 } : centres[i % centres.length]
    const t = (i + 0.5) / Math.max(1, n)
    const d = Math.sqrt(t) * c.r * 0.85 * lift
    return { x: c.x + Math.cos(i * golden) * d, y: c.y + Math.sin(i * golden) * d * 0.9 }
  }
  const w = (0.045 + 0.06 * g) * K * 2
  const lights = 8 + Math.round(g * 10)
  const [coat, feather, nose] = dog ?? []
  return (
    <g className="garden-corner" aria-hidden="true">
      {pond && (
        <g transform={`translate(${places.pond.x} ${places.pond.z})`}>
          <ellipse rx={pond.radius * 1.14} ry={pond.radius * 0.9} fill={pond.frozen ? '#e4e8ef' : '#b9b2a6'} />
          <ellipse rx={pond.radius} ry={pond.radius * 0.78} fill={pond.frozen ? '#d9ebf5' : '#7fb7d6'} />
          {pond.frozen ? (
            <>
              <ellipse cx={-pond.radius * 0.3} cy={-pond.radius * 0.2} rx={pond.radius * 0.35} ry={pond.radius * 0.2} fill="#f3f6fb" />
              <path d={`M ${-pond.radius * 0.1} 0 l ${pond.radius * 0.3} ${pond.radius * 0.15} l ${pond.radius * 0.2} -${pond.radius * 0.1}`} stroke="#ffffff" strokeWidth={0.03} fill="none" />
            </>
          ) : (
            <>
              {Array.from({ length: pond.guests.lilies }, (_, i) => {
                const a = i * golden + 0.6
                return (
                  <g key={`l${i}`} transform={`translate(${Math.cos(a) * pond.radius * 0.58} ${Math.sin(a) * pond.radius * 0.42})`}>
                    <circle r={0.085} fill="#6fa35a" />
                    <circle cx={0.02} cy={-0.01} r={0.03} fill="#f7c3d6" />
                  </g>
                )
              })}
              {Array.from({ length: pond.guests.frogs }, (_, i) => {
                const a = i * golden + 0.6
                const x = i < pond.guests.lilies ? Math.cos(a) * pond.radius * 0.58 : -pond.radius
                const y = i < pond.guests.lilies ? Math.sin(a) * pond.radius * 0.42 : 0
                return (
                  <g key={`f${i}`} transform={`translate(${x} ${y - 0.04})`}>
                    <ellipse rx={0.07} ry={0.05} fill="#7cae4f" />
                    <circle cx={-0.03} cy={-0.045} r={0.018} fill="#3e5a2a" />
                    <circle cx={0.03} cy={-0.045} r={0.018} fill="#3e5a2a" />
                  </g>
                )
              })}
              {Array.from({ length: pond.guests.ducks }, (_, i) => {
                const x = (i - (pond.guests.ducks - 1) / 2) * pond.radius * 0.55
                const y = pond.radius * 0.12 * (i % 2 ? -1 : 1)
                const dir = i % 2 ? 1 : -1
                return (
                  <g key={`d${i}`} transform={`translate(${x} ${y}) scale(${dir} 1)`}>
                    <ellipse rx={0.11} ry={0.065} fill="#f4efe6" />
                    <circle cx={0.09} cy={-0.07} r={0.045} fill="#4f8a5b" />
                    <path d="M 0.13 -0.075 l 0.05 0.012 l -0.05 0.012 Z" fill="#e8a33c" />
                  </g>
                )
              })}
            </>
          )}
        </g>
      )}
      <g transform={`translate(${places.tree.x} ${places.tree.z})`}>
        <ellipse cx={0} cy={0} rx={0.3 + r * 0.5} ry={0.1} fill="#000" opacity={0.15} />
        <rect x={-w / 2} y={-trunk} width={w} height={trunk} rx={w / 3} fill="#7a5a40" />
        {[-1, 1].map((side) => (
          <line key={side} x1={0} y1={-trunk * 0.9} x2={side * r * 0.7} y2={-trunk - r * 0.45} stroke="#7a5a40" strokeWidth={w * 0.5} strokeLinecap="round" />
        ))}
        {bare ? (
          <>
            {[-0.3, 0.05, 0.3].map((dx) => (
              <line key={dx} x1={0} y1={-trunk} x2={dx * r * 1.6} y2={-trunk - r * 0.85} stroke="#7a5a40" strokeWidth={w * 0.3} strokeLinecap="round" />
            ))}
            {tree.snow && (
              <>
                <ellipse cx={-r * 0.62} cy={-trunk - r * 0.5} rx={r * 0.22} ry={r * 0.07} fill="#f3f6fb" />
                <ellipse cx={r * 0.62} cy={-trunk - r * 0.5} rx={r * 0.22} ry={r * 0.07} fill="#f3f6fb" />
              </>
            )}
          </>
        ) : (
          centres.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} fill={CANOPY[tree.look][i % 2]} />)
        )}
        {/* a small leaf per book in its colour; one path per colour, so a full year stays a handful of shapes */}
        {[...leafPaths(tree.leaves, onTree)].map(([colour, d]) => (
          <path key={colour} className="book-leaf" d={d} fill={colour} />
        ))}
        {tree.lights &&
          Array.from({ length: lights }, (_, i) => {
            const p = onTree(i + 3, lights + 3, 1.1)
            return <circle key={`x${i}`} cx={p.x} cy={p.y} r={0.03} fill={LIGHTS[i % LIGHTS.length]} />
          })}
      </g>
      <g transform={`translate(${places.bench.x} ${places.bench.z})`}>
        <ellipse cx={0} cy={0.03} rx={0.3} ry={0.06} fill="#000" opacity={0.14} />
        <rect x={-0.26} y={-0.34} width={0.52} height={0.12} rx={0.02} fill="#8a6444" />
        <rect x={-0.26} y={-0.18} width={0.52} height={0.05} rx={0.015} fill="#9a7250" />
        <rect x={-0.24} y={-0.13} width={0.035} height={0.14} fill="#7a5638" />
        <rect x={0.205} y={-0.13} width={0.035} height={0.14} fill="#7a5638" />
        {bench && (
          <>
            <rect x={-0.24} y={-0.21} width={0.17} height={0.04} rx={0.01} fill="#f4b6cf" />
            <rect x={-0.24} y={-0.17} width={0.17} height={0.1} rx={0.01} fill="#eaa2c0" />
            {bench.book && (
              <>
                <path d="M -0.04 -0.2 L 0.11 -0.2 L 0.11 -0.185 L -0.04 -0.185 Z" fill={bench.book.color} />
                <path d="M -0.035 -0.2 Q 0.0 -0.235 0.035 -0.205 L 0.035 -0.195 Q 0 -0.215 -0.035 -0.19 Z" fill="#fbf6ea" />
                <path d="M 0.035 -0.205 Q 0.07 -0.235 0.105 -0.2 L 0.105 -0.19 Q 0.07 -0.215 0.035 -0.195 Z" fill="#fbf6ea" />
              </>
            )}
            <rect x={0.16} y={-0.27} width={0.055} height={0.07} rx={0.01} fill="#c8b1ee" />
            <path d="M 0.215 -0.255 q 0.03 0.015 0 0.035" stroke="#c8b1ee" strokeWidth={0.012} fill="none" />
          </>
        )}
      </g>
      {today && <DayFlat day={today.day} at={today.at} />}
      {dog && <DogFlat colours={[coat, feather, nose]} spot={today?.at.dog ?? places.dog} sitting={!!today?.at.sitting} onBench={!!today?.at.onBench} roll={today?.day.dog === 'roll'} butterfly={today?.day.dog === 'butterflies'} />}
      {creatures?.map((c) => <CreatureFlat key={c.place.petId} visitor={c} />)}
    </g>
  )
}

/** A creature out in the flat garden: its place (`creatureVisits.ts`), its colours and its age. */
export interface FlatVisitor {
  place: VisitPlace
  palette: Pick<CreaturePalette, 'body' | 'belly' | 'accent' | 'nose' | 'eye'>
  stage: Stage
}

const FLAT_SIZE: Record<Stage, number> = { baby: 0.8, young: 0.95, grown: 1.1 }

/**
 * One of her creatures in the flat garden: a little round creature in its own colours, sitting
 * where what it does happens (by the pond, under the tree, by the beds, beside her dog), with its
 * small prop. Still, like everything in the flat garden; at most ten plain shapes.
 */
function CreatureFlat({ visitor: { place, palette, stage } }: { visitor: FlatVisitor }) {
  const k = FLAT_SIZE[stage]
  // the drawing faces left, like the dog; a spot facing +x mirrors it
  const mirror = Math.sin(place.turn) > 0.2 ? -1 : 1
  const rolled = place.doing === 'dog-roll'
  return (
    <g className="garden-creature" data-doing={place.doing} transform={`translate(${n3(place.x)} ${n3(place.z)}) scale(${n3(mirror * k)} ${n3(k)})`}>
      <ellipse cx={0} cy={0.02} rx={0.1} ry={0.035} fill="#000" opacity={0.14} />
      <g transform={rolled ? 'translate(0 -0.15) scale(1 -1)' : undefined}>
        <ellipse cx={0.01} cy={-0.07} rx={0.075} ry={0.08} fill={palette.body} />
        <ellipse cx={-0.015} cy={-0.06} rx={0.04} ry={0.05} fill={palette.belly} />
        <circle cx={-0.02} cy={-0.18} r={0.06} fill={palette.body} />
        <path d="M -0.06 -0.215 l -0.01 -0.06 l 0.04 0.035 Z M 0.01 -0.225 l 0.02 -0.055 l 0.02 0.05 Z" fill={palette.accent} />
        <circle cx={-0.045} cy={-0.19} r={0.011} fill={palette.eye} />
        <circle cx={-0.075} cy={-0.165} r={0.009} fill={palette.nose} />
      </g>
      {place.doing === 'water' && <path d="M -0.16 -0.05 h 0.06 v 0.05 h -0.06 Z M -0.16 -0.04 l -0.05 -0.03" fill="#9fc3ec" stroke="#9fc3ec" strokeWidth={0.012} />}
      {place.doing === 'leaf' && <path d="M -0.05 -0.25 q 0.05 -0.07 0.1 -0.03 q -0.05 0.06 -0.1 0.03 Z" fill="#7fb069" />}
      {place.doing === 'seed' && <path d="M -0.15 0 h 0.012 v 0.012 h -0.012 Z M -0.12 0.015 h 0.012 v 0.012 h -0.012 Z M -0.18 0.02 h 0.012 v 0.012 h -0.012 Z" fill="#d9c08a" />}
      {place.doing === 'splash' && <path d="M -0.15 -0.03 q 0.02 -0.05 0.04 0 M -0.19 -0.01 q 0.02 -0.04 0.035 0" stroke="#bfe3ff" strokeWidth={0.012} fill="none" />}
    </g>
  )
}

/**
 * Her dog in the flat garden: lying (by the bench, digging, napping on the bench, rolling with her
 * paws up) or sitting up (by today's stone, saying hello to a visitor, watching a butterfly). Still,
 * like everything in the flat garden; facing the way her spot says.
 */
export function DogFlat({
  colours: [coat, feather, nose],
  spot,
  sitting,
  onBench,
  roll,
  butterfly,
}: {
  colours: readonly string[]
  spot: { x: number; z: number; turn: number }
  sitting: boolean
  onBench: boolean
  roll: boolean
  butterfly: boolean
}) {
  // the drawing faces left; a spot facing +x mirrors it
  const mirror = Math.sin(spot.turn) > 0.2 ? -1 : 1
  const lift = onBench ? -0.17 : 0
  return (
    <g className="garden-dog" data-pose={sitting ? 'sit' : roll ? 'roll' : onBench ? 'bench' : 'lie'} transform={`translate(${spot.x} ${spot.z + lift}) scale(${mirror} 1)`}>
      {!onBench && <ellipse cx={0} cy={0.03} rx={sitting ? 0.18 : 0.28} ry={0.06} fill="#000" opacity={0.14} />}
      {sitting ? (
        <>
          {/* sitting up, tail curled round, head high */}
          <path d="M 0.08 0 q 0.14 0.0 0.14 -0.09" stroke={feather} strokeWidth={0.045} strokeLinecap="round" fill="none" />
          <ellipse cx={0.02} cy={-0.1} rx={0.11} ry={0.13} fill={coat} />
          <ellipse cx={-0.05} cy={-0.01} rx={0.07} ry={0.025} fill={feather} />
          <circle cx={-0.04} cy={-0.27} r={0.08} fill={coat} />
          <ellipse cx={-0.1} cy={-0.245} rx={0.045} ry={0.033} fill={feather} />
          <circle cx={-0.14} cy={-0.252} r={0.014} fill={nose} />
          <circle cx={-0.06} cy={-0.29} r={0.011} fill={nose} />
          <path d="M 0 -0.33 q 0.05 0.03 0.03 0.11 q -0.04 -0.02 -0.05 -0.1 Z" fill={coat} style={{ filter: 'brightness(0.9) saturate(1.3)' }} />
          <path d="M -0.07 -0.2 q 0.05 0.025 0.1 0" stroke="#c8b1ee" strokeWidth={0.025} fill="none" />
        </>
      ) : (
        <g transform={roll ? 'translate(0 -0.16) scale(1 -1)' : undefined}>
          {/* lying in the grass, head up (rolling: on her back, paws in the air) */}
          <path d="M 0.14 -0.02 q 0.16 0.0 0.2 -0.05" stroke={feather} strokeWidth={0.05} strokeLinecap="round" fill="none" />
          <ellipse cx={0.04} cy={-0.07} rx={0.19} ry={0.085} fill={coat} />
          <ellipse cx={-0.14} cy={-0.005} rx={0.09} ry={0.025} fill={feather} />
          <circle cx={-0.15} cy={-0.16} r={0.08} fill={coat} />
          <ellipse cx={-0.215} cy={-0.135} rx={0.045} ry={0.033} fill={feather} />
          <circle cx={-0.255} cy={-0.142} r={0.014} fill={nose} />
          <circle cx={-0.17} cy={-0.18} r={0.011} fill={nose} />
          <path d="M -0.11 -0.22 q 0.05 0.03 0.03 0.11 q -0.04 -0.02 -0.05 -0.1 Z" fill={coat} style={{ filter: 'brightness(0.9) saturate(1.3)' }} />
          <path d="M -0.11 -0.1 q 0.04 0.02 0.08 0" stroke="#c8b1ee" strokeWidth={0.025} fill="none" />
        </g>
      )}
      {butterfly && <path className="garden-butterfly" d="M -0.2 -0.42 l -0.05 -0.04 l 0 0.07 Z M -0.2 -0.42 l 0.05 -0.04 l 0 0.07 Z" fill="#f2a7cc" />}
    </g>
  )
}

const RAINBOW = ['#f4a3a8', '#f7d58b', '#a9d8a0', '#9fc3ec']

/** Today's surprise, visitor and treasure in the flat garden: a few plain shapes each. */
function DayFlat({ day, at }: { day: GardenDay; at: DayPlaces }) {
  const s = at.surprise
  const v = at.visitor
  return (
    <g className="garden-today" data-surprise={day.surprise ?? undefined} data-visitor={day.visitor ?? undefined}>
      {day.surprise === 'rainbow' &&
        s &&
        RAINBOW.map((c, i) => {
          const r = s.r * (1 - i * 0.07 - 0.035)
          return <path key={c} d={`M ${n3(s.x - r)} ${n3(s.z)} A ${n3(r)} ${n3(r * 0.8)} 0 0 1 ${n3(s.x + r)} ${n3(s.z)}`} stroke={c} strokeWidth={s.r * 0.07} fill="none" opacity={0.85} />
        })}
      {day.surprise === 'puddle' && s && (
        <>
          <ellipse cx={s.x} cy={s.z} rx={s.r} ry={s.r * 0.55} fill="#a9c6d8" />
          <circle cx={s.x - s.r * 0.6} cy={s.z - 0.05} r={0.045} fill="#9c8aa8" />
          <circle cx={s.x + s.r * 0.55} cy={s.z - 0.02} r={0.045} fill="#8d7f9c" />
        </>
      )}
      {day.surprise === 'mushrooms' &&
        s &&
        [
          [0, 0, 1],
          [0.13, 0.07, 0.75],
          [-0.1, 0.1, 0.6],
        ].map(([dx, dz, k]) => (
          <g key={dx} transform={`translate(${n3(s.x + dx)} ${n3(s.z + dz)}) scale(${k})`}>
            <rect x={-0.015} y={-0.07} width={0.03} height={0.07} fill="#f3ead8" />
            <path d="M -0.06 -0.06 Q 0 -0.13 0.06 -0.06 Z" fill={k === 1 ? '#d4574a' : '#c89a6a'} />
          </g>
        ))}
      {day.surprise === 'frost' && s && (
        <path
          d={Array.from({ length: 7 }, (_, i) => {
            const x = n3(s.x + Math.cos(i * 2.4) * s.r * (0.3 + (i % 3) * 0.2))
            const z = n3(s.z + Math.sin(i * 2.4) * 0.6)
            return `M ${x - 0.07} ${z} h 0.14 M ${x} ${z - 0.07} v 0.14 M ${x - 0.05} ${z - 0.05} l 0.1 0.1 M ${x - 0.05} ${z + 0.05} l 0.1 -0.1`
          }).join(' ')}
          stroke="#f4f8fc"
          strokeWidth={0.018}
          strokeLinecap="round"
          fill="none"
        />
      )}
      {day.visitor && v && (
        <g transform={`translate(${v.x} ${v.z}) scale(${Math.sin(v.turn) > 0 ? -1 : 1} 1)`}>
          <ellipse cx={0} cy={0.02} rx={0.14} ry={0.04} fill="#000" opacity={0.12} />
          {day.visitor === 'hedgehog' && (
            <>
              <path d="M 0.12 -0.01 L 0.1 -0.09 L 0.06 -0.08 L 0.04 -0.14 L 0 -0.1 L -0.03 -0.15 L -0.05 -0.09 L -0.09 -0.11 L -0.1 -0.02 Z" fill="#7a5c44" />
              <ellipse cx={-0.12} cy={-0.03} rx={0.05} ry={0.03} fill="#d9b892" />
              <circle cx={-0.17} cy={-0.035} r={0.012} fill="#2e2420" />
            </>
          )}
          {day.visitor === 'fox' && (
            <>
              <path d="M 0.1 -0.05 q 0.14 -0.02 0.13 -0.1 q -0.06 0.02 -0.12 0.05 Z" fill="#e08a4a" />
              <ellipse cx={0.02} cy={-0.07} rx={0.1} ry={0.06} fill="#e08a4a" />
              <circle cx={-0.09} cy={-0.13} r={0.055} fill="#e89a5a" />
              <path d="M -0.13 -0.16 l 0.01 -0.07 l 0.04 0.05 Z M -0.07 -0.17 l 0.02 -0.07 l 0.03 0.06 Z" fill="#c9733a" />
              <ellipse cx={-0.13} cy={-0.11} rx={0.03} ry={0.02} fill="#fbf2e6" />
            </>
          )}
          {day.visitor === 'deer' && (
            <>
              <path d="M -0.09 -0.2 v 0.2 M -0.05 -0.2 v 0.2 M 0.07 -0.2 v 0.2 M 0.11 -0.2 v 0.2" stroke="#9a7048" strokeWidth={0.025} />
              <ellipse cx={0.01} cy={-0.27} rx={0.15} ry={0.08} fill="#b98a5e" />
              <path d="M -0.1 -0.3 L -0.16 -0.47 L -0.11 -0.48 L -0.05 -0.31 Z" fill="#b98a5e" />
              <ellipse cx={-0.17} cy={-0.49} rx={0.07} ry={0.045} fill="#c49468" />
              <path d="M -0.14 -0.53 l 0.02 -0.08 l 0.03 0.07 Z M -0.19 -0.53 l -0.03 -0.07 l 0.05 0.03 Z" fill="#a87c52" />
              <circle cx={0.16} cy={-0.29} r={0.025} fill="#fbf6ea" />
            </>
          )}
        </g>
      )}
      {day.treasure && at.treasure && (
        <g transform={`translate(${at.treasure.x} ${at.treasure.z})`} data-treasure={day.treasure}>
          <ellipse cx={0} cy={0} rx={0.13} ry={0.05} fill="#8a6a4e" />
          {day.treasure === 'ball' && <circle cx={0} cy={-0.04} r={0.04} fill="#e86f6f" />}
          {day.treasure === 'bone' && <path d="M -0.06 -0.03 h 0.12" stroke="#f6efe2" strokeWidth={0.035} strokeLinecap="round" />}
          {day.treasure === 'key' && <path d="M -0.06 -0.03 h 0.1 m -0.1 0 a 0.025 0.025 0 1 1 0 0.001" stroke="#c9a64a" strokeWidth={0.018} fill="none" />}
        </g>
      )}
    </g>
  )
}
