import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Plant } from '#/lib/garden/garden'
import type { GardenMap, PlacedPlant } from '#/lib/garden/mapLayout'
import { MAP } from '#/lib/garden/mapShape'
import type { Corner, LayoutId } from '#/lib/garden/mapShape'
import type { GardenScene, MapStone } from '#/lib/garden/mapThings'
import { goldAt, plantAt } from '#/lib/garden/mapTap'
import { isGold, markOf } from '#/lib/garden/path'
import type { GardenPath, PathStone } from '#/lib/garden/path'
import type { Newness } from '#/lib/garden/seen'
import type { Season } from '#/lib/garden/seasons'
import type { GardenWeather } from '#/lib/garden/weather'
import { cornerLabel, cornerPlace, dayWords, goldLabel, pathLabel, plantDetails, plantSpoken } from '#/lib/garden/words'
import type { Mover } from '#/lib/garden/gardenMoves'
import { GardenCanvas } from './GardenCanvas'
import { useWalk } from './useWalk'

/**
 * The garden's map with everything she can do in it (T-0288 Design §8). The painting is silent; over it
 * lie real buttons, one per plant and per gold stone, for the keyboard and a screen reader. A finger or
 * a mouse goes past them to the stage, which works out what was meant (`mapTap.ts`): on a phone sixty
 * plants can share a corner, far too close for a square each. From the card ‹ and › go on to the next.
 */

export interface GardenStageProps {
  layout: LayoutId
  year: number
  /** null while the places are being worked out */
  map: GardenMap<Plant> | null
  scene: GardenScene | null
  path: GardenPath | null
  season: Season
  night: boolean
  weather: GardenWeather
  /** what sways and grazes over the painting; none with reduced motion */
  movers?: readonly Mover[]
  /** something lies over the garden: what lives there waits */
  paused?: boolean
  news?: ReadonlyMap<string, Newness>
  onShowBook?: (id: string) => void
  onOpenDay?: (day: string) => void
  /** what she can do in the garden today: its first tab stop, and over everything a tap can mean */
  jobs?: ReactNode
  /** what lives in the garden and can be opened there, in the stage's own percentages */
  children?: ReactNode
  /** what lies over the whole stage (the greenhouse's inside) */
  over?: ReactNode
}

type Open = { plant: string } | { day: string } | null

export function GardenStage({ layout, year, map, scene, path, season, night, weather, movers, paused, news, onShowBook, onOpenDay, jobs, children, over }: GardenStageProps) {
  const m = MAP[layout]
  const inner = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState<Open>(null)
  /** the card was opened with the keyboard: then it shows its focus ring at once */
  const [byKey, setByKey] = useState(false)
  // the card belongs to the garden it was opened in
  useEffect(() => setOpen(null), [year, layout])
  const frame = useRef<HTMLDivElement>(null)
  const seen = useOnScreen(frame)

  const gold = useMemo(() => (path?.stones ?? []).filter(isGold), [path])
  const corners = map?.corners.filter((c) => c.plants.length > 0) ?? []
  const plant = open && 'plant' in open ? corners.flatMap((c) => c.plants).find((p) => p.plant.id === open.plant) : undefined
  const stoneAt = open && 'day' in open ? gold.findIndex((s) => s.day === open.day) : -1

  const close = () => {
    const back = open && ('plant' in open ? `[data-plant="${CSS.escape(open.plant)}"]` : `[data-stone="${open.day}"]`)
    setOpen(null)
    if (back) inner.current?.querySelector<HTMLElement>(back)?.focus({ preventScroll: true })
  }
  const tap = (e: React.MouseEvent) => {
    const el = inner.current
    if (!el || !map || !scene) return
    const r = el.getBoundingClientRect()
    if (!r.width) return
    const k = r.width / m.W
    const x = (e.clientX - r.left) / k
    const y = (e.clientY - r.top) / k
    const stone = goldAt(map, scene.stones, x, y, k)
    setByKey(false)
    const hit = stone ? null : plantAt(map, x, y, season, k)
    if (stone) setOpen({ day: stone.day })
    else if (hit) setOpen({ plant: hit.plant.id })
    else setOpen(null)
  }

  const wide = layout === 'wide'
  return (
    <div ref={frame} className={`garden-map ${layout}${night ? ' night' : ''}`} data-rest={!seen || paused || open || over ? '' : undefined} style={{ aspectRatio: `${m.W} / ${m.H}` }}>
      <div ref={inner} className="garden-map-inner" onClick={tap} data-ready={map ? '' : undefined}>
        {jobs}
        <GardenCanvas scene={scene} season={season} night={night} weather={weather} movers={movers} />
        {plant && <Ring at={plant} m={m} />}
        {corners.map((c) => (
          <PlantButtons key={c.corner} corner={c.corner} plants={c.plants} m={m} earlier={!year} open={plant?.plant.id} news={news} onOpen={(id) => (setByKey(true), setOpen({ plant: id }))} />
        ))}
        {gold.length > 0 && scene && <StoneButtons label={pathLabel(year, path)} stones={gold} at={scene.stones} m={m} onOpen={(day) => (setByKey(true), setOpen({ day }))} open={gold[stoneAt]?.day} />}
        {children}
      </div>
      {plant && map && (
        <PlantCard
          asked={open}
          byKey={byKey}
          at={plant}
          list={map.corners[plant.corner].plants}
          earlier={!year}
          lower={!wide && plant.corner < 2}
          upper={!wide && plant.corner > 1}
          onGo={(id) => setOpen({ plant: id })}
          onClose={close}
          onShowBook={onShowBook}
        />
      )}
      {stoneAt >= 0 && <StoneCard asked={open} byKey={byKey} stones={gold} at={stoneAt} onGo={(i) => setOpen({ day: gold[i].day })} onClose={close} onOpenDay={onOpenDay} />}
      {over}
    </div>
  )
}

