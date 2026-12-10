import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { FISH_NAMES, aquariumTanks, tankHeight, tankLine } from '#/lib/aquarium'
import type { Fish, FishKind, Tank } from '#/lib/aquarium'
import { swimStep, swimmersOf } from '#/lib/aquariumSwim'
import type { Flake } from '#/lib/aquariumSwim'
import { useKeptDays } from './KeptDaysContext'
import { useAllGoals } from './useYearGoal'
import { FeltFilter } from './VillagerArt'

interface Props {
  books: Book[]
  /** whose reading goals give the treasure chests (the goal she sets on the Challenges page) */
  accountId?: string | null
  /** for tests: year → book goal (else her kept goals) */
  goals?: Readonly<Record<number, number>>
  /** a second tap on a fish opens its book's card, as the shelf does (T-0185) */
  onShowBook?: (id: string) => void
}

/**
 * The 🐠 Aquarium page (Hanna, 9 December 2026, T-0177; round 2 on 10 December, T-0185): a felt
 * fish for every book she finished, in one drawn pastel tank per reading year, newest on top.
 * Genre gives the kind of fish, the cover its colours, the pages its size; a 5-star book is a
 * shimmering golden fish, and sleep reads doze near the sand. Fish swim slowly across the tank
 * (only in a tank on screen); a tap on the water sprinkles food they swim to. A first tap on a fish
 * makes it wiggle and blow bubbles, with its title on a small label; a second tap opens its book.
 * Each tank earns plants, a chest, a castle, shells, starfish and a diver. Nothing is saved.
 */
