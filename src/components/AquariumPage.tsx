import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, RefObject } from 'react'
import { PageBack } from './PageBack'
import type { Book } from '#/lib/library'
import { FISH_NAMES, aquariumTanks, tankEvening, tankHeight, tankLine } from '#/lib/aquarium'
import type { Fish, Tank } from '#/lib/aquarium'
import { bookPlace, bookSize, lookersOf, lookersTop, postOf, settle, stayClear, swimStep, swimmersOf, toyScale } from '#/lib/aquariumSwim'
import type { BookPlace, Flake, Swimmer } from '#/lib/aquariumSwim'
import { fishSrc, toySrc } from '#/lib/toys/pictures'
import { FishArt, NightPlant } from './AquariumFish'
import { useKeptDays } from './KeptDaysContext'
import { MovingToys } from './toys/MovingToys'
import { ToyPicture } from './toys/ToyPicture'
import { AnswerButton, OpenBook } from './AnswerScene'
import { useAnswerHere } from './useWorldAnswer'
import { sandWords } from '#/lib/worldAnswers'
import { useAllGoals } from './useYearGoal'

interface Props {
  books: Book[]
  /** whose reading goals give the treasure chests (the goal she sets on the Challenges page) */
  accountId?: string | null
  /** for tests: year → book goal (else her kept goals) */
  goals?: Readonly<Record<number, number>>
  /** a second tap on a fish opens its book's card, as the shelf does (T-0185) */
  onShowBook?: (id: string) => void
  /** the valley's year switch (T-0231): show only that year's tank */
  year?: number | null
}

/**
 * The 🐠 Aquarium page (Hanna, 9 December 2026, T-0177; round 2 on 10 December, T-0185): a
 * fish for every book she finished, in one drawn pastel tank per reading year, newest on top.
 * Genre gives the kind of fish, the cover its colours, the pages its size; a 5-star book is a
 * shimmering golden fish, and sleep reads doze near the sand. Fish swim slowly across the tank
 * (only in a tank on screen); a tap on the water sprinkles food they swim to. A first tap on a fish
 * makes it wiggle and blow bubbles, with its title on a small label; a second tap opens its book.
 * Each tank earns plants, a chest, a castle, shells, starfish and a diver. Nothing is saved.
 * Everything in the water is the picture of a round 3D toy; the five fish nearest the front of the
 * tank she looks at swim as toys (T-0277, D-0170).
 */
export function AquariumPage({ books, accountId = null, goals: givenGoals, onShowBook, year = null }: Props) {
  const kept = useAllGoals(accountId)
  const keptDays = useKeptDays()
  const goals = givenGoals ?? kept
  const allTanks = useMemo(() => aquariumTanks(books, goals, undefined, keptDays), [books, goals, keptDays])
  const tanks = useMemo(() => (year === null ? allTanks : allTanks.filter((t) => t.year === year)), [allTanks, year])
  const total = tanks.reduce((n, t) => n + t.fish.length, 0)
  const evening = useEvening()
  const page = useRef<HTMLDivElement>(null)
  // the book she just finished lies open on the sand (T-0295): in the first tank she sees
  const answer = useAnswerHere('aquarium')
  const front = useFrontTank(page, tanks.map((t) => t.year).join())

  return (
    <div className="dashboard">
      <div className="aq-page" ref={page}>
        <PageBack />
        <header className="challenges-head">
          <h1>🐠 Aquarium</h1>
        </header>
        <p className="muted small-text aq-sum">
          {total === 0
            ? 'Every book you finish gets a fish here.'
            : `${total} fish in ${tanks.length} ${tanks.length === 1 ? 'tank' : 'tanks'}, one for every book you finished, newest year on top. Tap a fish to say hello, tap the water to feed them.`}
        </p>
        {tanks.length === 0 ? (
          <section className="dash-card aq-empty">
            <TankScene tank={{ year: year ?? new Date().getFullYear(), fish: [], months: [], chest: false }} evening={evening} book={answer} />
            <p className="aq-empty-line">{year === null ? 'Your aquarium is still empty. Finish a book and its fish swims in.' : `Nothing yet in ${year}`}</p>
          </section>
        ) : (
          tanks.map((t, i) => (
            <section key={t.year} className="dash-card" aria-labelledby={`aq-year-${t.year}`}>
              <h2 id={`aq-year-${t.year}`}>
                {t.year}
              </h2>
              <p className="muted small-text">{tankLine(t)}</p>
              <TankScene tank={t} evening={evening} front={front === t.year} onShowBook={onShowBook} book={i === 0 ? answer : null} />
            </section>
          ))
        )}
      </div>
    </div>
  )
}

