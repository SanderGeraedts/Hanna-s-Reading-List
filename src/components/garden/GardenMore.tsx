import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import type { Garden } from '#/lib/garden/garden'
import { SEASON_LABEL } from '#/lib/garden/seasons'
import type { Season } from '#/lib/garden/seasons'
import { TASKS, doTask, fullness, taskState, wildFlowers } from '#/lib/garden/dailyTask'
import { DECORATIONS, findTreasure, seasonSet, treasureState } from '#/lib/garden/treasures'
import { plantSeed, seedState } from '#/lib/garden/seeds'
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
 * In the garden itself the map draws them: the flowers in the middle, the decorations and the fuller
 * plants (`mapThings.ts`), and she does them there too (`GardenJobs.tsx`).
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
  const season = garden.season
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

// ---- the cards, on the Albums page ---------------------------------------------------------------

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
