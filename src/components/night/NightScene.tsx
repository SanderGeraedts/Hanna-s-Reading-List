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
import { NightHalo, NightInstrumentIcon } from '../music/NightStage'
import type { Season } from '#/lib/garden/seasons'
import type { Quilt } from '#/lib/night/quilt'
import type { NightHill, PlacedSheep } from '#/lib/night/flockSpots'
import { lieAfter } from '#/lib/night/flockMoves'
import { MOON_FILL, cloudSrc, moonSrc } from '#/lib/night/scenePictures'
import { Piece } from '../Piece'
import { GoldenStar, HillPicture, MoreSign, ToyDog } from './HillPicture'
import { LiveQuilt, QuiltOnGrass, QuiltTufts } from './QuiltOnGrass'
import { SheepPicture, SheepShadow, SheepShadowFill, SheepTap } from './HillSheep'

/**
 * The night scene on the 🌙 Night page (Hanna, 4 December 2026), as pictures of 3D toys since T-0304 (D-0167).
 *
 * - the SKY: rich midnight blue with small soft stars; this season's constellations as little golden
 *   stars on a golden cord, growing star by star, a finished one glowing whole; tonight's real moon
 *   phase; a few puffy clouds drifting slowly low in the sky, under the constellations, never over one;
 * - the HILL: in the season she looks at, one picture with its trees, the fence the newest sheep jumps and the
 *   orchestra shell; on it this month's flock ('+N' when there are too many), her dog on the quilt watching,
 *   and the night instruments (pictures of 3D models since T-0282, D-0171), always glowing and swaying.
 *
 * With reduce motion nothing moves. Every constellation, sheep and instrument is a button.
 *
 * The pictures are rendered beforehand for the places of `flockSpots.ts` (`scripts/render-night.mjs`). Under
 * each of them lies something plain in its colour (hill, moon, stars, sign), so the night is whole before they
 * come and when they don't. The one filter in the drawing is the soft shadow of the crocheted quilt (T-0302).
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
  /** the season she is looking at: the hill follows it */
  season: Season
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

