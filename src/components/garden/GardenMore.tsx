import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import type { Garden, YearGarden } from '#/lib/garden/garden'
import type { GardenLayout } from '#/lib/garden/view'
import { seasonOf, SEASON_LABEL } from '#/lib/garden/seasons'
import type { Season } from '#/lib/garden/seasons'
import { cornerPlaces } from '#/lib/garden/cornerView'
import { TASKS, doTask, fullness, taskLine, taskState, wildFlowers } from '#/lib/garden/dailyTask'
import { DECORATIONS, findTreasure, hidingPlace, seasonSet, treasureState } from '#/lib/garden/treasures'
import { borderFlowers, borderSpots, decorationSpots, plantSeed, seedState } from '#/lib/garden/seeds'
import type { BorderFlower, BorderSpot } from '#/lib/garden/seeds'
import { NEW_GAME, dealDeck, hideOpen, isWon, memoryCookieEvent, memoryCookies, turnCard } from '#/lib/garden/memoryGame'
import type { MemoryState } from '#/lib/garden/memoryGame'
import { useCreaturesApi } from '../creatures/CreaturesContext'

/**
 * More to do in the garden (handover TODO LIST part 2, item 10): the job of the day, the hidden
 * find, flower seeds from finished books and memory cards with her own covers.
 *
 * Everything she does is saved as a `place` event in the creatures choice log (see
 * `logEvents.ts`), so it follows her to every device with no change on the server.
 *
 * In the garden itself nothing here adds 3D geometry: the 3D garden is at the edge of its
 * triangle budget (D-0051 §6), so the flower border, its decorations and the hidden find are drawn
 * as a light layer over the stage, placed through the same ground points as the path's buttons —
 * in the 3D garden as on the phone. The job's growth makes the existing plants a little fuller.
 */

type RecordFn = (e: { kind: 'place' } & { [k: string]: string | number | undefined }) => void

export interface GardenMore {
  today: string
  season: Season
  task: ReturnType<typeof taskState>
  treasures: ReturnType<typeof treasureState>
  seeds: ReturnType<typeof seedState>
  cookies: ReturnType<typeof memoryCookies>
  /** how much fuller the plants of this year's garden are */
  grow: number
  /** wild flowers from the jobs */
  wild: number
  doTask: () => string
  find: () => string
  plant: () => string
  giveCookie: () => boolean
}

export function useGardenMore(books: Book[], garden: Garden): GardenMore {
  const api = useCreaturesApi()
  const log = api.choices.log
  const record = api.choices.record as unknown as RecordFn
  const today = garden.today
  const season = seasonOf(today) ?? garden.season
  const thisYear = garden.years.find((y) => y.year === Number(today.slice(0, 4)))
  const pond = !!thisYear?.corner?.pond
  const task = useMemo(() => taskState(log, today, season, pond), [log, today, season, pond])
  const treasures = useMemo(() => treasureState(log, today, season), [log, today, season])
  const seeds = useMemo(() => seedState(books, log, today), [books, log, today])
  const cookies = useMemo(() => memoryCookies(log, today), [log, today])

  const doIt = useCallback(() => {
    const e = doTask(log, today, task.task)
    if (!e) return ''
    record(e)
    return TASKS[task.task].say(season)
  }, [log, today, task.task, season, record])

  const find = useCallback(() => {
    const e = findTreasure(log, today, season)
    if (!e) return ''
    record(e)
    const t = treasures.today
    const set = seasonSet(season)
    const had = set.filter((x) => treasures.found.has(x.id) && x.id !== t.id).length
    if (had + 1 === set.length && !treasures.complete.includes(season))
      return `You found the ${t.name.toLowerCase()}! That is the whole ${SEASON_LABEL[season].toLowerCase()} set: a ${DECORATIONS[season].name.toLowerCase()} now stands in the garden.`
    return `You found ${t.icon} the ${t.name.toLowerCase()}! It is in your collection box.`
  }, [log, today, season, treasures, record])

  const plant = useCallback(() => {
    const p = plantSeed(books, log, today)
    if (!p) return ''
    record(p.event)
    return `The seed from ${p.seed.title} is planted. A bud tomorrow, a flower the day after.`
  }, [books, log, today, record])

  const giveCookie = useCallback(() => {
    const e = memoryCookieEvent(log, today)
    if (!e) return false
    record(e)
    return true
  }, [log, today, record])

  return {
    today,
    season,
    task,
    treasures,
    seeds,
    cookies,
    grow: fullness(task.days),
    wild: wildFlowers(task.days),
    doTask: doIt,
    find,
    plant,
    giveCookie,
  }
}

