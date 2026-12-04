import { useMemo } from 'react'
import type { Sheep } from '#/lib/garden/sheep'
import { sheepName } from '#/lib/garden/sheep'
import type { NightInstrument } from '#/lib/music/nightStage'
import { starSize } from '#/lib/stars/projection'
import { chartLayout } from '#/lib/stars/chart'
import { litLines } from '#/lib/stars/starSky'
import { FIGURES } from '#/lib/stars/figures'
import type { LitConstellation } from '#/lib/stars/starSky'
import { moonPath } from '#/lib/night/moon'
import type { MoonPhase } from '#/lib/night/moon'
import { SheepIcon } from '../garden/SheepFlat'
import { DogFlat } from '../garden/CornerFlat'
import { NightInstrumentIcon } from '../music/NightStage'
import type { Quilt } from '#/lib/night/quilt'
import { QuiltSquares, quiltBox } from './QuiltDrawing'

/**
 * The night scene on the 🌙 Night page (Hanna, 4 December 2026): one flat storybook drawing, so
 * the 3D garden (at its triangle cap) is left alone.
 *
 * - the SKY: rich midnight blue with golden stars; this season's constellations, their lines
 *   growing star by star, a finished one glowing whole; tonight's real moon phase; a few soft
 *   clouds drifting slowly low in the sky, under the constellations, never over one;
 * - the HILL: moonlit soft green, this year's flock (softly glowing, '+N' when there are too
 *   many), the fence the newest sheep jumps, her dog sitting by it watching, and the night
 *   stage with its instruments, always glowing and swaying.
 *
 * With reduce motion nothing moves. Every constellation, sheep and instrument is a button.
 */

export type Pick =
  | { kind: 'constellation'; l: LitConstellation }
  | { kind: 'sheep'; sheep: Sheep }
  | { kind: 'instrument'; index: number }
  | { kind: 'quilt'; quilt: Quilt }

export interface SceneSize {
  w: number
  h: number
}

/** about two thirds of a phone's height (the scene is drawn full width) */
export const PHONE_SCENE: SceneSize = { w: 360, h: 560 }
export const WIDE_SCENE: SceneSize = { w: 800, h: 430 }

/** A little pseudo-random sequence, so the background stars stand in the same place every time. */
const scatter = (n: number, seed: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453
    const b = Math.sin((i + 1) * 39.3468 + seed * 11.135) * 24634.6345
    return [a - Math.floor(a), b - Math.floor(b)] as [number, number]
  })

const press = (fn: () => void) => ({
  role: 'button' as const,
  tabIndex: 0,
  onClick: fn,
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      fn()
    }
  },
})

interface Props {
  size: SceneSize
  constellations: readonly LitConstellation[]
  moon: MoonPhase
  /** the grazing sheep drawn on the hill, oldest first */
  sheep: readonly Sheep[]
  /** sheep not drawn: the '+N' badge */
  more: number
  /** the newest sheep, while it jumps the fence */
  jumper: Sheep | null
  /** changes to replay the jump */
  jumpKey: number
  instruments: readonly NightInstrument[]
  /** her dog's colours (coat, feathering, nose) and name, when she has met her */
  dog: { colours: readonly string[]; name: string } | null
  lullaby: boolean
  /** seconds the lullaby lasts, so the sheep lie down one by one over it */
  lullabySeconds: number
  reduce: boolean
  empty: boolean
  onPick: (p: Pick) => void
  onFence: () => void
  /** the share picture: nothing to tap, no names anywhere (not even in the labels), nothing moving */
  share?: boolean
  /** how much of the height is sky (the tall share picture has more sky and a lower, smaller hill) */
  skyPart?: number
  /** this year's patchwork quilt (a square per earlier month), lying on the grass with her dog on it */
  quilt?: Quilt
}