export function AquariumPage({ books, accountId = null, goals: givenGoals, onShowBook }: Props) {
  const kept = useAllGoals(accountId)
  const keptDays = useKeptDays()
  const goals = givenGoals ?? kept
  const tanks = useMemo(() => aquariumTanks(books, goals, undefined, keptDays), [books, goals, keptDays])
  const total = tanks.reduce((n, t) => n + t.fish.length, 0)
  // one felt filter for every fish on the page
  const felt = `aq-felt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <div className="dashboard">
      <div className="aq-page">
        <svg className="aq-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            <FeltFilter id={felt} />
          </defs>
        </svg>
        <header className="challenges-head">
          <h1>🐠 Aquarium</h1>
        </header>
        <p className="muted small-text aq-sum">
          {total === 0
            ? 'Every book you finish gets a fish here.'
            : `${total} fish in ${tanks.length} ${tanks.length === 1 ? 'tank' : 'tanks'}, one for every book you finished, newest year on top. Tap a fish to say hello, tap the water to feed them.`}
        </p>
        {tanks.length === 0 ? (
          <section className="aq-card aq-empty">
            <TankScene tank={{ year: new Date().getFullYear(), fish: [], months: [], chest: false }} felt={felt} />
            <p className="aq-empty-line">Your aquarium is still empty. Finish a book and its fish swims in.</p>
          </section>
        ) : (
          tanks.map((t) => (
            <section key={t.year} className="aq-card" aria-labelledby={`aq-year-${t.year}`}>
              <h2 id={`aq-year-${t.year}`} className="aq-year">
                {t.year}
              </h2>
              <p className="aq-line small-text">{tankLine(t)}</p>
              <TankScene tank={t} felt={felt} onShowBook={onShowBook} />
            </section>
          ))
        )}
      </div>
    </div>
  )
}

/** How long uneaten food stays (ms), and how many flakes one tap sprinkles. */
const FLAKE_MS = 12_000
const FLAKES_PER_TAP = 5

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Swims a tank's fish while it is on screen: one `swimStep` per frame, written straight to each
 * fish's transform (no re-render). Off screen, or with reduced motion, nothing runs and the tank's
 * own CSS animations pause too.
 */
function useSwimming(
  tankRef: React.RefObject<HTMLDivElement | null>,
  fish: readonly Fish[],
  flakesRef: React.RefObject<Flake[]>,
  holdRef: React.RefObject<string | null>,
  onEaten: (ids: number[]) => void,
) {
  const eatenRef = useRef(onEaten)
  eatenRef.current = onEaten
  useEffect(() => {
    const tank = tankRef.current
    if (!tank || fish.length === 0 || reducedMotion() || typeof IntersectionObserver === 'undefined' || typeof requestAnimationFrame === 'undefined') return
    const swimmers = swimmersOf(fish)
    const spots = fish.map((f) => tank.querySelector<HTMLElement>(`.aq-fish-spot[data-key="${CSS.escape(f.key)}"]`))
    const swims = spots.map((el) => el?.querySelector<HTMLElement>('.aq-swim') ?? null)
    let w = tank.clientWidth
    let h = tank.clientHeight
    const resize = () => {
      w = tank.clientWidth
      h = tank.clientHeight
    }
    window.addEventListener('resize', resize)
    let raf = 0
    let last = 0
    const facing: number[] = swimmers.map(() => 0)
    const frame = (ts: number) => {
      const dt = last ? (ts - last) / 1000 : 0
      last = ts
      swimmers.forEach((s) => (s.hold = s.key === holdRef.current))
      const eaten = swimStep(swimmers, flakesRef.current ?? [], dt, ts / 1000, h > 0 ? w / h : 2)
      if (eaten.length > 0) eatenRef.current(eaten)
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
  }, [tankRef, fish, flakesRef, holdRef])
}

/** One tank: the water, sand and decorations, her fish swimming in it, and the food she sprinkles. */
function TankScene({ tank, felt, onShowBook }: { tank: Tank; felt: string; onShowBook?: (id: string) => void }) {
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
  useSwimming(tankRef, tank.fish, flakesRef, holdRef, eat)
  // uneaten food goes after a while: one timer per sprinkle, cleared when she leaves the page
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), [])

  const feed = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('.aq-fish')) return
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
  } as CSSProperties
  const plants = tank.months
  const shells = tank.shells ?? []
  const stars = tank.starfish ?? []
  return (
    // a tap on the water feeds the fish; the fish themselves are the buttons
    <div className="aq-tank" style={style} data-year={tank.year} ref={tankRef} onClick={feed}>
      <span className="aq-ray aq-ray-1" aria-hidden="true" />
      <span className="aq-ray aq-ray-2" aria-hidden="true" />
      <span className="aq-ray aq-ray-3" aria-hidden="true" />
      <svg className="aq-sand" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 18 C 50 8, 90 26, 150 16 S 260 6, 320 18 S 380 22, 400 14 L400 40 L0 40 Z" fill="#f3e2bf" />
        <path d="M0 26 C 60 20, 120 32, 200 24 S 330 20, 400 26 L400 40 L0 40 Z" fill="#ead3a6" />
      </svg>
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
      <div className="aq-food" aria-hidden="true">
        {flakes.map((f) => (
          <span key={f.id} className="aq-flake" style={{ left: `${f.x}%`, top: `${f.y}%`, '--aq-fr': `${(f.id * 47) % 90}deg` } as CSSProperties} />
        ))}
      </div>
      <ul className="aq-fishes" aria-label={tank.fish.length > 0 ? `Your ${tank.year} fish` : undefined}>
        {tank.fish.map((f) => (
          <FishButton
            key={f.key}
            fish={f}
            felt={felt}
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

/** Plants spread along the sand, leaving room for the chest (left) and the castle (right). */
const plantAt = (i: number, n: number) => Math.round(17 + ((i + 0.5) / Math.max(1, n)) * 58)
/** Shells sit between the plants. */
const shellAt = (i: number, n: number) => Math.round(22 + ((i + 0.15) / Math.max(1, n)) * 54)
/** Starfish climb the glass, left and right in turn, from the top down. */
const starAt = (i: number) => 12 + Math.floor(i / 2) * 17

function FishButton({ fish, felt, active, taps, canOpen, onTap }: { fish: Fish; felt: string; active: boolean; taps: number; canOpen: boolean; onTap: () => void }) {
  const style = {
    left: `${fish.x}%`,
    top: `${fish.y}%`,
    '--aq-s': fish.size,
    '--aq-delay': `${fish.delay}s`,
  } as CSSProperties
  const name = FISH_NAMES[fish.kind]
  const edge = fish.x < 22 ? ' aq-label-left' : fish.x > 78 ? ' aq-label-right' : ''
  const what = `${fish.golden ? 'golden ' : ''}${fish.sleepy ? 'sleepy ' : ''}${name}`
  return (
    <li className={`aq-fish-spot${active ? ' active' : ''}`} style={style} data-key={fish.key}>
      <button
        type="button"
        className={`aq-fish aq-${fish.kind}${fish.sleepy ? ' sleepy' : ''}${fish.golden ? ' golden' : ''}${fish.left ? ' to-left' : ''}`}
        aria-label={`${fish.title}, a ${what}${active && canOpen ? ', tap again to open the book' : ''}`}
        aria-pressed={active}
        data-book={fish.bookId}
        onClick={onTap}
      >
        <span className="aq-swim">
          <span className="aq-paddle">
            <span key={active ? taps : 'still'} className={`aq-body${active ? ' aq-wiggle' : ''}`}>
              <FishArt kind={fish.kind} body={fish.body} fin={fish.fin} sleepy={fish.sleepy} golden={fish.golden} felt={felt} />
            </span>
          </span>
        </span>
      </button>
      {fish.sleepy && !active && (
        <span className="aq-zz" aria-hidden="true">
          z
        </span>
      )}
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

// ---- the drawings: felt toys (a soft fuzz, stitched seams, big glossy eyes), facing right in a 60 × 40 box ----

const INK = '#4a3a55'
const BLUSH = '#f4b8c6'
/** the stitched seam along a felt edge, as on the villagers */
const STITCH = { fill: 'none', stroke: 'rgba(255, 255, 255, 0.8)', strokeWidth: 0.9, strokeDasharray: '1.8 1.5', strokeLinecap: 'round' as const }

function Eye({ x, y, sleepy, r = 2.6 }: { x: number; y: number; sleepy: boolean; r?: number }) {
  if (sleepy) return <path d={`M${x - r} ${y} q ${r} ${r * 0.9} ${r * 2} 0`} stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round" />
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={INK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.38} r={r * 0.38} fill="#fff" />
      <circle cx={x - r * 0.35} cy={y + r * 0.4} r={r * 0.16} fill="#fff" opacity="0.8" />
    </>
  )
}

const Cheek = ({ x, y, r = 2 }: { x: number; y: number; r?: number }) => <ellipse cx={x} cy={y} rx={r} ry={r * 0.65} fill={BLUSH} opacity="0.75" />

export function FishArt({
  kind,
  body,
  fin,
  sleepy = false,
  golden = false,
  felt,
}: {
  kind: FishKind
  body: string
  fin: string
  sleepy?: boolean
  golden?: boolean
  /** the id of the page's felt filter */
  felt?: string
}) {
  const shapes: Record<FishKind, ReactNode> = {
    minnow: (
      <>
        <path d="M14 20 L3 12 L5 20 L3 28 Z" fill={fin} />
        <ellipse cx="30" cy="20" rx="18" ry="8.5" fill={body} />
        <ellipse cx="30" cy="20" rx="15.6" ry="6.4" {...STITCH} />
        <path d="M26 12.5 q5 -5 10 0" fill={fin} />
        <Eye x={41} y={18} sleepy={sleepy} r={2.4} />
        <Cheek x={41} y={23} r={1.6} />
      </>
    ),
    goldfish: (
      <>
        <path d="M18 20 C 8 8, 2 8, 1 12 C 4 16, 6 18, 8 20 C 6 22, 4 24, 1 28 C 2 32, 8 32, 18 20 Z" fill={fin} />
        <path d="M24 10 q6 -8 14 -1" fill={fin} />
        <ellipse cx="33" cy="21" rx="16" ry="12" fill={body} />
        <ellipse cx="33" cy="21" rx="13.6" ry="9.7" {...STITCH} />
        <path d="M30 30 q2 6 7 6 q-1 -4 -2 -6" fill={fin} />
        <Eye x={42} y={18} sleepy={sleepy} r={2.9} />
        <Cheek x={42} y={24.5} />
      </>
    ),
    clownfish: (
      <>
        <path d="M14 20 L3 11 Q6 20 3 29 Z" fill={fin} />
        <ellipse cx="31" cy="20" rx="18" ry="10" fill={body} />
        <path d="M24 10.5 q1.5 9.5 0 19 h5 q1.5 -9.5 0 -19 Z M37 11.5 q1.3 8.5 0 17 h4 q1.3 -8.5 0 -17 Z" fill="#fffaf3" />
        <path d="M24 10.5 q1.5 9.5 0 19 M29 10.5 q1.5 9.5 0 19 M37 11.5 q1.3 8.5 0 17 M41 11.5 q1.3 8.5 0 17" {...STITCH} stroke="rgba(74, 58, 85, 0.45)" />
        <ellipse cx="31" cy="20" rx="15.6" ry="7.8" {...STITCH} />
        <path d="M27 10 q4 -6 9 -0.5" fill={fin} />
        <Eye x={44} y={18} sleepy={sleepy} r={2.5} />
        <Cheek x={45} y={23.5} r={1.6} />
      </>
    ),
    angelfish: (
      <>
        <path d="M28 12 L22 1 L40 12 Z M28 28 L22 39 L40 28 Z" fill={fin} />
        <path d="M16 20 L8 14 L9 20 L8 26 Z" fill={fin} />
        <path d="M14 20 Q 32 4 50 20 Q 32 36 14 20 Z" fill={body} />
        <path d="M17.5 20 Q 32 7.5 46.5 20 Q 32 32.5 17.5 20 Z" {...STITCH} />
        <path d="M30 10 L30 30" stroke={fin} strokeWidth="2.5" opacity="0.8" strokeLinecap="round" />
        <Eye x={41} y={18} sleepy={sleepy} r={2.5} />
        <Cheek x={42} y={23} r={1.6} />
      </>
    ),
    pufferfish: (
      <>
        <path d="M12 20 L4 14 L6 20 L4 26 Z" fill={fin} />
        <g stroke={fin} strokeWidth="2.4" strokeLinecap="round">
          <path d="M30 5 v-3 M20 8 l-2 -2 M40 8 l2 -2 M16 18 h-3 M30 35 v3 M20 32 l-2 2 M40 32 l2 2" />
        </g>
        <circle cx="30" cy="20" r="14" fill={body} />
        <ellipse cx="31" cy="27" rx="9" ry="5" fill="#fffaf3" opacity="0.7" />
        <circle cx="30" cy="20" r="11.6" {...STITCH} />
        <Eye x={37} y={16} sleepy={sleepy} r={3.1} />
        <Cheek x={38} y={22} />
        <path d="M42.5 21 q1.5 1.2 3 0" stroke={INK} strokeWidth="1" fill="none" strokeLinecap="round" />
      </>
    ),
    seahorse: (
      <>
        <path d="M30 6 C 40 4, 44 12, 38 16 C 34 19, 32 22, 34 27 C 36 33, 30 38, 25 35 C 21 32, 24 28, 27 30 C 29 31, 30 29, 28 26 C 24 20, 24 12, 30 6 Z" fill={body} />
        <path d="M37 9 L48 8 L46 12 L38 12 Z" fill={body} />
        <path d="M31 8.5 C 38.5 7, 41 12.5, 36.5 15.5 C 32.5 18.5, 30.5 22, 32 27" {...STITCH} />
        <path d="M28 10 q-6 3 -5 9 q3 -3 5 -4" fill={fin} />
        <path d="M30 5 l-2 -4 l4 2 l1 -3 l2 4" fill={fin} />
        <Eye x={37} y={10} sleepy={sleepy} r={2.1} />
        <Cheek x={38} y={13.6} r={1.3} />
      </>
    ),
    jellyfish: (
      <>
        <g stroke={fin} strokeWidth="2.2" fill="none" strokeLinecap="round">
          <path d="M20 22 q-3 5 0 9 q3 4 0 8" />
          <path d="M27 23 q3 5 0 9 q-3 4 0 7" />
          <path d="M34 23 q-3 5 0 9 q3 4 0 7" />
          <path d="M41 22 q3 5 0 9 q-3 4 0 8" />
        </g>
        <path d="M14 23 C 14 6, 46 6, 46 23 Q 42 21 38 23 Q 34 21 30 23 Q 26 21 22 23 Q 18 21 14 23 Z" fill={body} />
        <path d="M17 20.5 C 17.5 9.5, 42.5 9.5, 43 20.5" {...STITCH} />
        <Eye x={25} y={16.5} sleepy={sleepy} r={2.1} />
        <Eye x={35} y={16.5} sleepy={sleepy} r={2.1} />
        <Cheek x={22.5} y={20} r={1.4} />
        <Cheek x={37.5} y={20} r={1.4} />
      </>
    ),
    turtle: (
      <>
        <ellipse cx="47" cy="19" rx="7" ry="5.5" fill={fin} />
        <path d="M18 26 L8 33 L20 30 Z M36 26 L44 34 L40 27 Z M20 13 L12 6 L24 11 Z M36 13 L44 7 L40 13 Z" fill={fin} />
        <path d="M14 23 C 14 6, 42 6, 42 23 Z" fill={body} />
        <path d="M14 23 h28" stroke={fin} strokeWidth="2" />
        <path d="M17 21 C 17.5 9.5, 38.5 9.5, 39 21" {...STITCH} />
        <path d="M22 12.5 l6 4 l6 -4 M28 16.5 v5" stroke={fin} strokeWidth="1.2" fill="none" strokeDasharray="1.8 1.4" opacity="0.9" />
        <Eye x={49} y={18} sleepy={sleepy} r={1.9} />
        <Cheek x={50} y={21.5} r={1.2} />
      </>
    ),
  }
  return (
    <svg className="aq-svg" viewBox="0 0 60 40" aria-hidden="true">
      <g filter={felt ? `url(#${felt})` : undefined}>{shapes[kind]}</g>
      {golden && (
        <g className="aq-glints" fill="#fffbe6">
          <path className="aq-glint" d="M22 9 l1 2.6 l2.6 1 l-2.6 1 l-1 2.6 l-1 -2.6 l-2.6 -1 l2.6 -1 Z" />
          <path className="aq-glint aq-glint-2" d="M44 28 l0.8 2 l2 0.8 l-2 0.8 l-0.8 2 l-0.8 -2 l-2 -0.8 l2 -0.8 Z" />
          <path className="aq-glint aq-glint-3" d="M33 4 l0.6 1.6 l1.6 0.6 l-1.6 0.6 l-0.6 1.6 l-0.6 -1.6 l-1.6 -0.6 l1.6 -0.6 Z" />
        </g>
      )}
    </svg>
  )
}