/** The tank she looks at: the one with most of itself on screen. Only there do fish swim as toys. */
function useFrontTank(page: RefObject<HTMLElement | null>, years: string): number | null {
  const [front, setFront] = useState<number | null>(null)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const seen = new Map<number, number>()
    const io = new IntersectionObserver(
      (all) => {
        for (const e of all) seen.set(Number((e.target as HTMLElement).dataset.year), e.intersectionRect.height)
        const [year, much] = [...seen].reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0])
        // scrolled past all of them: the last one keeps its toys, resting
        if (much > 0) setFront(year)
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    )
    for (const t of page.current?.querySelectorAll('.aq-tank') ?? []) io.observe(t)
    return () => io.disconnect()
  }, [page, years])
  return front
}

/** How long uneaten food stays (ms), and how many flakes one tap sprinkles. */
const FLAKE_MS = 12_000
const FLAKES_PER_TAP = 5

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Whether the tank is in its evening (T-0224), checked again every minute; on the dev server
 * `?tank=evening` or `?tank=day` previews either. Starts as day, so the server's page matches.
 */
function useEvening(): boolean {
  const [evening, setEvening] = useState(false)
  useEffect(() => {
    const preview = import.meta.env.DEV && import.meta.env.MODE !== 'test'
    const check = () => setEvening(tankEvening(new Date(), location.search, preview))
    check()
    const timer = window.setInterval(check, 60_000)
    return () => clearInterval(timer)
  }, [])
  return evening
}

/**
 * Swims a tank's fish while it is on screen: one `swimStep` per frame, written straight to each
 * fish's transform (no re-render). Off screen, or with reduced motion, nothing runs and the tank's
 * own CSS animations pause too. `swimmersRef` tells the toys where they are.
 */