/** This year's garden with its plants a little fuller from the garden jobs (the same year when there is no growth). */
export function useFuller(year: YearGarden | null, grow: number, on: boolean): YearGarden | null {
  return useMemo(() => {
    if (!year || !on || grow <= 1) return year
    return { ...year, plants: year.plants.map((p) => ({ ...p, scale: p.scale * grow })) }
  }, [year, grow, on])
}

// ---- in the garden -------------------------------------------------------------------------------

type Point = (p: { x: number; z: number }) => { left: number; top: number }

/** A flower of the border, drawn small: a stem and a five-petal bloom, a bud, or a seed in the soil. */
function FlowerSvg({ f }: { f: BorderFlower }) {
  if (f.stage === 'seed')
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <ellipse cx="10" cy="17" rx="7" ry="3" fill="#7a5a3c" />
        <path d="M10 16 q0 -5 3 -6" stroke="#6f9a4e" strokeWidth="1.6" fill="none" />
      </svg>
    )
  if (f.stage === 'bud')
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 20 V9" stroke="#6f9a4e" strokeWidth="1.6" />
        <ellipse cx="10" cy="7" rx="2.6" ry="3.6" fill={f.colour} stroke="#6f9a4e" strokeWidth="0.6" />
      </svg>
    )
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 20 V8" stroke="#6f9a4e" strokeWidth="1.4" />
      <ellipse cx="7" cy="15" rx="2.6" ry="1.2" fill="#7fae5c" transform="rotate(-25 7 15)" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="10" cy="3.6" rx="2.4" ry="3.4" fill={f.colour} transform={`rotate(${a} 10 7)`} />
      ))}
      <circle cx="10" cy="7" r="1.8" fill="#f2c94c" />
    </svg>
  )
}

export interface BorderLayerProps {
  layout: GardenLayout
  point: Point
  more: GardenMore
}

/** The flower border along the hedge and the decorations, over the stage: a picture, never in the way of a tap. */
export function BorderLayer({ layout, point, more }: BorderLayerProps) {
  const decos = more.treasures.complete
  const flowers = useMemo(() => borderFlowers(layout, more.seeds.planted, more.wild, decos.length), [layout, more.seeds.planted, more.wild, decos.length])
  const spots = useMemo(() => decorationSpots(layout), [layout])
  if (!flowers.length && !decos.length) return null
  // a flower about a third of a spot wide
  const w = `${(0.34 / layout.width) * 100}%`
  return (
    <div className="garden-border" aria-hidden="true">
      {flowers.map((f, i) => {
        const at = point(f)
        return (
          <span key={i} className={`garden-border-flower ${f.stage}`} style={{ left: `${at.left}%`, top: `${at.top}%`, width: w }}>
            <FlowerSvg f={f} />
          </span>
        )
      })}
      {decos.map((s, i) => {
        const at = point(spots[i])
        return (
          <span key={s} className="garden-border-deco" title={DECORATIONS[s].name} style={{ left: `${at.left}%`, top: `${at.top}%` }}>
            {DECORATIONS[s].icon}
          </span>
        )
      })}
    </div>
  )
}