const SHELL_COLOURS = ['#f7c9c4', '#f5dcc2', '#e9d3f0', '#fbe3b8']

function Shell({ n }: { n: number }) {
  const c = SHELL_COLOURS[n % SHELL_COLOURS.length]
  return (
    <svg viewBox="0 0 24 20" className="aq-shell-svg">
      <path d="M12 2 C 3 2, 1 12, 3 16 L 21 16 C 23 12, 21 2, 12 2 Z" fill={c} />
      <path d="M12 3 L 6 16 M12 3 L 9.5 16 M12 3 L 12 16 M12 3 L 14.5 16 M12 3 L 18 16" stroke="#fff" strokeWidth="0.9" strokeDasharray="1.4 1.1" opacity="0.85" />
      <path d="M8 16 h8 l-1.5 3 h-5 Z" fill={c} />
    </svg>
  )
}

const STAR_COLOURS = ['#f6b3a8', '#f9cf8f', '#d9b8ef', '#a9d8f0']

function Starfish({ n }: { n: number }) {
  const c = STAR_COLOURS[n % STAR_COLOURS.length]
  return (
    <svg viewBox="0 0 30 30" className="aq-star-svg">
      <path
        d="M15 2 C 17 8, 18 10, 27 11 C 21 15, 20 17, 22 27 C 17 22, 13 22, 8 27 C 10 17, 9 15, 3 11 C 12 10, 13 8, 15 2 Z"
        fill={c}
        strokeLinejoin="round"
      />
      <path d="M15 6 v8 M23.5 12.5 l-7 3 M19.5 23.5 l-3.5 -6.5 M10.5 23.5 l3.5 -6.5 M6.5 12.5 l7 3" stroke="#fff" strokeWidth="0.9" strokeDasharray="1.3 1.1" opacity="0.85" strokeLinecap="round" />
      <circle cx="13.2" cy="14" r="1.1" fill={INK} />
      <circle cx="16.8" cy="14" r="1.1" fill={INK} />
    </svg>
  )
}