export function NightScene({ size, constellations, moon, sheep, more, jumper, jumpKey, instruments, dog, lullaby, lullabySeconds, reduce, empty, onPick, onFence, share = false, skyPart = 0.54, quilt }: Props) {
  // in the share picture nothing is a button and nothing is named
  const tap = share ? () => ({}) : press
  const named = (text: string) => (share ? {} : { 'aria-label': text })
  const { w: W, h: H } = size
  const phone = W < H
  const moonBox = phone ? 72 : 120
  const skyBottom = H * skyPart
  const hillTop = H * (skyPart + 0.06)
  // a storybook chart: spread over the whole sky, clear of the moon, each as big as fits (no overlaps)
  const chart = useMemo(
    () => chartLayout(constellations.map((l) => l.c), { x: 6, y: 6, w: W - 12, h: skyBottom - 10 }, { x: W - moonBox - 4, y: 0, w: moonBox + 4, h: moonBox + 10 }),
    [constellations, W, moonBox, skyBottom],
  )
  const r = Math.min(W, H) * 0.0085
  const moonR = phone ? 18 : 28
  const moonX = W - moonBox / 2
  const moonY = moonBox / 2 + 6
  // the hill: a soft rise, the fence a quarter in, the night stage on the right
  const ground = (x: number) => hillTop + 28 - 18 * Math.sin((x / W) * Math.PI)
  const fenceX = W * (phone ? 0.24 : 0.22)
  const stageX = W * (phone ? 0.8 : 0.82)
  const stageW = phone ? 112 : 210
  const flockFrom = fenceX + (phone ? 26 : 40)
  const flockTo = stageX - stageW / 2 - (phone ? 6 : 16)
  const sheepScale = phone ? 1.15 : 1.5
  // the patchwork quilt lying on the grass at the front left (Hanna, 4 December 2026): drawn flat,
  // then laid down in perspective (squashed and leaning); in January just an empty blanket edge
  const qs = phone ? 22 : 34
  const qBox = quilt ? quiltBox(quilt, qs) : { w: 0, h: 0 }
  const lean = 0.35
  const squash = 0.5
  const qx = W * (phone ? 0.05 : 0.04) + lean * qBox.h
  const qy = Math.min(H - (phone ? 52 : 14) - squash * qBox.h, ground(fenceX) + (phone ? 58 : 54))
  const quiltRight = quilt ? qx + qBox.w + (phone ? 6 : 10) : 0
  // the flock fills the hill (Hanna, 4 December 2026): loose rows from the hilltop down, the back
  // ones a little smaller; rows beside the night stage stay between the fence and the stage, rows
  // below it use the hill's whole width. A one-row flock grazes as before.
  const flockSpots = useMemo(() => {
    const n = sheep.length
    const lowest = H - (phone ? 46 : 12)
    const rowGap = phone ? 17 : 19
    const spots: Array<{ x: number; y: number; scale: number; flip: boolean }> = []
    let row = 0
    while (spots.length < n) {
      const dy = 14 + row * rowGap
      const scale = sheepScale * Math.min(1.08, 0.82 + row * 0.07)
      const probe = ground(flockFrom) + dy
      if (probe > lowest && spots.length) break
      // below the night stage's platform the rows may use the hill's whole width
      const wide = probe > ground(stageX) + (phone ? 52 : 46) + (phone ? 40 : 34)
      const from = wide ? Math.max(W * 0.07, quiltRight) + (row % 2) * 8 : flockFrom
      const to = wide ? W * 0.95 : flockTo
      const per = Math.max(1, Math.floor((to - from) / (phone ? 25 : 30) / (scale / sheepScale)))
      const take = Math.min(per, n - spots.length)
      for (let c = 0; c < take; c++) {
        const i = spots.length
        const x = from + ((c + 0.5 + (row % 2) * 0.35) / per) * (to - from)
        spots.push({ x: Math.min(to, x), y: ground(x) + dy + ((i * 7) % 4), scale, flip: i % 3 === 1 })
      }
      row++
    }
    return spots
  }, [sheep, phone, flockFrom, flockTo, sheepScale, H, W, stageX, quiltRight]) // eslint-disable-line react-hooks/exhaustive-deps
  const fenceY = ground(fenceX) + 30
  const stageY = ground(stageX) + (phone ? 52 : 46)
  const step = sheep.length ? (lullabySeconds * 0.7) / sheep.length : 0
  const lit = moonPath(moonX, moonY, moonR, moon)
  const label = empty
    ? 'A quiet night sky over a moonlit hill.'
    : `Tonight's sky with ${constellations.filter((l) => l.nights.length).length} constellations lit, the ${moon.name.toLowerCase()}, ${sheep.length + more + (jumper ? 1 : 0)} sheep on the hill and ${instruments.length} night instruments.`

  return (
    <svg
      className={`night-scene night-stage-scene late${lullaby && !reduce ? ' lullaby playing' : ''}${reduce ? ' still' : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      role={share ? undefined : 'group'}
      aria-label={share ? undefined : label}
      xmlns="http://www.w3.org/2000/svg"
      style={{ ['--night-beat' as string]: '1.86s' }}
    >
      <defs>
        <linearGradient id="night-sky-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0e1640" />
          <stop offset="70%" stopColor="#1c2a66" />
          <stop offset="100%" stopColor="#2a3a78" />
        </linearGradient>
        <radialGradient id="night-moon-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbeec1" stopOpacity={0.35} />
          <stop offset="100%" stopColor="#fbeec1" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="night-stage-light" cx="50%" cy="70%" r="60%">
          <stop offset="0%" stopColor="#f3e6b0" stopOpacity={0.32} />
          <stop offset="100%" stopColor="#f3e6b0" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#night-sky-fill)" />
      {/* tiny golden background stars */}
      <g aria-hidden="true">
        {scatter(phone ? 34 : 60, 5).map(([u, v], i) => (
          <circle key={i} cx={u * W} cy={v * skyBottom} r={0.5 + (i % 3) * 0.35} fill="#f7e3a1" opacity={0.35 + (i % 4) * 0.1} />
        ))}
      </g>
      {/* tonight's real moon */}
      <g className="night-moon" aria-hidden="true">
        <circle cx={moonX} cy={moonY} r={moonR * 2.2} fill="url(#night-moon-glow)" />
        <circle cx={moonX} cy={moonY} r={moonR} fill="#2b3772" />
        {lit && <path d={lit} fill="#fbeec1" />}
      </g>
      {/* this season's constellations */}
      {constellations.map((l, i) => {
        const at = chart[i].at
        // stars she hasn't earned yet are not drawn (Hanna, 4 December 2026), so a constellation
        // without a lit star isn't there at all
        if (!l.nights.length) return null
        const done = l.nights.length === l.c.stars.length
        return (
          <g
            key={l.c.id}
            className={done ? 'night-constellation done' : 'night-constellation'}
            {...named(`${l.c.name}: ${done ? 'finished' : `${l.nights.length} of ${l.c.stars.length}`}`)}
            {...tap(() => onPick({ kind: 'constellation', l }))}
          >
            {/* the figure drawing, once it is finished: thin cream line art, under the stars and lines */}
            {done && FIGURES[l.c.id] && (
              <path
                d={FIGURES[l.c.id]}
                transform={chart[i].transform}
                className="night-figure"
                fill="none"
                stroke="#fff8e8"
                strokeOpacity={0.72}
                strokeWidth={phone ? 1.3 : 1.5}
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {litLines(l).map(([a, b]) => (
              <line key={`${a}-${b}`} x1={at[a].x} y1={at[a].y} x2={at[b].x} y2={at[b].y} stroke="#f3d98a" strokeOpacity={done ? 0.75 : 0.7} strokeWidth={done ? r * 0.32 : r * 0.3} strokeLinecap="round" />
            ))}
            {l.c.stars.map((st, j) => {
              if (j >= l.nights.length) return null
              return (
                <circle
                  key={st.name}
                  cx={at[j].x}
                  cy={at[j].y}
                  r={r * starSize(st.mag) * (done ? 1.2 : 1)}
                  fill="#ffe7a3"
                  className="night-star-lit"
                  style={{ animationDelay: `${((i * 3 + j) % 5) * 0.37}s` }}
                />
              )
            })}
            {/* a bigger, invisible target to tap: its place in the chart */}
            <rect x={chart[i].box.x} y={chart[i].box.y} width={chart[i].box.w} height={chart[i].box.h} fill="transparent" />
          </g>
        )
      })}
      {/* soft clouds drifting slowly, low in the sky: under the constellations, never over one */}
      <g className="night-clouds" aria-hidden="true">
        {[
          [0.12, 0, 1],
          [0.5, 10, 0.8],
          [0.84, 2, 0.9],
        ].map(([u, dy, s], i) => (
          <g key={i} className="night-cloud" style={{ animationDelay: `${-i * 17}s` }} transform={`translate(${u * W} ${skyBottom + 4 + dy}) scale(${s * (phone ? 0.8 : 1.2)})`}>
            <ellipse cx={-14} cy={2} rx={18} ry={6} fill="#c9cfee" opacity={0.18} />
            <ellipse cx={4} cy={-2} rx={20} ry={8} fill="#c9cfee" opacity={0.2} />
            <ellipse cx={20} cy={3} rx={14} ry={5} fill="#c9cfee" opacity={0.16} />
          </g>
        ))}
      </g>
      {/* the moonlit soft-green hill, with a pale moonlight edge */}
      <path d={`M 0 ${ground(0)} Q ${W / 2} ${hillTop - 26} ${W} ${ground(W)} L ${W} ${H} L 0 ${H} Z`} fill="#3d5a4c" />
      <path d={`M 0 ${ground(0)} Q ${W / 2} ${hillTop - 26} ${W} ${ground(W)}`} fill="none" stroke="#dcebd8" strokeOpacity={0.45} strokeWidth={2} />
      <ellipse cx={W * 0.35} cy={H - 8} rx={W * 0.45} ry={H * 0.12} fill="#344f42" opacity={0.7} aria-hidden="true" />
      {/* the night stage on the hill, beside the flock */}
      <g className="night-stage-spot" aria-hidden={instruments.length ? undefined : true}>
        <ellipse cx={stageX} cy={stageY - 20} rx={stageW * 0.62} ry={phone ? 46 : 52} fill="url(#night-stage-light)" />
        <path
          d={`M ${stageX - stageW / 2} ${stageY} A ${stageW / 2} ${stageW / 2.2} 0 0 1 ${stageX + stageW / 2} ${stageY} L ${stageX + stageW / 2 - 6} ${stageY} A ${stageW / 2 - 12} ${stageW / 2.2 - 10} 0 0 0 ${stageX - stageW / 2 + 6} ${stageY} Z`}
          fill="#f3e6b0"
          opacity={0.5}
        />
        <ellipse cx={stageX} cy={stageY + 4} rx={stageW / 2} ry={phone ? 7 : 9} fill="#3a3568" />
        <ellipse cx={stageX} cy={stageY + 2} rx={stageW / 2 - 3} ry={phone ? 5.5 : 7} fill="#4b4585" />
        {instruments.map((inst, i) => {
          const n = instruments.length
          const front = Math.min(n, phone ? 4 : 6)
          const back = n - front
          const inBack = i < back
          const count = inBack ? back : front
          const k = inBack ? i : i - back
          const span = stageW * (inBack ? 0.55 : 0.8)
          const x = stageX + (count === 1 ? 0 : (k / (count - 1) - 0.5) * span)
          const y = stageY + (inBack ? -10 : 2)
          const s = (phone ? 0.85 : 1.25) * (inBack ? 0.8 : 1)
          return (
            <g key={`${inst.id}-${i}`} transform={`translate(${x} ${y}) scale(${s})`} data-night-instrument={inst.id} {...named(inst.name)} {...tap(() => onPick({ kind: 'instrument', index: i }))}>
              <g className="night-stage-instrument" style={{ animationDelay: `${(i % 4) * 0.6}s` }}>
                <ellipse className="night-stage-halo" cx={0} cy={-11} rx={14} ry={15} fill={inst.tint} opacity={0.25} />
                <NightInstrumentIcon id={inst.id} tint={inst.tint} />
              </g>
            </g>
          )
        })}
      </g>
      {/* the fence: tap it and the newest sheep jumps again */}
      <g className="night-fence" {...named('The fence: let the newest sheep jump again')} {...tap(onFence)} transform={`translate(${fenceX} ${fenceY})`}>
        <rect x={-22} y={-30} width={44} height={34} fill="transparent" />
        <g fill="#8a6a4a">
          <rect x={-13} y={-22} width={3} height={22} />
          <rect x={10} y={-22} width={3} height={22} />
          <rect x={-16} y={-18} width={32} height={2.4} fill="#a7835e" />
          <rect x={-16} y={-10} width={32} height={2.4} fill="#a7835e" />
        </g>
      </g>
      {/* the year's patchwork quilt on the grass, and her dog lying on it (scenery: nothing to tap) */}
      {quilt && (
        <g className="night-quilt-on-grass" aria-hidden="true" transform={`translate(${qx} ${qy}) matrix(1 0 ${-lean} ${squash} 0 0)`}>
          <rect x={-qs * 0.12} y={-qs * 0.12} width={qBox.w + qs * 0.24} height={qBox.h + qs * 0.24} rx={qs * 0.14} fill="#2f4639" opacity={0.55} />
          {quilt.squares.length === 0 && <rect width={qBox.w} height={qBox.h} rx={qs * 0.1} fill="#c8b1ee" opacity={0.35} stroke="#fffaf0" strokeOpacity={0.6} strokeDasharray="3 3" />}
          <QuiltSquares quilt={quilt} size={qs} />
        </g>
      )}
      {dog && (
        <g
          className="night-dog"
          {...(share ? {} : { role: 'img', 'aria-label': `${dog.name || 'Your dog'} lies on the quilt, watching the sheep` })}
          transform={`translate(${quilt ? qx + qBox.w * 0.5 - lean * qBox.h * 0.5 : fenceX - (phone ? 40 : 58)} ${quilt ? qy + squash * qBox.h * 0.62 : fenceY + 6}) scale(${phone ? 62 : 84})`}
        >
          <DogFlat colours={dog.colours} spot={{ x: 0, z: 0, turn: Math.PI / 2 }} sitting={!quilt} onBench={false} roll={false} butterfly={false} />
        </g>
      )}
      {/* this year's flock, softly glowing white */}
      {sheep.map((s, i) => {
        const p = flockSpots[i]
        return (
          <g key={s.day} className="night-sheep" transform={`translate(${p.x} ${p.y}) scale(${p.flip ? -p.scale : p.scale} ${p.scale})`} {...named(sheepName(s))} {...tap(() => onPick({ kind: 'sheep', sheep: s }))}>
            <rect x={-11} y={-16} width={22} height={18} fill="transparent" />
            <g className="night-sheep-body" style={{ transitionDelay: lullaby ? `${i * step}s` : '0s' }}>
              <SheepIcon kind={s.kind} grazing={i % 3 !== 2} />
            </g>
          </g>
        )
      })}
      {/* "+N" (Hanna, 4 December 2026): a tiny wooden sign hung on the fence's rails, with the
          number carved in cream */}
      {more > 0 &&
        (() => {
          const fs = phone ? 7 : 8.5
          const text = `+${more}`
          const w = fs * 0.6 * text.length + fs * 0.9
          const h = fs * 1.45
          // over the two rails (at -18 and -10 under the fence's top), a little tilted
          const x = fenceX - w / 2
          const y = fenceY - 14 - h / 2
          return (
            <g className="night-sheep-more" aria-hidden="true" transform={`rotate(-4 ${fenceX} ${fenceY - 14})`}>
              <rect x={fenceX - w * 0.3} y={y - fs * 0.5} width={fs * 0.12} height={fs * 0.55} fill="#3b2a1a" />
              <rect x={fenceX + w * 0.3 - fs * 0.12} y={y - fs * 0.5} width={fs * 0.12} height={fs * 0.55} fill="#3b2a1a" />
              <rect x={x} y={y} width={w} height={h} rx={fs * 0.18} fill="#8a6440" stroke="#5e4128" strokeWidth={fs * 0.12} />
              <text x={x + w / 2} y={y + h * 0.7} fontSize={fs} textAnchor="middle" fill="#f6ead0" fontWeight={700}>
                {text}
              </text>
            </g>
          )
        })()}
      {jumper && (
        <g key={jumpKey} transform={`translate(${fenceX} ${fenceY}) scale(${sheepScale})`} className="night-sheep" {...named(sheepName(jumper))} {...tap(() => onPick({ kind: 'sheep', sheep: jumper }))}>
          <g className={reduce ? 'night-jumper still' : 'night-jumper'}>
            <g className="night-sheep-body" style={{ transitionDelay: lullaby ? `${sheep.length * step}s` : '0s' }}>
              <SheepIcon kind={jumper.kind} />
            </g>
          </g>
        </g>
      )}
    </svg>
  )
}
