import { useMemo, useState } from 'react'
import type { ComponentType } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { SEASON_LABEL } from '#/lib/garden/seasons'
import type { Season } from '#/lib/garden/seasons'
import { layoutSky, starSize } from '#/lib/stars/projection'
import {
  BONUS_ICON,
  BONUS_LABEL,
  constellationBooks,
  fillingLine,
  finishedLastNight,
  litLines,
  litStars,
  seasonJustEnded,
  skyNow,
  starSky,
  yearSkies,
} from '#/lib/stars/starSky'
import type { Bonus, LitConstellation, SeasonSky, StarSky } from '#/lib/stars/starSky'
import { FIGURES, figureTransform } from '#/lib/stars/figures'
import { chartLayout } from '#/lib/stars/chart'
import { fullDay } from '#/lib/garden/sheep'
import { Cover } from './common'

/**
 * Her star sky (Hanna, 3 December 2026, TODO LIST parts 12–15): one star per sleep-read night,
 * lighting real constellations season by season (`starSky.ts`). Everything here is drawn from
 * her books; nothing is saved.
 *
 * - `SkyPicture`: a sky of constellations in their real places: lit stars shine, the ones still
 *   to come are faint dots, and a finished constellation glows with its lines.
 * - `NightSkyCard`: on the Garden page: tonight's season sky ('3 of 5 · Auriga'), its bonus
 *   things, and the star map of every finished constellation (tap one for its story and books).
 * - `useStarWaiting`: the morning card ('You finished Cassiopeia!') and 'Your autumn sky' on the
 *   first day of a new season, in Waiting for you.
 * - `YearSkies`: the year story's four season skies side by side.
 */

const done = (l: LitConstellation) => l.nights.length === l.c.stars.length

/** How a star she earned is drawn, instead of a dot: the Night page brings its golden one, so its picture stays out of the first load. */
type StarDrawing = ComponentType<{ x: number; y: number; size: number; a: number }>

/** The sky's points for the garden and the room window: 0–1 across and down, lit or still to come. */
export function skyDots(list: readonly LitConstellation[]): Array<{ u: number; v: number; lit: boolean; size: number }> {
  const places = layoutSky(
    list.map((l) => l.c),
    1,
    1,
    0.06,
  )
  // only the stars she has earned (Hanna, 4 December 2026): the ones still to come aren't drawn
  return list.flatMap((l, i) => l.c.stars.map((st, j) => ({ u: places[i][j].x, v: places[i][j].y, lit: j < l.nights.length, size: starSize(st.mag) }))).filter((d) => d.lit)
}

/** A few bonus things drawn in a sky, where they can't cover a constellation much. */
function BonusThings({ bonus, w, h }: { bonus: readonly Bonus[]; w: number; h: number }) {
  const kinds = new Set(bonus.map((b) => b.kind))
  const shooting = bonus.filter((b) => b.kind === 'shooting-star').length
  return (
    <g className="sky-bonus" aria-hidden="true">
      {kinds.has('milky-way') && <path d={`M ${-w * 0.05} ${h * 0.95} Q ${w * 0.45} ${h * 0.45} ${w * 1.05} ${h * 0.1}`} stroke="#c9d3ff" strokeOpacity={0.13} strokeWidth={h * 0.16} fill="none" strokeLinecap="round" />}
      {kinds.has('moon') && (
        <g>
          <circle cx={w * 0.9} cy={h * 0.16} r={h * 0.07} fill="#fbf3d5" />
          <circle cx={w * 0.915} cy={h * 0.145} r={h * 0.065} fill="#1a2340" />
        </g>
      )}
      {kinds.has('planet') && <circle cx={w * 0.1} cy={h * 0.82} r={h * 0.022} fill="#f3d9a4" />}
      {Array.from({ length: Math.min(3, shooting) }, (_, i) => (
        <line key={i} x1={w * (0.62 - i * 0.2)} y1={h * (0.08 + i * 0.05)} x2={w * (0.7 - i * 0.2)} y2={h * (0.04 + i * 0.05)} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={h * 0.006} strokeLinecap="round" />
      ))}
    </g>
  )
}

