import { useId, useMemo } from 'react'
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
import { DogFlat } from '../garden/LifeFlat'
import { NightInstrumentIcon } from '../music/NightStage'
import { PlushFelt, THREAD } from '../PlushFelt'
import type { Quilt } from '#/lib/night/quilt'
import type { NightHill, PlacedSheep } from '#/lib/night/flockSpots'
import { lieAfter } from '#/lib/night/flockMoves'
import { LiveQuilt, QuiltOnGrass, QuiltTufts } from './QuiltOnGrass'
import { SheepPicture, SheepShadow, SheepShadowFill, SheepTap } from './HillSheep'

/**
 * The night scene on the 🌙 Night page (Hanna, 4 December 2026): one flat storybook drawing.
 *
 * - the SKY: rich midnight blue with golden stars; this season's constellations, their lines
 *   growing star by star, a finished one glowing whole; tonight's real moon phase; a few soft
 *   clouds drifting slowly low in the sky, under the constellations, never over one;
 * - the HILL: moonlit soft green, this month's flock ('+N' when there are too many), the fence the newest sheep jumps, her dog sitting by it watching, and the night
 *   stage with its instruments, always glowing and swaying.
 *
 * With reduce motion nothing moves. Every constellation, sheep and instrument is a button.
 *
 * Felt (T-0229): a woven fabric sky with a pink haze over the hill, cross-stitched background
 * stars, a sewn felt moon, a layered felt hill with stitched grass, a felt fence and stage, felt-cord
 * instruments. One felt filter per scene, in the scene's own defs (the hidden share copy carries its
 * own), on the moon disc, the fence and the stage's platform and arch. Her quilt is crocheted (T-0302).
 * Nothing else is filtered: not the sky, the hill, the clouds, the stars, the constellations, the
 * instruments, the sheep or her dog. The constellations are drawn exactly as before, above the fabric.
 *
 * The sheep are the toys (T-0276, D-0153): pictures here, of which the front five also move in
 * `SheepStage`, over the drawing. The share copy holds only their shadows: a drawing inside a
 * picture can't load other pictures, so `nightShare.ts` paints the sheep itself.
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
  /** where everything stands (`flockSpots.ts`) */
  hill: NightHill
  constellations: readonly LitConstellation[]
  moon: MoonPhase
  /** the sheep on the hill with their places, oldest first */
  sheep: readonly PlacedSheep[]
  /** sheep not drawn: the '+N' badge */
  more: number
  /** the newest sheep, while it jumps the fence */
  jumper: PlacedSheep | null
  /** changes to replay the jump */
  jumpKey: number
  /** the nights of the sheep that move by themselves now: their pictures make way */
  live?: ReadonlySet<string>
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
  /** this year's patchwork quilt (a square per earlier month), lying on the grass with her dog on it */
  quilt?: Quilt
  /** for the share picture: the plain quilt is drawn, since its yarn didn't come */
  plain?: boolean
}