/** The places today's find can hide: among the border flowers, under the reading tree, on the lawn by the pond. */
export function hidingSpots(layout: GardenLayout, corner: boolean): BorderSpot[] {
  const border = borderSpots(layout)
  const out = [7, 13, 19].map((i) => border[i % border.length])
  if (corner) {
    const c = cornerPlaces(layout, false)
    out.push({ x: c.tree.x - 0.45, z: c.tree.z + 0.3 })
    out.push({ x: (c.dog.x + c.pond.x) / 2 + 0.15, z: c.lawn.z1 - 0.2 })
  }
  return out
}

/** Today's hidden find, peeking out somewhere in the garden: one tap finds it. */
export function HiddenFind({ layout, point, corner, more, onFound }: { layout: GardenLayout; point: Point; corner: boolean; more: GardenMore; onFound: (line: string) => void }) {
  if (more.treasures.foundToday) return null
  const places = hidingSpots(layout, corner)
  const at = point(places[hidingPlace(more.today, places.length)])
  return (
    <button
      type="button"
      className="garden-hidden-find"
      style={{ left: `${at.left}%`, top: `${at.top}%` }}
      aria-label="Something is hidden here. Find it"
      title="Something is hidden here…"
      onClick={() => {
        const line = more.find()
        if (line) onFound(line)
      }}
    >
      <span aria-hidden="true">{more.treasures.today.icon}</span>
    </button>
  )
}


// ---- the cards under the garden -----------------------------------------------------------------