function useSwimming(
  tankRef: React.RefObject<HTMLDivElement | null>,
  fish: readonly Fish[],
  flakesRef: React.RefObject<Flake[]>,
  holdRef: React.RefObject<string | null>,
  onEaten: (ids: number[]) => void,
  nightRef: React.RefObject<boolean>,
  plants: readonly number[],
  swimmersRef: React.RefObject<Swimmer[]>,
  /** the fish that look at her book on the sand; none without a book */
  lookers: readonly string[] | null,
) {
  const eatenRef = useRef(onEaten)
  eatenRef.current = onEaten
  // the same fish in a freshly worked-out list keep swimming: only a real change starts them again
  const fishRef = useRef(fish)
  fishRef.current = fish
  const plantsRef = useRef(plants)
  plantsRef.current = plants
  const shoal = fish.map((f) => `${f.key}:${f.x}:${f.y}:${f.school ?? ''}`).join('|')
  const looks = lookers?.join('|') ?? null
  useEffect(() => {
    const fish = fishRef.current
    const tank = tankRef.current
    if (!tank || fish.length === 0) return
    const swimmers = swimmersOf(fish)
    swimmersRef.current = swimmers
    const spots = fish.map((f) => tank.querySelector<HTMLElement>(`.aq-fish-spot[data-key="${CSS.escape(f.key)}"]`))
    const swims = spots.map((el) => el?.querySelector<HTMLElement>('.aq-swim') ?? null)
    let w = 0
    let h = 0
    let wide = 0
    let book: BookPlace | undefined
    const resize = () => {
      w = tank.clientWidth
      h = tank.clientHeight
      // a picture is half as wide again as the fish in it
      const picture = spots[0]?.querySelector<HTMLElement>('.toy')?.offsetWidth ?? 0
      wide = h > 0 ? ((picture / 1.5 / fish[0].size) * 100) / h : 0
      if (looks === null || !(w > 0 && h > 0)) return
      book = bookPlace(w, h)
      tank.style.setProperty('--aq-book', String(bookSize(w)))
      looks.split('|').forEach((key, i) => {
        const s = swimmers.find((x) => x.key === key)
        if (s) s.post = postOf(i, w, h)
      })
    }
    resize()
    const place = () =>
      swimmers.forEach((s, i) => {
        const el = spots[i]
        if (!el) return
        const dx = ((s.x - fish[i].x) / 100) * w
        const dy = ((s.y - fish[i].y) / 100) * h
        el.style.transform = `translate(-50%, -50%) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`
        if (facing[i] !== s.dir && swims[i]) {
          facing[i] = s.dir
          swims[i]!.style.transform = s.dir < 0 ? 'scaleX(-1)' : 'scaleX(1)'
        }
      })
    const facing: number[] = swimmers.map(() => 0)
    const begin = () => {
      for (const s of swimmers) if (s.post) Object.assign(s, s.post)
      if (wide > 0) settle(swimmers, w / h, wide)
      if (book) stayClear(swimmers, book)
      if (wide > 0 || book) place()
    }
    begin()
    const still = reducedMotion()
    if (still && looks !== null) {
      // the phone turned: they stay before the book
      const again = () => {
        resize()
        begin()
      }
      window.addEventListener('resize', again)
      return () => window.removeEventListener('resize', again)
    }
    if (still || typeof IntersectionObserver === 'undefined' || typeof requestAnimationFrame === 'undefined') return
    window.addEventListener('resize', resize)
    let raf = 0
    let last = 0
    const frame = (ts: number) => {
      const dt = last ? (ts - last) / 1000 : 0
      last = ts
      swimmers.forEach((s) => (s.hold = s.key === holdRef.current))
      const eaten = swimStep(swimmers, flakesRef.current ?? [], dt, ts / 1000, h > 0 ? w / h : 2, { night: !!nightRef.current, plants: plantsRef.current, wide, book })
      if (eaten.length > 0) eatenRef.current(eaten)
      place()
      raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver((entries) => {
      const on = entries.some((e) => e.isIntersecting)
      tank.classList.toggle('aq-paused', !on)
      cancelAnimationFrame(raf)
      last = 0
      if (on) {
        resize()
        raf = requestAnimationFrame(frame)
      }
    })
    io.observe(tank)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [tankRef, shoal, looks, flakesRef, holdRef, nightRef, swimmersRef])
}

/** One tank: the water, sand and decorations, her fish swimming in it, and the food she sprinkles. */
function TankScene({ tank, evening = false, front = false, onShowBook, book = null }: { tank: Tank; evening?: boolean; front?: boolean; onShowBook?: (id: string) => void; book?: ReturnType<typeof useAnswerHere> }) {
  const [active, setActive] = useState<string | null>(null)
  // a fresh number on every tap, so the wiggle and the bubbles start again
  const [taps, setTaps] = useState(0)
  const [flakes, setFlakes] = useState<Flake[]>([])
  const tankRef = useRef<HTMLDivElement>(null)
  const flakesRef = useRef<Flake[]>([])
  const holdRef = useRef<string | null>(null)
  const nextFlake = useRef(1)
  flakesRef.current = flakes
  holdRef.current = active
  const eat = (ids: number[]) => {
    flakesRef.current = flakesRef.current.filter((f) => !ids.includes(f.id))
    setFlakes((now) => now.filter((f) => !ids.includes(f.id)))
  }
  const nightRef = useRef(evening)
  nightRef.current = evening
  const plants = tank.months
  const plantXs = useMemo(() => plants.map((_, i) => plantAt(i, plants.length)), [plants])
  const swimmersRef = useRef<Swimmer[]>([])
  const bookId = book?.answer.bookId
  const lookers = useMemo(() => (bookId === undefined ? null : lookersOf(tank.fish, bookId, evening).map((f) => f.key)), [tank.fish, bookId, evening])
  useSwimming(tankRef, tank.fish, flakesRef, holdRef, eat, nightRef, plantXs, swimmersRef, lookers)
  // the toys: the day's fish by day, the night creatures in the evening
  const [moving, setMoving] = useState(false)
  // the newest five, or first the ones that look at her book
  const able = front ? tank.fish.filter((f) => f.sleepy === evening && fishSrc(f.kind, f)) : []
  const cast = lookers ? [...able.filter((f) => !lookers.includes(f.key)), ...able.filter((f) => lookers.includes(f.key))].slice(-TOYS) : able.slice(-TOYS)
  const castKey = cast.map((f) => f.key).join('|')
  const tapsRef = useRef(taps)
  tapsRef.current = taps
  // uneaten food goes after a while: one timer per sprinkle, cleared when she leaves the page
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), [])

  const feed = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('.aq-fish, .aq-answer')) return
    // a finger just beside a small fish means that fish
    const near = nearestFish(e.currentTarget, e.clientX, e.clientY)
    if (near) return near.click()
    const r = e.currentTarget.getBoundingClientRect()
    const x = r.width > 0 ? ((e.clientX - r.left) / r.width) * 100 : 50
    const y = r.height > 0 ? ((e.clientY - r.top) / r.height) * 100 : 40
    const first = nextFlake.current
    nextFlake.current += FLAKES_PER_TAP
    const sprinkle: Flake[] = Array.from({ length: FLAKES_PER_TAP }, (_, i) => ({
      id: first + i,
      x: Math.min(95, Math.max(5, x + Math.cos(i * 2.4 + first) * 4)),
      y: Math.min(82, Math.max(6, y + Math.sin(i * 2.4 + first) * 4)),
    }))
    setFlakes((now) => [...now, ...sprinkle].slice(-30))
    const last = first + FLAKES_PER_TAP
    timers.current.push(window.setTimeout(() => setFlakes((now) => now.filter((f) => f.id < first || f.id >= last)), FLAKE_MS))
    setActive(null)
  }

  const style = {
    '--aq-h': `${tankHeight(tank.fish.length, false)}px`,
    '--aq-h-wide': `${tankHeight(tank.fish.length, true)}px`,
    '--aq-many': toyScale(tank.fish.length, false),
    '--aq-many-wide': toyScale(tank.fish.length, true),
  } as CSSProperties
  const shells = tank.shells ?? []
  const stars = tank.starfish ?? []
  const nightPlants = tank.nightMonths ?? []
  return (
    // a tap on the water feeds the fish; the fish themselves are the buttons
    <div className={`aq-tank${evening ? ' aq-night' : ''}${tank.fish.length > FULL ? ' aq-full' : ''}`} style={style} data-year={tank.year} data-answers ref={tankRef} onClick={feed}>
      <span className="aq-ray aq-ray-1" aria-hidden="true" />
      <span className="aq-ray aq-ray-2" aria-hidden="true" />
      <span className="aq-ray aq-ray-3" aria-hidden="true" />
      <ToyPicture
        className="aq-sand"
        src={toySrc('sand')}
        plain={
          <svg viewBox="0 0 400 40" preserveAspectRatio="none">
            <path d="M0 18 C 50 8, 90 26, 150 16 S 260 6, 320 18 S 380 22, 400 14 L400 40 L0 40 Z" fill="#f3e2bf" />
            <path d="M0 26 C 60 20, 120 32, 200 24 S 330 20, 400 26 L400 40 L0 40 Z" fill="#ead3a6" />
          </svg>
        }
      />
      <div className="aq-decor" aria-hidden="true">
        {plants.map((m, i) => (
          <span key={m} className="aq-plant" style={{ left: `${plantAt(i, plants.length)}%`, '--aq-pd': `${-(m % 5)}s` } as CSSProperties} data-month={m}>
            <Plant month={m} />
          </span>
        ))}
        {shells.map((a, i) => (
          <span key={a} className="aq-shell" style={{ left: `${shellAt(i, shells.length)}%` }} data-decor="shell" title={a}>
            <Shell n={i} />
          </span>
        ))}
        {stars.map((name, i) => (
          <span key={name} className={`aq-star ${i % 2 === 0 ? 'aq-star-left' : 'aq-star-right'}`} style={{ top: `${starAt(i)}%` }} data-decor="starfish" title={name}>
            <Starfish n={i} />
          </span>
        ))}
        {tank.diver && (
          <span className="aq-diver" data-decor="diver">
            <Diver />
            <span className="aq-diver-bubbles">
              <i />
              <i />
            </span>
          </span>
        )}
        {tank.chest && (
          <span className="aq-chest" data-decor="chest">
            <Chest />
          </span>
        )}
        {tank.castle && (
          <span className="aq-castle" data-decor="castle" title={tank.castle}>
            <Castle />
          </span>
        )}
      </div>
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <span key={n} className={`aq-ambient aq-ambient-${n}`} aria-hidden="true" />
      ))}
      {/* the evening's dusk over the tank: the night creatures and the glowing plants stay bright above it */}
      <span className="aq-dusk" aria-hidden="true" />
      <div className="aq-glow-plants" aria-hidden="true">
        {nightPlants.map((m) => (
          <span key={m} className="aq-nplant" style={{ left: `${nightPlantAt(m, plants)}%`, '--aq-pd': `${-(m % 4) - 1}s` } as CSSProperties} data-night-month={m}>
            <NightPlant month={m} />
          </span>
        ))}
      </div>
      {book && (
        <AnswerButton key={book.answer.key} seen={book.seen} answer={{ ...book.answer, words: sandWords(book.answer, lookers?.length ?? 0, evening) }} className="aq-answer" style={{ '--aq-say': `${lookersTop(lookers?.length ?? 0)}px` } as CSSProperties}>
          <OpenBook where="sand" colour={book.answer.colour} />
        </AnswerButton>
      )}
      <div className="aq-food" aria-hidden="true">
        {flakes.map((f) => (
          <span key={f.id} className="aq-flake" style={{ left: `${f.x}%`, top: `${f.y}%`, '--aq-fr': `${(f.id * 47) % 90}deg` } as CSSProperties} />
        ))}
      </div>
      {cast.length > 0 && (
        <MovingToys
          className="aq-toys"
          of={`${castKey}|${tank.fish.length}|${evening}`}
          onMoving={setMoving}
          start={(at) => {
            const wide = (key: string) => (tankRef.current?.querySelector<HTMLElement>(`.aq-fish-spot[data-key="${CSS.escape(key)}"] .toy`)?.offsetWidth ?? 0) || 78
            return import('./toys/TankStage').then((m) =>
              m.tankStage(
                at,
                cast.map((f) => ({ key: f.key, kind: f.kind, colours: { body: f.body, fin: f.fin, accent: f.accent }, w: () => wide(f.key), halo: haloOf(f) })),
                evening,
                () => ({ swimmers: swimmersRef.current, active: holdRef.current, taps: tapsRef.current }),
              ),
            )
          }}
        />
      )}
      <ul className="aq-fishes" aria-label={tank.fish.length > 0 ? `Your ${tank.year} fish` : undefined}>
        {tank.fish.map((f) => (
          <FishButton
            key={f.key}
            fish={f}
            evening={evening}
            toy={moving && cast.includes(f)}
            looks={!!lookers?.includes(f.key)}
            active={active === f.key}
            taps={taps}
            canOpen={!!onShowBook}
            onTap={() => {
              if (active === f.key) {
                // the second tap: her book's card, or (without one) it swims on
                if (onShowBook) onShowBook(f.bookId)
                else setActive(null)
                return
              }
              setActive(f.key)
              setTaps((n) => n + 1)
            }}
          />
        ))}
      </ul>
    </div>
  )
}