export function NightScene({ hill, constellations, moon, sheep, more, jumper, jumpKey, live, instruments, dog, lullaby, lullabySeconds, reduce, empty, onPick, onFence, share = false, quilt, plain = false }: Props) {
  // in the share picture nothing is a button and nothing is named
  const tap = share ? () => ({}) : press
  const named = (text: string) => (share ? {} : { 'aria-label': text })
  // the scene's own ids: the page holds the visible scene and the hidden share copy
  const uid = `night-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const ids = { sky: `${uid}-sky`, haze: `${uid}-haze`, glow: `${uid}-glow`, light: `${uid}-light`, weave: `${uid}-weave`, fibre: `${uid}-fibre`, lit: `${uid}-lit`, shadow: `${uid}-shadow`, big: `${uid}-felt`, blur: `${uid}-blur` }
  const big = `url(#${ids.big})`
  const { W, H, phone, skyPart, top: hillTop, ground, stage } = hill
  const { x: fenceX, y: fenceY, scale: fenceScale } = hill.fence
  const { x: stageX, y: stageY, w: stageW } = stage
  const { box: qBox, lean, squash, x: qx, y: qy } = hill.quilt
  const moonBox = phone ? 72 : 120
  const skyBottom = H * skyPart
  // a storybook chart: spread over the whole sky, clear of the moon, each as big as fits (no overlaps)
  const chart = useMemo(
    () => chartLayout(constellations.map((l) => l.c), { x: 6, y: 6, w: W - 12, h: skyBottom - 10 }, { x: W - moonBox - 4, y: 0, w: moonBox + 4, h: moonBox + 10 }),
    [constellations, W, moonBox, skyBottom],
  )
  const r = Math.min(W, H) * 0.0085
  const moonR = phone ? 18 : 28
  const moonX = W - moonBox / 2
  const moonY = moonBox / 2 + 6
  const lit = moonPath(moonX, moonY, moonR, moon)
  // the hill's edge (placement depends on `ground()` and this curve: both as before)
  const hillEdge = (dy = 0) => `M 0 ${ground(0) + dy} Q ${W / 2} ${hillTop - 26 + dy} ${W} ${ground(W) + dy}`
  const hillShape = (dy = 0) => `${hillEdge(dy)} L ${W} ${H} L 0 ${H} Z`
  // little "V" grass stitches at fixed spots below the hill's edge
  const grass = useMemo(
    () =>
      scatter(phone ? 22 : 40, 11).map(([u, v]) => {
        const x = 6 + u * (W - 12)
        const top = ground(x) + 8
        return { x, y: top + v * Math.max(0, H - top - 8) }
      }),
    [phone, W, H, hillTop], // eslint-disable-line react-hooks/exhaustive-deps
  )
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
        <linearGradient id={ids.sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10163f" />
          <stop offset="60%" stopColor="#1f2862" />
          <stop offset="100%" stopColor="#3b3a7a" />
        </linearGradient>
        <linearGradient id={ids.haze} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8b4c4" stopOpacity={0} />
          <stop offset="100%" stopColor="#e8b4c4" stopOpacity={0.1} />
        </linearGradient>
        <radialGradient id={ids.glow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbeec1" stopOpacity={0.32} />
          <stop offset="45%" stopColor="#fbeec1" stopOpacity={0.12} />
          <stop offset="100%" stopColor="#fbeec1" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={ids.light} cx="50%" cy="70%" r="60%">
          <stop offset="0%" stopColor="#f3e6b0" stopOpacity={0.32} />
          <stop offset="100%" stopColor="#f3e6b0" stopOpacity={0} />
        </radialGradient>
        {/* the fabric: a faint weave in the sky, fibres in the hill (patterns, no filter) */}
        <pattern id={ids.weave} width={6} height={6} patternUnits="userSpaceOnUse">
          <path d="M0 3 H6 M3 0 V6" stroke="#c9c6ee" strokeWidth={0.6} opacity={0.045} />
        </pattern>
        <pattern id={ids.fibre} width={7} height={7} patternUnits="userSpaceOnUse">
          <path d="M1 2 l1.2 -0.7" stroke="#fbf5ea" strokeOpacity={0.07} strokeWidth={0.5} strokeLinecap="round" />
          <path d="M4 5.6 l1.3 0.5" stroke="#1d2a22" strokeOpacity={0.08} strokeWidth={0.5} strokeLinecap="round" />
        </pattern>
        {lit && (
          <clipPath id={ids.lit}>
            <path d={lit} />
          </clipPath>
        )}
        <PlushFelt id={ids.big} shadow={0.3} />
        <SheepShadowFill id={ids.shadow} />
        <filter id={ids.blur} x="-10%" y="-10%" width="120%" height="125%">
          <feGaussianBlur stdDeviation={0.07} />
        </filter>
      </defs>
      <rect width={W} height={H} fill={`url(#${ids.sky})`} />
      <rect y={hillTop - 0.12 * skyBottom} width={W} height={0.12 * skyBottom + 28} fill={`url(#${ids.haze})`} aria-hidden="true" />
      <rect width={W} height={hillTop + 28} fill={`url(#${ids.weave})`} aria-hidden="true" />
      {/* tiny golden background stars, as cross-stitches */}
      <g aria-hidden="true" stroke="#f7e3a1" strokeWidth={0.5} strokeLinecap="round">
        {scatter(phone ? 34 : 60, 5).map(([u, v], i) => {
          const a = (2 * (0.5 + (i % 3) * 0.35) + 0.8) / 2 / Math.SQRT2
          const x = u * W
          const y = v * skyBottom
          return <path key={i} d={`M${x - a} ${y - a} L${x + a} ${y + a} M${x + a} ${y - a} L${x - a} ${y + a}`} opacity={0.35 + (i % 4) * 0.1} />
        })}
      </g>
      {/* tonight's real moon: a sewn felt disc in its glow */}
      <g className="night-moon" aria-hidden="true">
        <circle cx={moonX} cy={moonY} r={moonR * 2.8} fill={`url(#${ids.glow})`} />
        <g filter={big}>
          <circle cx={moonX} cy={moonY} r={moonR} fill="#2e3470" />
          <circle cx={moonX} cy={moonY} r={moonR * 0.86} fill="none" stroke={THREAD} strokeWidth={0.6} strokeDasharray="1.6 1.3" strokeLinecap="round" opacity={0.3} />
          {lit && (
            <>
              <path d={lit} fill="#fbeec1" />
              <circle cx={moonX} cy={moonY} r={moonR * 0.82} clipPath={`url(#${ids.lit})`} fill="none" stroke="#c9b27a" strokeWidth={0.7} strokeDasharray="1.6 1.3" strokeLinecap="round" opacity={0.7} />
            </>
          )}
        </g>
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
            <ellipse cx={-14} cy={2} rx={18} ry={6} fill="#8f8fc4" opacity={0.32} />
            <ellipse cx={4} cy={-2} rx={20} ry={8} fill="#8f8fc4" opacity={0.32} />
            <ellipse cx={20} cy={3} rx={14} ry={5} fill="#8f8fc4" opacity={0.32} />
            <path d="M -12 -3 A 16.5 5.5 0 0 1 20 -3" fill="none" stroke={THREAD} strokeWidth={0.6} strokeDasharray="1.6 1.3" strokeLinecap="round" opacity={0.35} />
          </g>
        ))}
      </g>
      {/* the moonlit soft-green hill: layered felt with fibres, a running stitch under its moonlit
          edge and little stitched grass */}
      <path d={hillShape(-3)} fill="#4a6b5a" aria-hidden="true" />
      <path d={hillShape()} fill="#3d5a4c" />
      <path d={hillShape()} fill={`url(#${ids.fibre})`} aria-hidden="true" />
      <path d={hillEdge(4)} fill="none" stroke="#dcebd8" strokeOpacity={0.5} strokeWidth={1.1} strokeDasharray="3 2.4" strokeLinecap="round" aria-hidden="true" />
      <ellipse cx={W * 0.35} cy={H - 8} rx={W * 0.45} ry={H * 0.12} fill="#33503f" opacity={0.7} aria-hidden="true" />
      <g className="night-grass" aria-hidden="true" stroke="#8fb59a" strokeWidth={0.9} strokeLinecap="round" opacity={0.55} fill="none">
        {grass.map(({ x, y }, i) => (
          <path key={i} d={`M${x} ${y} l${(-3.5 * Math.sin(0.436)).toFixed(2)} ${(-3.5 * Math.cos(0.436)).toFixed(2)} M${x} ${y} l${(3.5 * Math.sin(0.436)).toFixed(2)} ${(-3.5 * Math.cos(0.436)).toFixed(2)}`} />
        ))}
      </g>
      {/* the night stage on the hill, beside the flock */}
      <g className="night-stage-spot" aria-hidden={instruments.length ? undefined : true}>
        <ellipse cx={stageX} cy={stageY - 20} rx={stageW * 0.62} ry={phone ? 46 : 52} fill={`url(#${ids.light})`} />
        {/* the felt arch and platform, with running stitches */}
        <g filter={big}>
          <path
            d={`M ${stageX - stageW / 2} ${stageY} A ${stageW / 2} ${stageW / 2.2} 0 0 1 ${stageX + stageW / 2} ${stageY} L ${stageX + stageW / 2 - 6} ${stageY} A ${stageW / 2 - 12} ${stageW / 2.2 - 10} 0 0 0 ${stageX - stageW / 2 + 6} ${stageY} Z`}
            fill="#efe3c0"
            opacity={0.75}
          />
          <path
            d={`M ${stageX - stageW / 2 + 3} ${stageY - 1} A ${stageW / 2 - 6} ${stageW / 2.2 - 5} 0 0 1 ${stageX + stageW / 2 - 3} ${stageY - 1}`}
            fill="none"
            stroke="#c9b27a"
            strokeWidth={0.8}
            strokeDasharray="1.6 1.3"
            strokeLinecap="round"
          />
          <ellipse cx={stageX} cy={stageY + 4} rx={stageW / 2} ry={phone ? 7 : 9} fill="#3a3568" />
          <ellipse cx={stageX} cy={stageY + 2} rx={stageW / 2 - 3} ry={phone ? 5.5 : 7} fill="#5a5296" />
          <ellipse cx={stageX} cy={stageY + 2} rx={stageW / 2 - 7} ry={phone ? 3.6 : 5} fill="none" stroke={THREAD} strokeWidth={0.6} strokeDasharray="1.6 1.3" strokeLinecap="round" opacity={0.7} />
        </g>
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
                <NightInstrumentIcon id={inst.id} tint={inst.tint} felt />
              </g>
            </g>
          )
        })}
      </g>
      {/* the fence: tap it and the newest sheep jumps again */}
      <g className="night-fence" {...named('The fence: let the newest sheep jump again')} {...tap(onFence)} transform={`translate(${fenceX} ${fenceY}) scale(${fenceScale})`}>
        <rect x={-22} y={-30} width={44} height={34} fill="transparent" />
        <g filter={big}>
          <rect x={-13} y={-22} width={3} height={22} rx={1.2} fill="#9a7652" />
          <rect x={10} y={-22} width={3} height={22} rx={1.2} fill="#9a7652" />
          <rect x={-16} y={-18} width={32} height={2.4} rx={1.1} fill="#b48c64" />
          <rect x={-16} y={-10} width={32} height={2.4} rx={1.1} fill="#b48c64" />
          <path d="M-11.5 -21 V-1 M11.5 -21 V-1 M-15 -16.8 H15 M-15 -8.8 H15" fill="none" stroke={THREAD} strokeWidth={0.45} strokeDasharray="1.4 1.2" strokeLinecap="round" opacity={0.8} />
        </g>
      </g>
      {/* the year's patchwork quilt on the grass, and her dog lying on it (scenery: nothing to tap) */}
      {quilt && (
        <>
          {share ? <QuiltOnGrass quilt={quilt} hill={hill} blur={ids.blur} plain={plain} /> : <LiveQuilt quilt={quilt} hill={hill} blur={ids.blur} />}
          <QuiltTufts quilt={quilt} hill={hill} />
        </>
      )}
      {dog && (
        <g
          className="night-dog"
          {...(share ? {} : { role: 'img', 'aria-label': `${dog.name || 'Your dog'} lies on the quilt, watching the sheep` })}
          transform={`translate(${quilt ? qx + qBox.w * 0.5 - lean * qBox.h * 0.5 : fenceX - (phone ? 40 : 58)} ${quilt ? qy + squash * qBox.h * 0.62 : fenceY + 6}) scale(${phone ? 62 : 84})`}
        >
          {quilt && <ellipse className="night-dog-shadow" cx={-0.02} cy={quilt.squares.length ? 0.03 : 0.01} rx={0.4} ry={quilt.squares.length ? 0.1 : 0.07} fill={`url(#${ids.shadow})`} opacity={0.47} />}
          <DogFlat colours={dog.colours} spot={{ x: 0, z: 0, turn: Math.PI / 2 }} sitting={!quilt} onBench={false} roll={false} butterfly={false} />
        </g>
      )}
      {/* this month's flock, the back ones first */}
      {sheep.map(({ sheep: s, x, y, w, flip, pose }, i) => (
        <g key={s.day} className="night-sheep" data-sheep={s.kind} transform={`translate(${x} ${y})`} {...named(sheepName(s))} {...tap(() => onPick({ kind: 'sheep', sheep: s }))}>
          <SheepShadow w={w} fill={ids.shadow} />
          {!share && (
            <>
              <SheepPicture kind={s.kind} w={w} pose={pose} flip={flip} live={!!live?.has(s.day)} sleeps={!reduce} lie={lullaby ? lieAfter(i, sheep.length, lullabySeconds) : 0} />
              <SheepTap w={w} />
            </>
          )}
        </g>
      ))}
      {/* "+N" (Hanna, 4 December 2026): a tiny wooden sign hung on the fence's rails, with the
          number carved in cream */}
      {more > 0 &&
        (() => {
          const fs = phone ? 7 : 8.5
          const text = `+${more}`
          const w = fs * 0.6 * text.length + fs * 0.9
          const h = fs * 1.45
          // over the fence's two rails, a little tilted
          const x = fenceX - w / 2
          const hung = fenceY - 14 * fenceScale
          const y = hung - h / 2
          return (
            <g className="night-sheep-more" aria-hidden="true" transform={`rotate(-4 ${fenceX} ${hung})`}>
              <rect x={fenceX - w * 0.3} y={y - fs * 0.5} width={fs * 0.12} height={fs * 0.55} fill="#3b2a1a" />
              <rect x={fenceX + w * 0.3 - fs * 0.12} y={y - fs * 0.5} width={fs * 0.12} height={fs * 0.55} fill="#3b2a1a" />
              <rect x={x} y={y} width={w} height={h} rx={fs * 0.18} fill="#82603d" stroke="#5e4128" strokeWidth={fs * 0.12} />
              <text x={x + w / 2} y={y + h * 0.7} fontSize={fs} textAnchor="middle" fill="#f6ead0" fontWeight={700}>
                {text}
              </text>
            </g>
          )
        })()}
      {/* the newest sheep jumping the fence: along the ground, and up and over in the group inside; its
          shadow stays on the grass */}
      {jumper && (
        <g key={jumpKey} className="night-sheep" data-sheep={jumper.sheep.kind} transform={`translate(${jumper.x} ${jumper.y})`} {...named(sheepName(jumper.sheep))} {...tap(() => onPick({ kind: 'sheep', sheep: jumper.sheep }))}>
          <g className={reduce ? 'night-jumper still' : 'night-jumper'}>
            <g className="night-jumper-shadow">
              <SheepShadow w={jumper.w} fill={ids.shadow} />
            </g>
            <g className="night-jumper-leap">
              <SheepPicture kind={jumper.sheep.kind} w={jumper.w} pose={jumper.pose} flip={jumper.flip} live={!!live?.has(jumper.sheep.day)} sleeps={!reduce} lie={lullaby ? lieAfter(sheep.length, sheep.length, lullabySeconds) : 0} />
            </g>
            <SheepTap w={jumper.w} />
          </g>
        </g>
      )}
    </svg>
  )
}