/** Today's garden job and the seeds in her pocket. */
export function GardenJobCard({ more, onSay }: { more: GardenMore; onSay: (line: string) => void }) {
  const spec = TASKS[more.task.task]
  const waiting = more.seeds.waiting
  return (
    <section className="dash-card garden-jobs" aria-labelledby="garden-jobs-title">
      <div className="dash-card-head">
        <h2 id="garden-jobs-title">Today in the garden</h2>
      </div>
      <div className="chips garden-job-chips">
        {more.task.done ? (
          <span className="btn small garden-job done" data-task={spec.id} aria-disabled="true">
            {spec.done(more.season)} ✓
          </span>
        ) : (
          <button type="button" className="btn small garden-job" data-task={spec.id} onClick={() => onSay(more.doTask())}>
            {spec.name(more.season)}
          </button>
        )}
        {waiting.length > 0 && (
          <button type="button" className="btn small garden-plant-seed" onClick={() => onSay(more.plant())}>
            🌱 Plant a seed
            <span className="garden-seed-dot" style={{ background: waiting[0].colour }} aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="small-text garden-job-line">{taskLine(more.task.days)}</p>
      <p className="small-text garden-seed-line">
        {waiting.length > 0
          ? `${waiting.length} seed${waiting.length === 1 ? '' : 's'} waiting · the next one is from ${waiting[0].title}${waiting[0].genre ? ` (${waiting[0].genre})` : ''}.`
          : more.seeds.planted.length > 0
            ? `${more.seeds.planted.length} flower${more.seeds.planted.length === 1 ? '' : 's'} from your books grow along the hedge. Every book you finish brings a new seed.`
            : 'Every book you finish brings a seed in its genre’s colour, to plant along the hedge.'}
      </p>
      {!more.treasures.foundToday && <p className="small-text garden-hide-line">Something small is hidden in the garden today. Can you find it?</p>}
    </section>
  )
}

/** Her collection box: every find so far, by season, and the decorations a whole set brought. */
export function CollectionBox({ more }: { more: GardenMore }) {
  const { found, complete } = more.treasures
  if (found.size === 0) return null
  const order: Season[] = [more.season, ...(['spring', 'summer', 'autumn', 'winter'] as const).filter((s) => s !== more.season)]
  return (
    <section className="dash-card garden-collection" aria-labelledby="garden-collection-title">
      <div className="dash-card-head">
        <h2 id="garden-collection-title">Collection box</h2>
        <span className="muted small-text">{found.size} found</span>
      </div>
      {order.map((s) => {
        const set = seasonSet(s)
        const have = set.filter((t) => found.has(t.id)).length
        if (have === 0 && s !== more.season) return null
        return (
          <div key={s} className="garden-collection-row">
            <span className="small-text garden-collection-season">
              {SEASON_LABEL[s]} · {have} of {set.length}
            </span>
            <ul className="garden-collection-items">
              {set.map((t) => (
                <li key={t.id} className={found.has(t.id) ? 'have' : 'missing'} title={found.has(t.id) ? t.name : 'Not found yet'}>
                  <span aria-hidden="true">{found.has(t.id) ? t.icon : '·'}</span>
                  <span className="visually-hidden">{found.has(t.id) ? t.name : 'not found yet'}</span>
                </li>
              ))}
            </ul>
            {complete.includes(s) && (
              <span className="small-text garden-collection-deco">
                {DECORATIONS[s].icon} {DECORATIONS[s].name} stands in the garden
              </span>
            )}
          </div>
        )
      })}
    </section>
  )
}

/** Memory cards with her own covers: a finished game gives her creatures a cookie, once a day. */
export function MemoryCards({ books, more, onSay }: { books: Book[]; more: GardenMore; onSay: (line: string) => void }) {
  const [seed, setSeed] = useState<number | null>(null)
  const [st, setSt] = useState<MemoryState>(NEW_GAME)
  const deck = useMemo(() => (seed === null ? [] : dealDeck(books, seed)), [books, seed])
  const canPlay = useMemo(() => dealDeck(books, 1).length > 0, [books])
  const won = isWon(deck, st)

  // two cards that don't match turn back after a moment
  useEffect(() => {
    if (st.open.length < 2) return
    const t = setTimeout(() => setSt((s) => hideOpen(s)), 900)
    return () => clearTimeout(t)
  }, [st.open])

  const { giveCookie } = more
  useEffect(() => {
    if (!won) return
    const got = giveCookie()
    onSay(
      got
        ? `All pairs found in ${st.moves} moves! Your creatures get a cookie 🍪.`
        : `All pairs found in ${st.moves} moves! (Today’s cookie is already given: play again tomorrow for another.)`,
    )
    // once per finished game
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won])

  if (!canPlay) return null
  const start = () => {
    setSeed(Math.floor(Math.random() * 1e9))
    setSt(NEW_GAME)
  }
  return (
    <section className="dash-card garden-memory" aria-labelledby="garden-memory-title">
      <div className="dash-card-head">
        <h2 id="garden-memory-title">Memory cards</h2>
        <span className="muted small-text">{more.cookies.today ? 'Today’s 🍪 given' : 'Finish a game: 🍪 for your creatures'}</span>
      </div>
      {seed === null ? (
        <button type="button" className="btn small" onClick={start}>
          Play with your covers
        </button>
      ) : (
        <>
          <div className="garden-memory-grid" role="group" aria-label="Memory cards">
            {deck.map((c) => {
              const up = st.open.includes(c.i) || st.matched.includes(c.i)
              return (
                <button
                  key={c.i}
                  type="button"
                  className={`garden-memory-card${up ? ' up' : ''}${st.matched.includes(c.i) ? ' matched' : ''}`}
                  aria-label={up ? c.title : `Card ${c.i + 1}, face down`}
                  aria-pressed={up}
                  onClick={() => setSt((s) => turnCard(deck, s, c.i))}
                >
                  {up ? <img src={c.cover} alt="" loading="lazy" decoding="async" /> : <span aria-hidden="true">📖</span>}
                </button>
              )
            })}
          </div>
          <div className="garden-tools">
            <p className="small-text">{won ? `Done in ${st.moves} moves.` : `${st.matched.length / 2} of ${deck.length / 2} pairs · ${st.moves} moves`}</p>
            <button type="button" className="btn small" onClick={start}>
              {won ? 'Play again' : 'New game'}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
