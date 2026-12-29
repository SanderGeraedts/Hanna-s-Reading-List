import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { longDay } from '#/lib/cottage'
import {
  CURATOR,
  hallLine,
  hallOf,
  hallSlots,
  museumCols,
  museumOpenedOn,
  plaqueLines,
  treasureLabel,
  welcomeLines,
} from '#/lib/museum'
import type { Hall, NightCreature, Treasure } from '#/lib/museum'
import { creatureStill } from './creatures/stillPaths'
import { NightRoom } from './MuseumNightRoom'

/** The welcome card shows once per device: this mark says it has been seen. */
export const MUSEUM_WELCOME_KEY = 'hrl-museum-welcome'

const welcomeSeen = () => {
  try {
    return localStorage.getItem(MUSEUM_WELCOME_KEY) === '1'
  } catch {
    return false
  }
}
const markWelcomeSeen = () => {
  try {
    localStorage.setItem(MUSEUM_WELCOME_KEY, '1')
  } catch {
    /* storage blocked: it shows again next time, which is fine */
  }
}

/** How many treasures stand side by side in a hall, measured as it is laid out. */
function useHallCols(el: RefObject<HTMLElement | null>): number {
  const [cols, setCols] = useState(3)
  useEffect(() => {
    const node = el.current
    if (!node) return
    const measure = () => setCols(museumCols(node.clientWidth || window.innerWidth || 360))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(node)
    return () => watch.disconnect()
  }, [el])
  return cols
}

/**
 * The 🏛️ Village museum's building on the lane (T-0178): drawn beside the plot once she has ten
 * treasures, with its curator, a wise old tortoise, saying hello, and a door to step inside.
 */
export function MuseumTile({ count, hello, snow, onEnter }: { count: number; hello: string; snow: boolean; onEnter: () => void }) {
  return (
    <div className="dash-card vp-tile vp-museum">
      <MuseumArt snow={snow} />
      <p className="village-name">🏛️ The museum</p>
      <div className="mu-hello">
        <TortoiseArt size={48} />
        <p className="small-text">
          <span className="mu-hello-who">{CURATOR.name}:</span> {hello}
        </p>
      </div>
      <button type="button" className="btn primary" onClick={onEnter} aria-label={`Step inside the museum, ${count} treasures`}>
        Step inside
      </button>
    </div>
  )
}

/**
 * Inside the museum (T-0178): the curator's hello, a welcome card the first time on this device,
 * then the Creature hall (statues on plinths) and the Darts hall (trophies in glass cabinets). Each
 * hall grows as it fills and keeps an empty place for the next treasure. A tap (or Enter) on a
 * treasure reads its plaque: its name, the day and how it was earned.
 */
export function Museum({
  treasures,
  hello,
  onBack,
  night,
}: {
  treasures: readonly Treasure[]
  hello: string
  onBack: () => void
  /** the night creatures of her sleep reads for the Night room's glass case (T-0225); without it no Night room */
  night?: readonly NightCreature[]
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const cols = useHallCols(root)
  const [welcome, setWelcome] = useState(() => !welcomeSeen())
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => heading.current?.focus(), [])
  const opened = museumOpenedOn(treasures)
  const closeWelcome = () => {
    markWelcomeSeen()
    setWelcome(false)
  }
  const tap = (id: string) => setOpen(open === id ? null : id)
  const close = (id: string) => {
    setOpen(null)
    ;[...(root.current?.querySelectorAll<HTMLButtonElement>('[data-treasure]') ?? [])].find((b) => b.dataset.treasure === id)?.focus()
  }
  return (
    <div className="museum" ref={root}>
      <button type="button" className="btn page-back" onClick={onBack}>
        ← Back to the village
      </button>
      <header className="challenges-head mu-head">
        <h1 ref={heading} tabIndex={-1}>
          🏛️ Village museum
        </h1>
      </header>
      <p className="mu-sum small-text">
        {treasures.length} treasures{opened ? ` · opened ${longDay(opened)}` : ''}. Tap a treasure to read its plaque.
      </p>
      {welcome ? (
        <section className="dash-card mu-welcome" aria-label="Welcome to the museum">
          <TortoiseArt size={84} />
          <div>
            <p className="mu-welcome-title">Welcome to the village museum!</p>
            {welcomeLines(treasures.length).map((l) => (
              <p key={l} className="small-text">
                {l}
              </p>
            ))}
            <button type="button" className="btn primary" onClick={closeWelcome}>
              Look around
            </button>
          </div>
        </section>
      ) : (
        <div className="dash-card mu-curator">
          <TortoiseArt size={56} />
          <p className="small-text">
            <span className="mu-hello-who">{CURATOR.name}:</span> {hello}
          </p>
        </div>
      )}
      {(['creature', 'darts'] as const).map((hall) => (
        <HallView key={hall} hall={hall} treasures={hallOf(treasures, hall)} cols={cols} open={open} onTap={tap} onClose={close} />
      ))}
      {night && <NightRoom creatures={night} />}
    </div>
  )
}