/** How many fish swim as toys at once: more would be too much for a phone. */
const TOYS = 5
/** From how many fish on the pictures only swim: rocking and twinkling as well took a phone half of every frame. */
const FULL = 60
/** A night creature glows in its own colour. */
const haloOf = (f: Fish) => (f.sleepy ? f.accent : undefined)

/** Plants spread along the sand, leaving room for the chest (left) and the castle (right). */
const plantAt = (i: number, n: number) => Math.round(17 + ((i + 0.5) / Math.max(1, n)) * 58)
/** Shells sit between the plants. */
const shellAt = (i: number, n: number) => Math.round(22 + ((i + 0.15) / Math.max(1, n)) * 54)
/** Starfish climb the glass, left and right in turn, from the top down. */
const starAt = (i: number) => 12 + Math.floor(i / 2) * 17
/** A glowing sea plant stands beside its month's plant, or where that month would stand along the sand. */
const nightPlantAt = (month: number, plants: readonly number[]) => {
  const i = plants.indexOf(month)
  return i >= 0 ? plantAt(i, plants.length) + 3 : Math.round(17 + ((month - 0.5) / 12) * 58)
}

/** Half of the 44 px a finger needs. */
const REACH = 22

/** The fish a press beside it is meant for: the nearest whose middle is within a finger's reach. */
function nearestFish(tank: HTMLElement, x: number, y: number): HTMLElement | null {
  let best: HTMLElement | null = null
  let far = Infinity
  for (const f of tank.querySelectorAll<HTMLElement>('.aq-fish')) {
    const r = f.getBoundingClientRect()
    if (r.width === 0) continue
    const dx = Math.abs(x - r.left - r.width / 2)
    const dy = Math.abs(y - r.top - r.height / 2)
    if (dx <= REACH && dy <= REACH && dx + dy < far) {
      best = f
      far = dx + dy
    }
  }
  return best
}