/**
 * A sky of constellations, each in its real place. `onPick` makes each constellation a button.
 * `outline` shows the stars still to come as faint dots (part 13).
 */
export function SkyPicture({
  list,
  bonus = [],
  label,
  width = 320,
  height = 200,
  onPick,
  // stars she hasn't earned yet are hidden by default (Hanna, 4 December 2026)
  outline = false,
  className = '',
  figures = false,
  Star,
}: {
  list: readonly LitConstellation[]
  bonus?: readonly Bonus[]
  label: string
  width?: number
  height?: number
  onPick?: (l: LitConstellation) => void
  outline?: boolean
  className?: string
  /** a finished constellation's figure drawing (the Night page's card only, 4 Dec 2026) */
  figures?: boolean
  Star?: StarDrawing
}) {
  // with figures (the Night card) each constellation fills its box, figure and all; otherwise each in its real place
  const chart = useMemo(() => (figures ? chartLayout(list.map((l) => l.c), { x: 6, y: 6, w: width - 12, h: height - 12 }, undefined, 0.94) : null), [figures, list, width, height])
  const places = useMemo(
    () =>
      chart?.map((p) => p.at) ??
      layoutSky(
        list.map((l) => l.c),
        width,
        height,
      ),
    [chart, list, width, height],
  )
  const r = Math.min(width, height) * (figures ? 0.022 : 0.016)
  return (
    <svg className={`sky-picture ${className}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <rect width={width} height={height} rx={Math.min(width, height) * 0.04} fill="#1a2340" />
      <BonusThings bonus={bonus} w={width} h={height} />
      {list.map((l, i) => {
        const at = places[i]
        const finished = done(l)
        const figure = figures && finished ? FIGURES[l.c.id] : undefined
        const body = (
          <>
            {figure && (
              <path
                d={figure}
                transform={chart?.[i].transform ?? figureTransform(l.c, at)}
                className="sky-figure"
                fill="none"
                stroke="#fff4dc"
                strokeOpacity={0.7}
                strokeWidth={1.4}
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {/* the lines grow star by star (Night page, 4 Dec 2026): a line once both its stars are lit; the whole figure glows when finished */}
            {litLines(l).map(([a, b]) => (
              <line
                key={`${a}-${b}`}
                x1={at[a].x}
                y1={at[a].y}
                x2={at[b].x}
                y2={at[b].y}
                className={finished ? 'sky-line' : 'sky-line growing'}
                stroke={figures ? '#f3d98a' : '#a9c2ff'}
                strokeOpacity={finished ? 0.7 : 0.45}
                strokeWidth={r * (finished ? 0.35 : 0.25)}
              />
            ))}
            {l.c.stars.map((st, j) => {
              const on = j < l.nights.length
              if (!on && !outline) return null
              if (on && Star) {
                const size = r * starSize(st.mag) * (finished ? 1.15 : 1)
                return (
                  <g key={st.name} className={finished ? 'sky-star glow' : 'sky-star'}>
                    <Star x={at[j].x} y={at[j].y} size={size} a={size * 3.4} />
                  </g>
                )
              }
              return (
                <circle
                  key={st.name}
                  cx={at[j].x}
                  cy={at[j].y}
                  r={on ? r * starSize(st.mag) * (finished ? 1.15 : 1) : r * 0.45}
                  fill={on ? '#fff6d8' : '#8d96b8'}
                  opacity={on ? 1 : 0.45}
                  className={on && finished ? 'sky-star glow' : on ? 'sky-star' : 'sky-star faint'}
                />
              )
            })}
          </>
        )
        if (!onPick) return <g key={l.c.id}>{body}</g>
        return (
          <g
            key={l.c.id}
            role="button"
            tabIndex={0}
            aria-label={`${l.c.name}: ${finished ? 'finished' : `${l.nights.length} of ${l.c.stars.length}`}`}
            className="sky-pick"
            onClick={() => onPick(l)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onPick(l)
              }
            }}
          >
            {body}
          </g>
        )
      })}
    </svg>
  )
}

/** One constellation's story and the sleep reads behind its stars. */
export function ConstellationStory({
  l,
  books,
  onShowBook,
  onClose,
  figure = false,
  Star,
}: {
  l: LitConstellation
  books: Book[]
  onShowBook?: (id: string) => void
  onClose?: () => void
  /** draw its figure once it is finished (the Night page's card) */
  figure?: boolean
  Star?: StarDrawing
}) {
  const behind = constellationBooks(books, l)
  return (
    <div className={figure ? 'sky-story big' : 'sky-story'}>
      <div className="sky-story-head">
        <SkyPicture
          list={[l]}
          label={`${l.c.name}, ${l.nights.length} of ${l.c.stars.length} stars`}
          width={figure ? 320 : 160}
          height={figure ? 230 : 110}
          figures={figure}
          Star={Star}
        />
        <div>
          {/* on the Night page the panel already has the name as its title */}
          {!figure && <h3>{l.c.name}</h3>}
          <p className="small-text">{done(l) ? `${l.c.stars.length} stars · finished ${fullDay(l.doneOn!)}` : `${l.nights.length} of ${l.c.stars.length}`}</p>
        </div>
      </div>
      <p>{l.c.myth}</p>
      {behind.length > 0 && (
        <>
          <p className="small-text muted">The sleep reads behind its stars:</p>
          <ul className="sky-books">
            {behind.map((b) => (
              <li key={b.id}>
                <button type="button" className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onShowBook?.(b.id)}>
                  <Cover book={b} small />
                </button>
                <span className="small-text">{b.title}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {onClose && (
        <button type="button" className="btn small" onClick={onClose}>
          Close
        </button>
      )}
    </div>
  )
}

const bonusLine = (bonus: readonly Bonus[]) => {
  if (!bonus.length) return ''
  const counts = new Map<string, number>()
  for (const b of bonus) counts.set(b.kind, (counts.get(b.kind) ?? 0) + 1)
  return [...counts]
    .map(([k, n]) => `${BONUS_ICON[k as Bonus['kind']]} ${BONUS_LABEL[k as Bonus['kind']]}${n > 1 ? ` ×${n}` : ''}`)
    .join(' · ')
}

/** The night sky on the Garden page: tonight's season, its bonus things and the star map. */
export function NightSkyCard({ books, onShowBook, today = localDay() }: { books: Book[]; onShowBook?: (id: string) => void; today?: string }) {
  const sky = useMemo(() => starSky(books, today), [books, today])
  const now = useMemo(() => skyNow(sky, today), [sky, today])
  const [open, setOpen] = useState<string | null>(null)
  const anyStar = sky.years.some((y) => Object.values(y.seasons).some((s) => litStars(s) > 0))
  if (!anyStar) return null
  // the star map: every finished constellation, newest first, each once (a year's sky starts fresh,
  // so the same one can be finished again in a later year: the latest one counts)
  const seen = new Set<string>()
  const map = [...sky.finished].reverse().filter((l) => !seen.has(l.c.id) && seen.add(l.c.id))
  const picked = open ? [...now.sky.constellations, ...map, ...sky.southern.constellations].find((l) => l.c.id === open) : undefined
  const southernLit = sky.southern.constellations.filter((l) => l.nights.length)
  return (
    <section className="dash-card night-sky-card" aria-labelledby="night-sky-title">
      <h2 id="night-sky-title">🌌 Your {now.season} sky</h2>
      <SkyPicture
        list={now.sky.constellations}
        bonus={now.sky.bonus}
        label={`Your ${now.season} sky: ${litStars(now.sky)} stars lit`}
        onPick={(l) => setOpen(l.c.id)}
      />
      <p className="small-text sky-filling">
        {now.filling ? fillingLine(now) : `Every ${now.season} constellation is lit! Bonus things come every few sleep-read nights.`}
      </p>
      {now.sky.bonus.length > 0 && <p className="small-text muted">{bonusLine(now.sky.bonus)}</p>}
      <p className="small-text muted">One star for every night you fall asleep to a sleep read. Tap a constellation for its story.</p>
      {map.length > 0 && (
        <>
          <h3 className="sky-map-title">Star map</h3>
          <ul className="sky-map" aria-label="Finished constellations">
            {map.map((l) => (
              <li key={l.c.id}>
                <button type="button" className="sky-map-item" aria-label={`${l.c.name}: its story`} onClick={() => setOpen(l.c.id)}>
                  <SkyPicture list={[l]} label="" width={96} height={70} outline={false} />
                  <span className="small-text">{l.c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {sky.southern.unlockedOn && (
        <>
          <h3 className="sky-map-title">🧭 The southern sky</h3>
          <p className="small-text muted">
            Every season's sky finished: now the stars you can't see from home light up too.
            {southernLit.length === 0 ? ' The first one comes with your next extra night.' : ''}
          </p>
          <SkyPicture list={sky.southern.constellations} label="The southern sky" height={150} onPick={(l) => setOpen(l.c.id)} />
        </>
      )}
      {picked && <ConstellationStory l={picked} books={books} onShowBook={onShowBook} onClose={() => setOpen(null)} />}
    </section>
  )
}

/** The current season's sky dots for the room window; empty without stars. */
export function useSkyDots(books: Book[], today = localDay()) {
  return useMemo(() => {
    const now = skyNow(starSky(books, today), today)
    return litStars(now.sky) ? skyDots(now.sky.constellations) : []
  }, [books, today])
}

/** 'Your autumn sky' on the first day of a new season, and the morning card after a finished one. */
export function useStarWaiting(books: Book[], onShowBook: (id: string) => void, today = localDay(), opts: { seasonSky?: boolean } = {}) {
  const sky = useMemo(() => starSky(books, today), [books, today])
  const finished = finishedLastNight(sky, today)
  // the season story's day shows only the story (Hanna, 5 December 2026)
  const ended = opts.seasonSky === false ? null : seasonJustEnded(sky, today)
  if (!finished.length && !ended) return { node: null }
  const node = (
    <ul className="waiting-list star-waiting">
      {finished.map((l) => (
        <li key={l.c.id} className="star-finished">
          <div className="waiting-info">
            <p className="waiting-title">
              <strong>✨ You finished {l.c.name}!</strong>
            </p>
            <ConstellationStory l={l} books={books} onShowBook={onShowBook} />
          </div>
        </li>
      ))}
      {ended && <SeasonSkyItem s={ended} />}
    </ul>
  )
  return { node }
}

function SeasonSkyItem({ s }: { s: SeasonSky }) {
  const finished = s.constellations.filter(done).length
  return (
    <li className="star-season">
      <div className="waiting-info">
        <p className="waiting-title">
          <strong>Your {s.season} sky</strong>
        </p>
        <SkyPicture list={s.constellations} bonus={s.bonus} label={`Your ${s.season} sky`} height={160} />
        <p className="small-text muted">
          {litStars(s)} {litStars(s) === 1 ? 'star' : 'stars'} · {finished} of {s.constellations.length} constellations
          {s.completedOn ? ' · the whole sky!' : ''}
        </p>
      </div>
    </li>
  )
}

/** The year story's sleep slide: the year's four season skies side by side (part 14). */
export function YearSkies({ books, year, today = localDay() }: { books: Book[]; year: number; today?: string }) {
  const skies = useMemo(() => yearSkies(starSky(books, today), year), [books, year, today])
  if (!skies.some((s) => litStars(s) > 0)) return null
  return (
    <div className="story-skies" role="group" aria-label={`Your ${year} star skies`}>
      {skies.map((s) => (
        <figure key={s.season}>
          <SkyPicture list={s.constellations} bonus={s.bonus} label={`${SEASON_LABEL[s.season as Season]} sky`} width={160} height={120} />
          <figcaption className="small-text">
            {SEASON_LABEL[s.season]} · {litStars(s)} ★
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

export type { StarSky }