function Diver() {
  return (
    <svg viewBox="0 0 40 48" className="aq-diver-svg">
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
  )
}

const PLANT_GREENS = ['#9fd3a8', '#b5dca0', '#8fcbb5', '#a8d8c0']

function Plant({ month }: { month: number }) {
  const g = PLANT_GREENS[month % PLANT_GREENS.length]
  const tall = 40 + (month % 3) * 10
  return (
    <svg className="aq-plant-svg" viewBox={`0 0 30 ${tall}`} style={{ height: `${tall}px` }}>
      <path d={`M15 ${tall} C 8 ${tall * 0.7}, 22 ${tall * 0.45}, 13 ${tall * 0.1}`} stroke={g} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d={`M15 ${tall} C 22 ${tall * 0.75}, 10 ${tall * 0.5}, 20 ${tall * 0.25}`} stroke={g} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85" />
      <path d={`M14 ${tall} C 6 ${tall * 0.8}, 4 ${tall * 0.6}, 6 ${tall * 0.45}`} stroke={g} strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.75" />
    </svg>
  )
}

function Chest() {
  return (
    <svg viewBox="0 0 48 36" className="aq-chest-svg">
      <path d="M4 16 Q4 4 24 4 Q44 4 44 16 Z" fill="#d9a77a" />
      <rect x="4" y="16" width="40" height="18" rx="2" fill="#c98f62" />
      <path d="M10 14 q14 -10 28 0" fill="#ffe08a" />
      <circle cx="16" cy="12" r="2.4" fill="#ffd25e" />
      <circle cx="28" cy="10" r="2.4" fill="#ffd25e" />
      <rect x="4" y="15" width="40" height="3" fill="#a8744d" />
      <rect x="21" y="18" width="6" height="7" rx="1" fill="#ffd25e" />
    </svg>
  )
}

function Castle() {
  return (
    <svg viewBox="0 0 56 56" className="aq-castle-svg">
      <path d="M6 56 V22 h6 v-5 h4 v5 h4 v-5 h4 v5 h4 V56 Z" fill="#c9bfe6" />
      <path d="M26 56 V14 h6 v-6 h4 v6 h4 v-6 h4 v6 h6 V56 Z" fill="#b8acdf" />
      <path d="M34 56 v-10 a5 5 0 0 1 10 0 v10 Z" fill="#8f82c2" />
      <rect x="13" y="30" width="5" height="7" rx="2.5" fill="#8f82c2" />
      <rect x="36" y="24" width="5" height="7" rx="2.5" fill="#8f82c2" />
      <path d="M39 8 V0 l8 3 l-8 3" fill="#f2a7b8" />
    </svg>
  )
}