function FishButton({
  fish,
  evening,
  toy,
  looks,
  active,
  taps,
  canOpen,
  onTap,
}: {
  fish: Fish
  evening: boolean
  /** it swims as a toy now: its picture makes room */
  toy: boolean
  /** it looks at her book on the sand: awake, its nose down */
  looks: boolean
  active: boolean
  taps: number
  canOpen: boolean
  onTap: () => void
}) {
  const style = {
    left: `${fish.x}%`,
    top: `${fish.y}%`,
    '--aq-s': fish.size,
    '--aq-delay': `${fish.delay}s`,
  } as CSSProperties
  const name = FISH_NAMES[fish.kind]
  const edge = fish.x < 22 ? ' aq-label-left' : fish.x > 78 ? ' aq-label-right' : ''
  const what = `${fish.golden ? 'golden ' : ''}${fish.sleepy ? 'glowing ' : ''}${name}`
  return (
    <li className={`aq-fish-spot${active ? ' active' : ''}${fish.sleepy ? ' aq-glow-spot' : ''}${toy ? ' aq-toy-spot' : ''}${looks ? ' aq-looks' : ''}`} style={style} data-key={fish.key} data-school={fish.school}>
      <button
        type="button"
        className={`aq-fish${fish.sleepy ? ' sleepy' : ''}${fish.golden ? ' golden' : ''}${fish.left ? ' to-left' : ''}`}
        aria-label={`${fish.title}, a ${what}${active && canOpen ? ', tap again to open the book' : ''}`}
        aria-pressed={active}
        data-kind={fish.kind}
        data-book={fish.bookId}
        onClick={onTap}
      >
        <span className="aq-swim">
          <span className="aq-paddle">
            <span key={active ? taps : 'still'} className={`aq-body${active ? ' aq-wiggle' : ''}`}>
              <FishArt kind={fish.kind} body={fish.body} fin={fish.fin} accent={fish.accent} golden={fish.golden} resting={evening && !fish.sleepy && !active && !looks} halo={haloOf(fish)} />
            </span>
          </span>
        </span>
      </button>
      {active && (
        <>
          <span key={`b${taps}`} className="aq-bubbles" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className={`aq-label${edge}`} role="status">
            <span className="aq-label-title">{fish.title}</span>
            {canOpen && <span className="aq-label-hint">tap again to open</span>}
          </span>
        </>
      )}
    </li>
  )
}