const HALL_NAME: Record<Hall, string> = { creature: 'Creature hall', darts: 'Darts hall' }
const HALL_EMPTY: Record<Hall, string> = {
  creature: 'A shiny or rare creature you hatch gets a statue here.',
  darts: 'A tournament win, a nine-darter or a year at the top of the Order of Merit gets a cabinet here.',
}

function HallView({
  hall,
  treasures,
  cols,
  open,
  onTap,
  onClose,
}: {
  hall: Hall
  treasures: readonly Treasure[]
  cols: number
  open: string | null
  onTap: (id: string) => void
  onClose: (id: string) => void
}) {
  const slots = hallSlots(treasures.length, cols)
  const opened = treasures.find((t) => t.id === open)
  return (
    <section className={`dash-card mu-hall mu-hall-${hall}`} aria-label={HALL_NAME[hall]}>
      <div className="mu-hall-sign">
        <h2>{HALL_NAME[hall]}</h2>
        <span className="muted small-text">{treasures.length ? hallLine(hall, treasures.length) : HALL_EMPTY[hall]}</span>
      </div>
      <ul className="mu-floor" style={{ '--mu-cols': cols } as CSSProperties}>
        {Array.from({ length: slots }, (_, i) => {
          const t = treasures[i]
          if (!t)
            return (
              <li key={`empty-${i}`} className="mu-spot mu-empty" aria-hidden="true">
                <span className="mu-empty-mark">{hall === 'creature' ? 'A plinth for the next statue' : 'A cabinet for the next trophy'}</span>
              </li>
            )
          return (
            <li key={t.id} className={`mu-spot${open === t.id ? ' open' : ''}${t.shiny ? ' mu-shiny' : ''}`}>
              <button type="button" className="mu-piece" data-treasure={t.id} aria-label={treasureLabel(t)} aria-expanded={open === t.id} onClick={() => onTap(t.id)}>
                {hall === 'creature' ? <Statue t={t} /> : <Cabinet t={t} />}
                <span className="mu-plate">{t.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {opened && <Plaque t={opened} onClose={() => onClose(opened.id)} />}
    </section>
  )
}

/** A creature's statue: its picture standing on a stone plinth (a shiny one sparkles). */
function Statue({ t }: { t: Treasure }) {
  return (
    <span className="mu-statue">
      {t.species && t.stage && <img className="mu-figure" src={creatureStill(t.species, t.stage, t.shiny)} alt="" width={96} height={96} loading="lazy" />}
      {t.shiny && (
        <span className="mu-sparkle" aria-hidden="true">
          ✦
        </span>
      )}
      <span className="mu-plinth" aria-hidden="true" />
    </span>
  )
}

/** A darts trophy in its glass cabinet. */
function Cabinet({ t }: { t: Treasure }) {
  return (
    <span className="mu-cabinet" aria-hidden="true">
      <TrophyArt kind={t.kind} />
      <span className="mu-glare" />
    </span>
  )
}

/** The plaque a tap opens: the name, what it is, the day and how it was earned. */
function Plaque({ t, onClose }: { t: Treasure; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null)
  const p = plaqueLines(t)
  useEffect(() => ref.current?.focus(), [t.id])
  return (
    <section
      ref={ref}
      tabIndex={-1}
      className="mu-plaque"
      aria-label={`Plaque: ${p.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
    >
      <button type="button" className="icon-btn mu-plaque-close" aria-label="Close the plaque" onClick={onClose}>
        ×
      </button>
      <p className="mu-plaque-title">{p.title}</p>
      <p className="small-text mu-plaque-sub">{p.sub}</p>
      <p className="small-text">{p.day}</p>
      <p className="small-text">{p.how}</p>
    </section>
  )
}

// ---- drawings -----------------------------------------------------------------------------------

/** The museum: a little pastel temple with columns, steps and a round window. */
export function MuseumArt({ snow = false }: { snow?: boolean }) {
  return (
    <svg className="mu-building" viewBox="0 0 160 110" role="img" aria-label="The village museum">
      <rect x={18} y={96} width={124} height={8} rx={2} fill="#d9cfc2" />
      <rect x={24} y={90} width={112} height={7} rx={2} fill="#e8dfd3" />
      <rect x={30} y={44} width={100} height={47} fill="#f6efe6" />
      {[38, 60, 92, 114].map((x) => (
        <g key={x}>
          <rect x={x} y={46} width={8} height={44} fill="#fffaf3" />
          <rect x={x - 2} y={44} width={12} height={4} fill="#e8dfd3" />
          <rect x={x - 2} y={87} width={12} height={4} fill="#e8dfd3" />
        </g>
      ))}
      <path d="M72 90 V68 a8 8 0 0 1 16 0 V90 Z" fill="#a98bd0" />
      <circle cx={84} cy={80} r={1.3} fill="#f6efe6" />
      <rect x={26} y={38} width={108} height={7} rx={1.5} fill="#e8dfd3" />
      <path d="M22 38 L80 10 L138 38 Z" fill="#c9b6e8" />
      <path d="M36 35 L80 15 L124 35 Z" fill="#e3d7f5" />
      <circle cx={80} cy={27} r={5.5} fill="#f6efe6" />
      <path d="M77 27.5 a3 2.4 0 0 1 6 0 Z" fill="#8fb48a" />
      {snow && <path d="M20 39 L80 9 L140 39 L134 39 L80 14 L26 39 Z" fill="#ffffff" />}
      <path d="M80 10 V3" stroke="#a98bd0" strokeWidth={1.4} />
      <path d="M80 3 l9 2.5 -9 2.5 Z" fill="#f4a3b5" />
    </svg>
  )
}

/** The curator: a wise old tortoise with round spectacles, in soft felt colours. */
export function TortoiseArt({ size = 64 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <svg className="mu-tortoise" viewBox="0 0 100 80" width={size} height={(size * 80) / 100} role="img" aria-label={`${CURATOR.name}, the tortoise curator`}>
      <defs>
        <clipPath id={`shell-${uid}`}>
          <path d="M14 58 Q16 18 50 16 Q84 18 86 58 Z" />
        </clipPath>
      </defs>
      <ellipse cx={30} cy={66} rx={8} ry={6} fill="#a9c79a" />
      <ellipse cx={70} cy={66} rx={8} ry={6} fill="#a9c79a" />
      <path d="M86 52 Q97 44 96 34 Q95 25 87 26 Q79 28 80 40 Z" fill="#b7d3a8" />
      <path d="M14 58 Q16 18 50 16 Q84 18 86 58 Z" fill="#c9a77e" />
      <g clipPath={`url(#shell-${uid})`} fill="none" stroke="#9c7a56" strokeWidth={1.6}>
        <path d="M38 22 L32 38 L44 50 L56 50 L68 38 L62 22" />
        <path d="M32 38 L16 42 M68 38 L84 42 M44 50 L40 60 M56 50 L60 60" />
      </g>
      <path d="M12 58 H88 Q88 63 82 63 H18 Q12 63 12 58 Z" fill="#e6d3b3" />
      <circle cx={88} cy={34} r={4.6} fill="none" stroke="#5a4a66" strokeWidth={1.3} />
      <circle cx={88} cy={34} r={1.5} fill="#4a3b52" />
      <path d="M83.6 33 L81 31.6" stroke="#5a4a66" strokeWidth={1.2} />
      <path d="M90 42 Q93 43 95 41" fill="none" stroke="#5a4a66" strokeWidth={1.1} strokeLinecap="round" />
      <ellipse cx={84} cy={40} rx={2} ry={1.2} fill="#f4b8c6" />
    </svg>
  )
}

/** A trophy by its kind: a big cup for a tournament, a dart with a gold 9 for a nine-darter, a shield for the Order of Merit. */
export function TrophyArt({ kind }: { kind: Treasure['kind'] }) {
  if (kind === 'nine-darter')
    return (
      <svg className="mu-trophy" viewBox="0 0 60 70">
        <rect x={16} y={58} width={28} height={7} rx={2} fill="#8a6a4a" />
        <path d="M30 56 L30 34" stroke="#b8b0c4" strokeWidth={2} />
        <circle cx={30} cy={24} r={13} fill="#f2c14e" stroke="#c99a2e" strokeWidth={2} />
        <text x={30} y={29.5} textAnchor="middle" fontSize={15} fontWeight={700} fill="#7a5a14">
          9
        </text>
        <path d="M10 48 L40 40" stroke="#6f6a7a" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M40 40 L48 38" stroke="#c0c4cc" strokeWidth={1.4} />
        <path d="M6 44 L12 48 L6 52 Z" fill="#f4a3b5" />
      </svg>
    )
  if (kind === 'merit')
    return (
      <svg className="mu-trophy" viewBox="0 0 60 70">
        <rect x={16} y={58} width={28} height={7} rx={2} fill="#8a6a4a" />
        <path d="M30 8 L48 14 V32 Q48 48 30 56 Q12 48 12 32 V14 Z" fill="#dfe3ea" stroke="#a7aebb" strokeWidth={2} />
        <path d="M30 20 l3.5 7.2 7.9 1.1 -5.7 5.6 1.4 7.9 -7.1 -3.8 -7.1 3.8 1.4 -7.9 -5.7 -5.6 7.9 -1.1 Z" fill="#f2c14e" />
      </svg>
    )
  return (
    <svg className="mu-trophy" viewBox="0 0 60 70">
      <rect x={16} y={60} width={28} height={6} rx={2} fill="#8a6a4a" />
      <rect x={22} y={52} width={16} height={8} rx={1.5} fill="#c99a2e" />
      <path d="M27 44 H33 V52 H27 Z" fill="#e0ad3c" />
      <path d="M14 12 H46 V20 Q46 44 30 44 Q14 44 14 20 Z" fill="#f2c14e" />
      <path d="M14 16 Q4 16 6 26 Q8 33 16 32" fill="none" stroke="#e0ad3c" strokeWidth={3} />
      <path d="M46 16 Q56 16 54 26 Q52 33 44 32" fill="none" stroke="#e0ad3c" strokeWidth={3} />
      <path d="M20 16 Q20 34 28 38" fill="none" stroke="#fff3c4" strokeWidth={2.4} strokeLinecap="round" opacity={0.8} />
    </svg>
  )
}