export function NightScene({ hill, season, constellations, moon, sheep, more, jumper, jumpKey, live, instruments, dog, lullaby, lullabySeconds, reduce, empty, onPick, onFence, share = false, quilt, plain = false }: Props) {
  // in the share picture nothing is a button and nothing is named
  const tap = share ? () => ({}) : press
  const named = (text: string) => (share ? {} : { 'aria-label': text })
  // the scene's own ids: the page holds the visible scene and the hidden share copy
  const uid = `night-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const ids = { sky: `${uid}-sky`, haze: `${uid}-haze`, glow: `${uid}-glow`, shadow: `${uid}-shadow`, blur: `${uid}-blur` }
  const { W, H, phone, skyPart, top: hillTop, stage } = hill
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
  const lit = moonPath(moonX, moonY, moonR * 0.97, moon)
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
        <SheepShadowFill id={ids.shadow} />
        <filter id={ids.blur} x="-10%" y="-10%" width="120%" height="125%">
          <feGaussianBlur stdDeviation={0.07} />
        </filter>
      </defs>
      <rect width={W} height={H} fill={`url(#${ids.sky})`} />
      <rect y={hillTop - 0.12 * skyBottom} width={W} height={0.12 * skyBottom + 28} fill={`url(#${ids.haze})`} aria-hidden="true" />
      {/* small background stars: soft points of light */}
      <g aria-hidden="true">
        {scatter(phone ? 34 : 60, 5).map(([u, v], i) => (
          <circle key={i} cx={u * W} cy={v * skyBottom} r={[0.5, 0.75, 0.6, 1][i % 4] * (phone ? 0.75 : 0.9)} fill={i % 3 ? '#cfd6ff' : '#fff1cf'} opacity={0.4 + (i % 4) * 0.12} />
        ))}
      </g>
      {/* tonight's real moon in its glow: a plain one, and its picture over it */}
      <g className="night-moon" aria-hidden="true">
        <circle cx={moonX} cy={moonY} r={moonR * 2.8} fill={`url(#${ids.glow})`} />
        <circle cx={moonX} cy={moonY} r={moonR * 0.97} fill="#1b1f45" />
        {lit && <path d={lit} fill="#e6dcb8" />}
        <Piece src={moonSrc(moon)} share={share} x={moonX - moonR / MOON_FILL} y={moonY - moonR / MOON_FILL} width={(2 * moonR) / MOON_FILL} height={(2 * moonR) / MOON_FILL} />
      </g>
      {/* this season's constellations */}
      {constellations.map((l, i) => {
        const at = chart[i].at
        // stars she hasn't earned yet are not drawn (Hanna, 4 December 2026), so a constellation
        // without a lit star isn't there at all
        if (!l.nights.length) return null
        const done = l.nights.length === l.c.stars.length
        const cord = r * (done ? 0.32 : 0.3)
        const threads = litLines(l)
          .map(([a, b]) => `M${at[a].x} ${at[a].y}L${at[b].x} ${at[b].y}`)
          .join('')
        return (
          <g
            key={l.c.id}
            className={done ? 'night-constellation done' : 'night-constellation'}
            {...named(`${l.c.name}: ${done ? 'finished' : `${l.nights.length} of ${l.c.stars.length}`}`)}
            {...tap(() => onPick({ kind: 'constellation', l }))}
          >
            {/* the figure drawing, once it is finished: cream line art with a soft lilac edge, under the stars and lines */}
            {done &&
              FIGURES[l.c.id] &&
              [
                { stroke: '#8c93d8', strokeOpacity: 0.5, strokeWidth: phone ? 3.4 : 4.2 },
                { stroke: '#fff8e8', strokeOpacity: 0.85, strokeWidth: phone ? 1.5 : 1.8 },
              ].map((line) => (
                <path key={line.stroke} d={FIGURES[l.c.id]} transform={chart[i].transform} className="night-figure" fill="none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" {...line} />
              ))}
            {/* the golden cord: a dark line with a light one on it */}
            <g className="night-cord" fill="none" strokeLinecap="round">
              {[
                { stroke: '#b98435', strokeOpacity: 0.9, strokeWidth: cord * 1.75 },
                { stroke: '#ffe3a0', strokeOpacity: 0.95, strokeWidth: cord * 0.8 },
              ].map((line) => (
                <path key={line.stroke} d={threads} {...line} />
              ))}
            </g>
            <g className="night-stars">
              {l.c.stars.slice(0, l.nights.length).map((st, j) => {
                const size = r * starSize(st.mag) * (done ? 1.2 : 1)
                const a = Math.max(size * 3.8, phone ? 9 : 10)
                return (
                  <g key={st.name} className="night-star-lit" style={{ animationDelay: `${((i * 3 + j) % 5) * 0.37}s` }}>
                    <GoldenStar share={share} x={at[j].x} y={at[j].y} size={size} a={a} />
                  </g>
                )
              })}
            </g>
            {/* a bigger, invisible target to tap: its place in the chart */}
            <rect x={chart[i].box.x} y={chart[i].box.y} width={chart[i].box.w} height={chart[i].box.h} fill="transparent" />
          </g>
        )
      })}
      {/* puffy clouds drifting slowly, low in the sky: under the constellations, never over one */}
      <g className="night-clouds" aria-hidden="true">
        {(phone
          ? [
              [0.12, 16, 0.8],
              [0.5, 26, 0.64],
              [0.84, 18, 0.72],
            ]
          : [
              [0.19, 16, 0.96],
              [0.5, 31, 0.96],
              [0.84, 23, 1.08],
            ]
        ).map(([u, dy, s], i) => (
          <g key={i} className="night-cloud" style={{ animationDelay: `${-i * 17}s` }} transform={`translate(${u * W} ${skyBottom + dy}) scale(${s})`}>
            <Piece src={cloudSrc(i)} share={share} x={-31} y={-21} width={66} height={36} opacity={0.92} />
          </g>
        ))}
      </g>
      <HillPicture hill={hill} season={season} share={share} />
      {/* the night stage on the hill, beside the flock */}
      <g className="night-stage-spot" aria-hidden={instruments.length ? undefined : true}>
        {instruments.map((inst, i) => {
          const n = instruments.length
          const front = Math.min(n, phone ? 4 : 6)
          const back = n - front
          const inBack = i < back
          const count = inBack ? back : front
          const k = inBack ? i : i - back
          const span = stageW * (inBack ? 0.55 : 0.8)
          const s = (phone ? 0.85 : 1.25) * (inBack ? 0.8 : 1)
          // a narrow scene cuts the shell off: the last instrument still stands in it whole
          const x = Math.min(stageX + (count === 1 ? 0 : (k / (count - 1) - 0.5) * span), W - 15 * s)
          const y = stageY + (inBack ? -10 : 2)
          return (
            <g key={`${inst.id}-${i}`} transform={`translate(${x} ${y}) scale(${s})`} data-night-instrument={inst.id} {...named(inst.name)} {...tap(() => onPick({ kind: 'instrument', index: i }))}>
              <g className="night-stage-instrument" style={{ animationDelay: `${(i % 4) * 0.6}s` }}>
                <NightHalo tint={inst.tint} />
                <NightInstrumentIcon id={inst.id} share={share} />
              </g>
            </g>
          )
        })}
      </g>
      {/* the fence: tap it and the newest sheep jumps again */}
      <g className="night-fence" {...named('The fence: let the newest sheep jump again')} {...tap(onFence)} transform={`translate(${fenceX} ${fenceY}) scale(${fenceScale})`}>
        <rect x={-22} y={-30} width={44} height={34} fill="transparent" />
      </g>
      {/* the year's patchwork quilt on the grass, and her dog lying on it (scenery: nothing to tap) */}
      {quilt && (
        <>
          {share ? <QuiltOnGrass quilt={quilt} hill={hill} blur={ids.blur} plain={plain} /> : <LiveQuilt quilt={quilt} hill={hill} blur={ids.blur} />}
          <QuiltTufts quilt={quilt} hill={hill} season={season} share={share} />
        </>
      )}
      {dog && (
        <g
          className="night-dog"
          {...(share ? {} : { role: 'img', 'aria-label': `${dog.name || 'Your dog'} lies on the quilt, watching the sheep` })}
          transform={`translate(${quilt ? qx + qBox.w * 0.5 - lean * qBox.h * 0.5 : fenceX - (phone ? 40 : 58)} ${quilt ? qy + squash * qBox.h * 0.62 : fenceY + 6}) scale(${phone ? 62 : 84})`}
        >
          {quilt && <ellipse className="night-dog-shadow" cx={-0.02} cy={quilt.squares.length ? 0.03 : 0.01} rx={0.4} ry={quilt.squares.length ? 0.1 : 0.07} fill={`url(#${ids.shadow})`} opacity={0.47} />}
          <ToyDog colours={dog.colours} />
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
      {more > 0 && <MoreSign more={more} x={fenceX} y={fenceY - 14 * fenceScale} phone={phone} share={share} />}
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