// ---- the tank's decorations: pictures of toys, over their plain drawings ----

const INK = '#4a3a55'

const SHELL_COLOURS = ['#f7c9c4', '#f5dcc2', '#e9d3f0', '#fbe3b8']

function Shell({ n }: { n: number }) {
  const c = SHELL_COLOURS[n % SHELL_COLOURS.length]
  return (
    <ToyPicture
      src={toySrc(`shell-${n % 4}`)}
      plain={
          <svg viewBox="0 0 24 20">
            <path d="M12 2 C 3 2, 1 12, 3 16 L 21 16 C 23 12, 21 2, 12 2 Z" fill={c} />
            <path d="M12 3 L 6 16 M12 3 L 9.5 16 M12 3 L 12 16 M12 3 L 14.5 16 M12 3 L 18 16" stroke="#fff" strokeWidth="0.9" strokeDasharray="1.4 1.1" opacity="0.85" />
            <path d="M8 16 h8 l-1.5 3 h-5 Z" fill={c} />
          </svg>
      }
    />
  )
}

const STAR_COLOURS = ['#f6b3a8', '#f9cf8f', '#d9b8ef', '#a9d8f0']

function Starfish({ n }: { n: number }) {
  const c = STAR_COLOURS[n % STAR_COLOURS.length]
  return (
    <ToyPicture
      src={toySrc(`star-${n % 4}`)}
      plain={
          <svg viewBox="0 0 30 30">
            <path
              d="M15 2 C 17 8, 18 10, 27 11 C 21 15, 20 17, 22 27 C 17 22, 13 22, 8 27 C 10 17, 9 15, 3 11 C 12 10, 13 8, 15 2 Z"
              fill={c}
              strokeLinejoin="round"
            />
            <path d="M15 6 v8 M23.5 12.5 l-7 3 M19.5 23.5 l-3.5 -6.5 M10.5 23.5 l3.5 -6.5 M6.5 12.5 l7 3" stroke="#fff" strokeWidth="0.9" strokeDasharray="1.3 1.1" opacity="0.85" strokeLinecap="round" />
            <circle cx="13.2" cy="14" r="1.1" fill={INK} />
            <circle cx="16.8" cy="14" r="1.1" fill={INK} />
          </svg>
      }
    />
  )
}