/** false while the page is hidden or the garden is scrolled away: then nothing moves */
function useOnScreen(ref: React.RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(true)
  const [shown, setShown] = useState(true)
  useEffect(() => {
    const set = () => setShown(!document.hidden)
    set()
    document.addEventListener('visibilitychange', set)
    const el = ref.current
    const watch = el && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((e) => setNear(e[e.length - 1].isIntersecting)) : null
    if (el) watch?.observe(el)
    return () => {
      document.removeEventListener('visibilitychange', set)
      watch?.disconnect()
    }
  }, [ref])
  return near && shown
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`
type Shape = (typeof MAP)[LayoutId]

/** a soft light round the plant whose card is open */
function Ring({ at, m }: { at: PlacedPlant<Plant>; m: Shape }) {
  return <span className="garden-ring" aria-hidden="true" style={{ left: pct(at.heart.x, m.W), top: pct(at.heart.y, m.H), width: pct(Math.max(30, Math.min(at.unit * 1.25, m.unit * 1.5)), m.W) }} />
}

interface PlantButtonsProps {
  corner: Corner
  plants: readonly PlacedPlant<Plant>[]
  m: Shape
  earlier: boolean
  open?: string
  news?: ReadonlyMap<string, Newness>
  onOpen: (id: string) => void
}

/** A corner's plants, in the order she finished them: one tab stop, the arrows go from plant to plant. */
function PlantButtons({ corner, plants, m, earlier, open, news, onOpen }: PlantButtonsProps) {
  const list = useRef<HTMLUListElement>(null)
  const { stop, setAt, onKeyDown } = useWalk(plants.length, 0, (i) => list.current?.querySelectorAll('button')[i]?.focus())
  // ‹ and › on the card walk along too
  const now = open ? plants.findIndex((p) => p.plant.id === open) : -1
  useEffect(() => {
    if (now >= 0) setAt(now)
  }, [now, setAt])
  return (
    <ul ref={list} className="garden-corner-plants" role="list" aria-label={cornerLabel(corner, plants.length, earlier)}>
      {plants.map((p, i) => {
        const fresh = news?.get(p.plant.id)
        return (
          <li key={p.plant.id}>
            <button
              type="button"
              data-plant={p.plant.id}
              className={fresh ? `garden-spot on-map fresh-${fresh}` : 'garden-spot on-map'}
              style={{ left: pct(p.heart.x, m.W), top: pct(p.heart.y, m.H), width: pct(Math.min(p.unit * 0.8, m.unit * 0.9), m.W) }}
              tabIndex={i === stop ? 0 : -1}
              aria-label={plantSpoken(p.plant, fresh)}
              aria-expanded={open === p.plant.id}
              onFocus={() => setAt(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              onClick={(e) => {
                e.stopPropagation()
                onOpen(p.plant.id)
              }}
            />
          </li>
        )
      })}
    </ul>
  )
}

/** The gold stones, one tab stop: the newest first in line. */
function StoneButtons({ label, stones, at, m, open, onOpen }: { label: string; stones: readonly PathStone[]; at: readonly MapStone[]; m: Shape; open?: string; onOpen: (day: string) => void }) {
  const list = useRef<HTMLUListElement>(null)
  const { stop, setAt, onKeyDown } = useWalk(stones.length, stones.length - 1, (i) => list.current?.querySelectorAll('button')[i]?.focus())
  const places = useMemo(() => new Map(at.map((s) => [s.day, s])), [at])
  const now = open ? stones.findIndex((s) => s.day === open) : -1
  useEffect(() => {
    if (now >= 0) setAt(now)
  }, [now, setAt])
  return (
    <ul ref={list} className="garden-corner-plants" role="list" aria-label={label}>
      {stones.map((s, i) => {
        const p = places.get(s.day)
        return (
          p && (
            <li key={s.day}>
              <button
                type="button"
                data-stone={s.day}
                className={open === s.day ? 'garden-spot on-map stone open' : 'garden-spot on-map stone'}
                style={{ left: pct(p.x, m.W), top: pct(p.y, m.H) }}
                tabIndex={i === stop ? 0 : -1}
                aria-label={goldLabel([s])}
                aria-expanded={open === s.day}
                onFocus={() => setAt(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                onClick={(e) => {
                  e.stopPropagation()
                  onOpen(s.day)
                }}
              />
            </li>
          )
        )
      })}
    </ul>
  )
}

interface CardProps {
  name: string
  /** what was opened: a new one for every tap, Enter or step, and each time the card comes into view */
  asked: Open
  byKey: boolean
  className?: string
  /** "12 of 33 in Summer" */
  where: string
  /** more than one to go through */
  many: boolean
  before: string
  after: string
  onStep: (by: 1 | -1) => void
  onClose: () => void
  children: ReactNode
}

/** px between the card and what lies over the page, when the page had to move for it */
const AIR = 12

/**
 * Brings the whole card between the header and what lies over the page's foot (a phone's bar, the round
 * Quick update button), with as little scrolling as it takes, and none when it is there already. Where the card is taller than what is
 * left, its title and × come first.
 */
function bringIntoView(card: HTMLElement) {
  const page = card.closest('.dashboard')
  if (!page) return
  // a step while the page still glides for the card before: go on from here
  page.scrollTo({ top: page.scrollTop, behavior: 'instant' })
  const box = page.getBoundingClientRect()
  const top = Math.max(box.top, document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0)
  const r = card.getBoundingClientRect()
  let bottom = box.bottom
  for (const el of document.querySelectorAll('.bottom-bar, .quick-fab')) {
    const b = el.getBoundingClientRect()
    // on a wide screen the bar is not shown and has no height, and the button lies beside the card
    if (b.height > 0 && b.left < r.right && b.right > r.left) bottom = Math.min(bottom, b.top)
  }
  if (r.top >= top && r.bottom <= bottom) return
  const spare = bottom - top - r.height
  const air = Math.max(0, Math.min(AIR, spare / 2))
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  page.scrollBy({ top: spare < 0 || r.top < top ? r.top - top - air : r.bottom - bottom + air, behavior: reduce ? 'instant' : 'smooth' })
}

/** The card over the lawn: paper, ×, and at its foot ‹ and › to the next one. Escape closes it. */
function Card({ name, asked, byKey, className = '', where, many, before, after, onStep, onClose, children }: CardProps) {
  const card = useRef<HTMLDivElement>(null)
  const [ring, setRing] = useState(byKey)
  // opened by a tap or by Enter, the card is where she goes on; closing gives her place back
  useEffect(() => card.current?.focus({ preventScroll: true }), [])
  // it stands at a fixed place in a garden taller than a phone, so it can lie outside the screen
  useEffect(() => {
    if (card.current) bringIntoView(card.current)
  }, [asked])
  return (
    <div
      ref={card}
      className={`garden-peek on-map${className}${ring ? ' by-key' : ''}`}
      role="group"
      aria-label={name}
      tabIndex={-1}
      onKeyDown={(e) => {
        setRing(true)
        if (e.key === 'Escape') {
          e.stopPropagation()
          onClose()
        } else if (many && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault()
          onStep(e.key === 'ArrowLeft' ? -1 : 1)
        }
      }}
    >
      <div className="garden-peek-body" aria-live="polite">
        {children}
      </div>
      <button type="button" className="btn icon small garden-peek-close" aria-label="Close" onClick={onClose}>
        ×
      </button>
      <div className="garden-peek-foot">
        {many && (
          <button type="button" className="btn icon garden-peek-step" aria-label={before} onClick={() => onStep(-1)}>
            ‹
          </button>
        )}
        <span className="small-text">{where}</span>
        {many && (
          <button type="button" className="btn icon garden-peek-step" aria-label={after} onClick={() => onStep(1)}>
            ›
          </button>
        )}
      </div>
    </div>
  )
}

const Cover = ({ book, small }: { book: Plant['book']; small?: boolean }) =>
  book.coverUrl ? (
    <img className={small ? 'garden-peek-cover small' : 'garden-peek-cover'} src={book.coverUrl} alt="" decoding="async" />
  ) : (
    <span className={small ? 'garden-peek-cover blank small' : 'garden-peek-cover blank'} style={{ background: book.color }} aria-hidden />
  )

function PlantCard({
  asked,
  byKey,
  at,
  list,
  earlier,
  lower,
  upper,
  onGo,
  onClose,
  onShowBook,
}: {
  asked: Open
  byKey: boolean
  at: PlacedPlant<Plant>
  list: readonly PlacedPlant<Plant>[]
  earlier: boolean
  lower: boolean
  upper: boolean
  onGo: (id: string) => void
  onClose: () => void
  onShowBook?: (id: string) => void
}) {
  const { plant } = at
  const i = list.findIndex((p) => p.plant.id === plant.id)
  return (
    <Card
      name={plant.book.title}
      asked={asked}
      byKey={byKey}
      className={lower ? ' lower' : upper ? ' upper' : ''}
      where={`${i + 1} of ${list.length} ${cornerPlace(at.corner, earlier)}`}
      many={list.length > 1}
      before="Plant before"
      after="Next plant"
      onStep={(by) => onGo(list[(i + by + list.length) % list.length].plant.id)}
      onClose={onClose}
    >
      <Cover book={plant.book} />
      <div className="garden-peek-text">
        <p className="garden-peek-title">{plant.book.title}</p>
        {plant.book.authors?.length > 0 && <p className="small-text muted">{plant.book.authors.join(', ')}</p>}
        <p className="small-text muted">{plantDetails(plant)}</p>
        {onShowBook && (
          <button type="button" className="btn small" onClick={() => onShowBook(plant.id)}>
            Open book
          </button>
        )}
      </div>
    </Card>
  )
}

function StoneCard({ asked, byKey, stones, at, onGo, onClose, onOpenDay }: { asked: Open; byKey: boolean; stones: readonly PathStone[]; at: number; onGo: (i: number) => void; onClose: () => void; onOpenDay?: (day: string) => void }) {
  const s = stones[at]
  const books = markOf(s, 'gold')?.books ?? []
  const series = markOf(s, 'lantern')?.series ?? []
  return (
    <Card
      name={goldLabel([s])}
      asked={asked}
      byKey={byKey}
      where={`${at + 1} of ${stones.length} gold stones`}
      many={stones.length > 1}
      before="Gold stone before"
      after="Next gold stone"
      onStep={(by) => onGo((at + by + stones.length) % stones.length)}
      onClose={onClose}
    >
      <div className="garden-peek-covers">
        {books.slice(0, 3).map((b) => (
          <Cover key={b.id} book={b} small={books.length > 1} />
        ))}
      </div>
      <div className="garden-peek-text">
        <p className="garden-peek-title">Finished {dayWords(s.day)}</p>
        <p className="small-text muted">{books.map((b) => b.title).join(', ')}</p>
        {series.length > 0 && <p className="small-text muted">Series finished: {series.join(', ')}</p>}
        {onOpenDay && (
          <button type="button" className="btn small" onClick={() => onOpenDay(s.day)}>
            Open day
          </button>
        )}
      </div>
    </Card>
  )
}
