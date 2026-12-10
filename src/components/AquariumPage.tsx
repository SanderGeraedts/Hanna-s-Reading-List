import { useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { FISH_NAMES, aquariumTanks, tankHeight, tankLine } from '#/lib/aquarium'
import type { Fish, FishKind, Tank } from '#/lib/aquarium'
import { useAllGoals } from './useYearGoal'

interface Props {
  books: Book[]
  /** whose reading goals give the treasure chests (the goal she sets on the Challenges page) */
  accountId?: string | null
  /** for tests: year → book goal (else her kept goals) */
  goals?: Readonly<Record<number, number>>
}

/**
 * The 🐠 Aquarium page (Hanna, 9 December 2026, T-0177): a fish for every book she finished, in one
 * drawn pastel tank per reading year, newest on top. Genre gives the kind of fish, the cover its
 * colours, the pages its size; sleep reads doze near the bottom. Each tank earns a plant per month
 * she read, a treasure chest for that year's goal and a castle for her favourite series. A tap (or
 * Enter) on a fish makes it wiggle and blow bubbles, with its title on a small label. Nothing is saved.
 */
export function AquariumPage({ books, accountId = null, goals: givenGoals }: Props) {
  const kept = useAllGoals(accountId)
  const goals = givenGoals ?? kept
  const tanks = useMemo(() => aquariumTanks(books, goals), [books, goals])
  const total = tanks.reduce((n, t) => n + t.fish.length, 0)

  return (
    <div className="dashboard">
      <div className="aq-page">
        <header className="challenges-head">
          <h1>🐠 Aquarium</h1>
        </header>
        <p className="muted small-text aq-sum">
          {total === 0
            ? 'Every book you finish gets a fish here.'
            : `${total} fish in ${tanks.length} ${tanks.length === 1 ? 'tank' : 'tanks'}, one for every book you finished, newest year on top. Tap a fish to say hello.`}
        </p>
        {tanks.length === 0 ? (
          <section className="aq-card aq-empty">
            <TankScene tank={{ year: new Date().getFullYear(), fish: [], months: [], chest: false }} />
            <p className="aq-empty-line">Your aquarium is still empty. Finish a book and its fish swims in.</p>
          </section>
        ) : (
          tanks.map((t) => (
            <section key={t.year} className="aq-card" aria-labelledby={`aq-year-${t.year}`}>
              <h2 id={`aq-year-${t.year}`} className="aq-year">
                {t.year}
              </h2>
              <p className="aq-line small-text">{tankLine(t)}</p>
              <TankScene tank={t} />
            </section>
          ))
        )}
      </div>
    </div>
  )
}

/** One tank: the water, sand and decorations, and her fish swimming in it. */
function TankScene({ tank }: { tank: Tank }) {
  const [active, setActive] = useState<string | null>(null)
  // a fresh number on every tap, so the wiggle and the bubbles start again on a second tap
  const [taps, setTaps] = useState(0)
  const style = {
    '--aq-h': `${tankHeight(tank.fish.length, false)}px`,
    '--aq-h-wide': `${tankHeight(tank.fish.length, true)}px`,
  } as CSSProperties
  const plants = tank.months
  return (
    <div className="aq-tank" style={style} data-year={tank.year}>
      <div className="aq-light" aria-hidden="true" />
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
      <span className="aq-ambient aq-ambient-1" aria-hidden="true" />
      <span className="aq-ambient aq-ambient-2" aria-hidden="true" />
      <span className="aq-ambient aq-ambient-3" aria-hidden="true" />
      <ul className="aq-fishes" aria-label={tank.fish.length > 0 ? `Your ${tank.year} fish` : undefined}>
        {tank.fish.map((f) => (
          <FishButton
            key={f.key}
            fish={f}
            active={active === f.key}
            taps={taps}
            onTap={() => {
              setActive(active === f.key ? null : f.key)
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

function FishButton({ fish, active, taps, onTap }: { fish: Fish; active: boolean; taps: number; onTap: () => void }) {
  const style = {
    left: `${fish.x}%`,
    top: `${fish.y}%`,
    '--aq-s': fish.size,
    '--aq-speed': `${fish.speed}s`,
    '--aq-delay': `${fish.delay}s`,
  } as CSSProperties
  const name = FISH_NAMES[fish.kind]
  const edge = fish.x < 22 ? ' aq-label-left' : fish.x > 78 ? ' aq-label-right' : ''
  return (
    <li className={`aq-fish-spot${active ? ' active' : ''}`} style={style}>
      <button
        type="button"
        className={`aq-fish aq-${fish.kind}${fish.sleepy ? ' sleepy' : ''}${fish.left ? ' to-left' : ''}`}
        aria-label={`${fish.title}, a ${fish.sleepy ? 'sleepy ' : ''}${name}`}
        aria-pressed={active}
        data-book={fish.bookId}
        onClick={onTap}
      >
        <span className="aq-swim">
          <span key={active ? taps : 'still'} className={`aq-body${active ? ' aq-wiggle' : ''}`}>
            <FishArt kind={fish.kind} body={fish.body} fin={fish.fin} sleepy={fish.sleepy} />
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
            {fish.title}
          </span>
        </>
      )}
    </li>
  )
}

// ---- the drawings: flat pastel shapes, facing right in a 60 × 40 box ---------------------------

const INK = '#4a3a55'

function Eye({ x, y, sleepy, r = 2.6 }: { x: number; y: number; sleepy: boolean; r?: number }) {
  if (sleepy) return <path d={`M${x - r} ${y} q ${r} ${r * 0.9} ${r * 2} 0`} stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round" />
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={INK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.35} fill="#fff" />
    </>
  )
}

export function FishArt({ kind, body, fin, sleepy = false }: { kind: FishKind; body: string; fin: string; sleepy?: boolean }) {
  const shapes: Record<FishKind, ReactNode> = {
    minnow: (
      <>
        <path d="M14 20 L3 12 L5 20 L3 28 Z" fill={fin} />
        <ellipse cx="30" cy="20" rx="18" ry="8" fill={body} />
        <path d="M26 13 q5 -5 10 0" fill={fin} />
        <Eye x={41} y={18} sleepy={sleepy} r={2} />
      </>
    ),
    goldfish: (
      <>
        <path d="M18 20 C 8 8, 2 8, 1 12 C 4 16, 6 18, 8 20 C 6 22, 4 24, 1 28 C 2 32, 8 32, 18 20 Z" fill={fin} />
        <path d="M24 10 q6 -8 14 -1" fill={fin} />
        <ellipse cx="33" cy="21" rx="16" ry="12" fill={body} />
        <path d="M30 30 q2 6 7 6 q-1 -4 -2 -6" fill={fin} />
        <Eye x={42} y={18} sleepy={sleepy} />
      </>
    ),
    clownfish: (
      <>
        <path d="M14 20 L3 11 Q6 20 3 29 Z" fill={fin} />
        <ellipse cx="31" cy="20" rx="18" ry="10" fill={body} />
        <path d="M24 10.5 q1.5 9.5 0 19 h5 q1.5 -9.5 0 -19 Z M37 11.5 q1.3 8.5 0 17 h4 q1.3 -8.5 0 -17 Z" fill="#fffaf3" stroke={INK} strokeWidth="0.8" />
        <path d="M27 10 q4 -6 9 -0.5" fill={fin} />
        <Eye x={44} y={18} sleepy={sleepy} r={2.2} />
      </>
    ),
    angelfish: (
      <>
        <path d="M28 12 L22 1 L40 12 Z M28 28 L22 39 L40 28 Z" fill={fin} />
        <path d="M16 20 L8 14 L9 20 L8 26 Z" fill={fin} />
        <path d="M14 20 L32 6 L50 20 L32 34 Z" fill={body} />
        <path d="M30 9 L30 31" stroke={fin} strokeWidth="2.5" opacity="0.8" />
        <Eye x={42} y={18} sleepy={sleepy} r={2.2} />
      </>
    ),
    pufferfish: (
      <>
        <path d="M12 20 L4 14 L6 20 L4 26 Z" fill={fin} />
        <g stroke={fin} strokeWidth="2" strokeLinecap="round">
          <path d="M30 5 v-3 M20 8 l-2 -2 M40 8 l2 -2 M16 18 h-3 M30 35 v3 M20 32 l-2 2 M40 32 l2 2" />
        </g>
        <circle cx="30" cy="20" r="14" fill={body} />
        <ellipse cx="31" cy="27" rx="9" ry="5" fill="#fffaf3" opacity="0.7" />
        <Eye x={37} y={16} sleepy={sleepy} r={2.8} />
        <circle cx="44" cy="21" r="1.4" fill={INK} opacity="0.6" />
      </>
    ),
    seahorse: (
      <>
        <path d="M30 6 C 40 4, 44 12, 38 16 C 34 19, 32 22, 34 27 C 36 33, 30 38, 25 35 C 21 32, 24 28, 27 30 C 29 31, 30 29, 28 26 C 24 20, 24 12, 30 6 Z" fill={body} />
        <path d="M37 9 L48 8 L46 12 L38 12 Z" fill={body} />
        <path d="M28 10 q-6 3 -5 9 q3 -3 5 -4" fill={fin} />
        <path d="M30 5 l-2 -4 l4 2 l1 -3 l2 4" fill={fin} />
        <Eye x={37} y={10} sleepy={sleepy} r={1.9} />
      </>
    ),
    jellyfish: (
      <>
        <g stroke={fin} strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M20 22 q-3 5 0 9 q3 4 0 8" />
          <path d="M27 23 q3 5 0 9 q-3 4 0 7" />
          <path d="M34 23 q-3 5 0 9 q3 4 0 7" />
          <path d="M41 22 q3 5 0 9 q-3 4 0 8" />
        </g>
        <path d="M14 23 C 14 6, 46 6, 46 23 Q 42 21 38 23 Q 34 21 30 23 Q 26 21 22 23 Q 18 21 14 23 Z" fill={body} />
        <Eye x={25} y={17} sleepy={sleepy} r={1.8} />
        <Eye x={35} y={17} sleepy={sleepy} r={1.8} />
      </>
    ),
    turtle: (
      <>
        <ellipse cx="47" cy="19" rx="7" ry="5" fill={fin} />
        <path d="M18 26 L8 33 L20 30 Z M36 26 L44 34 L40 27 Z M20 13 L12 6 L24 11 Z M36 13 L44 7 L40 13 Z" fill={fin} />
        <path d="M14 23 C 14 6, 42 6, 42 23 Z" fill={body} />
        <path d="M14 23 h28" stroke={fin} strokeWidth="2" />
        <path d="M22 12 l6 4 l6 -4 M28 16 v6 M19 18 l3 4 M37 18 l-3 4" stroke={fin} strokeWidth="1.3" fill="none" opacity="0.8" />
        <Eye x={49} y={18} sleepy={sleepy} r={1.6} />
      </>
    ),
  }
  return (
    <svg className="aq-svg" viewBox="0 0 60 40" aria-hidden="true">
      {shapes[kind]}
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