function Diver() {
  return (
    <ToyPicture
      src={toySrc('diver')}
      plain={
          <svg viewBox="0 0 40 48">
            {/* air tank and flippers */}
            <rect x="6" y="18" width="7" height="16" rx="3.5" fill="#f2a7b8" />
            <path d="M14 40 l-6 7 h9 Z M24 40 l6 7 h-9 Z" fill="#9fd3c8" />
            {/* suit */}
            <rect x="11" y="20" width="18" height="21" rx="8" fill="#a9c4ef" />
            <path d="M13 31 h14" stroke="#fff" strokeWidth="1" strokeDasharray="1.6 1.3" opacity="0.9" />
            {/* arms */}
            <path d="M28 24 q6 2 7 -3" stroke="#a9c4ef" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* helmet with a round window */}
            <circle cx="20" cy="12" r="10" fill="#f5d48f" />
            <circle cx="21" cy="12" r="6.5" fill="#d9f3f4" stroke="#e0b666" strokeWidth="1.6" />
            <circle cx="19" cy="12" r="1.2" fill={INK} />
            <circle cx="23.5" cy="12" r="1.2" fill={INK} />
            <path d="M19.5 15 q1.8 1.3 3.6 0" stroke={INK} strokeWidth="0.9" fill="none" strokeLinecap="round" />
            <circle cx="18" cy="9" r="1.4" fill="#fff" opacity="0.8" />
          </svg>
      }
    />
  )
}

const PLANT_GREENS = ['#9fd3a8', '#b5dca0', '#8fcbb5', '#a8d8c0']

function Plant({ month }: { month: number }) {
  const g = PLANT_GREENS[month % PLANT_GREENS.length]
  const tall = 40 + (month % 3) * 10
  return (
    <ToyPicture
      style={{ width: Math.round(56 * (tall / 50)) }}
      src={toySrc(`plant-${month % 4}`)}
      plain={
          <svg viewBox={`0 0 30 ${tall}`} style={{ height: `${tall}px` }}>
            <path d={`M15 ${tall} C 8 ${tall * 0.7}, 22 ${tall * 0.45}, 13 ${tall * 0.1}`} stroke={g} strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d={`M15 ${tall} C 22 ${tall * 0.75}, 10 ${tall * 0.5}, 20 ${tall * 0.25}`} stroke={g} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85" />
            <path d={`M14 ${tall} C 6 ${tall * 0.8}, 4 ${tall * 0.6}, 6 ${tall * 0.45}`} stroke={g} strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.75" />
          </svg>
      }
    />
  )
}

function Chest() {
  return (
    <ToyPicture
      src={toySrc('chest')}
      plain={
          <svg viewBox="0 0 48 36">
            <path d="M4 16 Q4 4 24 4 Q44 4 44 16 Z" fill="#d9a77a" />
            <rect x="4" y="16" width="40" height="18" rx="2" fill="#c98f62" />
            <path d="M10 14 q14 -10 28 0" fill="#ffe08a" />
            <circle cx="16" cy="12" r="2.4" fill="#ffd25e" />
            <circle cx="28" cy="10" r="2.4" fill="#ffd25e" />
            <rect x="4" y="15" width="40" height="3" fill="#a8744d" />
            <rect x="21" y="18" width="6" height="7" rx="1" fill="#ffd25e" />
          </svg>
      }
    />
  )
}

function Castle() {
  return (
    <ToyPicture
      src={toySrc('castle')}
      plain={
          <svg viewBox="0 0 56 56">
            <path d="M6 56 V22 h6 v-5 h4 v5 h4 v-5 h4 v5 h4 V56 Z" fill="#c9bfe6" />
            <path d="M26 56 V14 h6 v-6 h4 v6 h4 v-6 h4 v6 h6 V56 Z" fill="#b8acdf" />
            <path d="M34 56 v-10 a5 5 0 0 1 10 0 v10 Z" fill="#8f82c2" />
            <rect x="13" y="30" width="5" height="7" rx="2.5" fill="#8f82c2" />
            <rect x="36" y="24" width="5" height="7" rx="2.5" fill="#8f82c2" />
            <path d="M39 8 V0 l8 3 l-8 3" fill="#f2a7b8" />
          </svg>
      }
    />
  )
}
