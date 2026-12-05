import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { LAT_TOP } from '#/lib/worldPath'
import { BOOKS_LETTER, FIXED_ROUTES, KM_PER_COUNTRY, ROUTE_BADGES, routeLength, routeName, routeOf } from '#/lib/dog/routes'
import type { Route } from '#/lib/dog/routes'
import { TOYS, tenthsKm, toyName, wholeKm } from '#/lib/dog/walks'
import type { Postcard } from '#/lib/dog/walks'
import { TRICK_NAMES, WALK_TRICKS } from '#/lib/dog/friendship'
import { confetti } from '../Confetti'
import { loadWorld } from '../PictureBlocks'
import type { CountryShape } from '../PictureBlocks'
import type { DogApi } from './DogContext'
import { DogPortrait } from './DogPortrait'

/**
 * Her walks in "<name> and you" (T-0155 Design §1, §2, §4): the route picker (no default), the
 * walk on the world map, a new postcard shown once, the finish party, and the album. Everything
 * here is worked out from her books and the dog key (D-0123); only a pick is saved.
 */

export const PASTEL: Record<Route['pastel'], string> = {
  blue: 'var(--pastel-blue)',
  butter: 'var(--pastel-butter)',
  mint: 'var(--pastel-mint)',
  pink: 'var(--pastel-pink)',
}

const reducedMotion = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ---- map geometry --------------------------------------------------------------------------------

type Pt = [number, number]
const project = (lat: number, lon: number): Pt => [lon + 180, LAT_TOP - lat]

/** The point at `km` along the route, between its towns. */
function pointAt(route: Route, km: number, pts: Pt[]): Pt {
  const towns = route.towns
  if (km <= 0) return pts[0]
  for (let i = 1; i < towns.length; i++) {
    if (km <= towns[i].km) {
      const t = (km - towns[i - 1].km) / Math.max(1e-6, towns[i].km - towns[i - 1].km)
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]
    }
  }
  return pts[pts.length - 1]
}

/** A tiny lilac sketch of a route's line, for its card. */
function RouteSketch({ route }: { route: Route }) {
  const pts = route.towns.map((t) => project(t.lat, t.lon))
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const s = Math.max(x1 - x0, y1 - y0) || 1
  const fit = (p: Pt): Pt => [4 + ((p[0] - x0) / s) * 32 + (32 - ((x1 - x0) / s) * 32) / 2, 4 + ((p[1] - y0) / s) * 32 + (32 - ((y1 - y0) / s) * 32) / 2]
  return (
    <svg className="walk-sketch" width="40" height="40" viewBox="0 0 40 40" aria-hidden focusable="false">
      <polyline points={pts.map(fit).map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--pastel-lilac)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={fit(pts[0])[0]} cy={fit(pts[0])[1]} r="2.2" fill="var(--pastel-lilac)" />
    </svg>
  )
}

// ---- the picker ----------------------------------------------------------------------------------

function Picker({ dog, next }: { dog: DogApi; next: boolean }) {
  const [chosen, setChosen] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  const walked = new Set(dog.dog.f ?? '')
  const n = dog.walk.bookCountries
  const cards = [
    ...FIXED_ROUTES.map((r) => ({ letter: r.letter, name: r.name, km: `${routeLength(r)} km`, line: r.line, route: r as Route | undefined, muted: false })),
    {
      letter: BOOKS_LETTER,
      name: "Past your books' countries",
      km: n ? `about ${n * KM_PER_COUNTRY} km` : '',
      line: n ? `From home through the ${n} ${n === 1 ? 'country' : 'countries'} your books are set in` : 'Add where a book is set to walk this one.',
      route: routeOf(BOOKS_LETTER, dog.dog.b),
      muted: n === 0,
    },
  ]
  return (
    <div className="walk-picker">
      <h3 className="walk-title">{next ? 'Where next?' : 'Where shall we walk?'}</h3>
      <div className="walk-cards">
        {cards.map((c) => (
          <button
            key={c.letter}
            type="button"
            className={`walk-card${chosen === c.letter ? ' chosen' : ''}${c.muted ? ' muted' : ''}`}
            aria-pressed={chosen === c.letter}
            disabled={c.muted}
            onClick={() => setChosen(c.letter)}
          >
            {c.route ? <RouteSketch route={c.route} /> : <span className="walk-sketch walk-sketch-globe" aria-hidden>🌍</span>}
            <span className="walk-card-text">
              <strong>{c.name}</strong>
              {c.km && <span className="small-text">{c.km}</span>}
              <span className="muted small-text">{c.line}</span>
              {walked.has(c.letter) && <span className="small-text walk-done">Walked ✓</span>}
            </span>
          </button>
        ))}
      </div>
      <div className="dashboard-bar-actions">
        <button
          type="button"
          className="btn small primary"
          disabled={!chosen}
          onClick={() => {
            if (!chosen) return
            if (dog.walk.pick(chosen)) scrollToWalk = true
            else setSaid("You're offline: try again in a moment.")
          }}
        >
          Start this walk
        </button>
      </div>
      {said && (
        <p className="small-text" aria-live="polite">
          {said}
        </p>
      )}
    </div>
  )
}

// ---- the map -------------------------------------------------------------------------------------

let shapesCache: CountryShape[] | null = null

type Box = [number, number, number, number]
const overlaps = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

/**
 * Where the town names go (T-0155 review): for each town in order of importance (start, finish,
 * next), the first of above or below its dot that covers neither the marker nor a name already
 * placed. The start and the finish always get one; the next town only when there is room.
 * Returns town index → the text's baseline y, in map units (`px`: one screen pixel).
 */
export function placeLabels(names: string[], pts: Pt[], order: number[], marker: Pt, px: number): Map<number, number> {
  const out = new Map<number, number>()
  const taken: Box[] = [[marker[0] - px * 13, marker[1] - px * 13, marker[0] + px * 13, marker[1] + px * 13]]
  for (const [k, i] of order.entries()) {
    if (out.has(i) || !pts[i]) continue
    const half = (names[i].length * 6.2 * px) / 2
    const [x, y] = pts[i]
    const tries = [y - px * 8, y + px * 18, y - px * 22, y + px * 30]
    const box = (base: number): Box => [x - half, base - px * 11, x + half, base + px * 2]
    const fit = tries.find((b) => !taken.some((t) => overlaps(t, box(b))))
    const must = k < 2
    if (fit === undefined && !must) continue
    const base = fit ?? tries.at(-1)!
    out.set(i, base)
    taken.push(box(base))
  }
  return out
}

/** About 900 km of longitude at a latitude, in degrees: the map's closest zoom. */
export const MIN_KM_ACROSS = 900
export const minDegreesAcross = (lat: number) => MIN_KM_ACROSS / (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)))

/** "Start this walk" was pressed: the walk section scrolls into view once it shows (T-0155 review). */
let scrollToWalk = false

export function RouteMap({
  route,
  walked,
  reached,
  colours,
  nextIndex,
  onPostcard,
  blocked = false,
}: {
  route: Route
  /** tenths of a km */
  walked: number
  reached: number
  colours: readonly string[]
  nextIndex: number
  onPostcard?: (town: string) => void
  /** for tests: the country shapes can't load */
  blocked?: boolean
}) {
  const [shapes, setShapes] = useState<CountryShape[] | null>(shapesCache)
  const [failed, setFailed] = useState(blocked)
  const [label, setLabel] = useState<number | null>(null)
  useEffect(() => {
    if (blocked || shapesCache) return
    let live = true
    loadWorld()
      .then((s) => {
        shapesCache = s
        if (live) setShapes(s)
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [blocked])
  const towns = route.towns
  const km = walked / 10
  const geo = useMemo(() => towns.map((t) => project(t.lat, t.lon)), [towns])
  // the fallback: a straight line, towns by their kilometres
  const flat = useMemo(() => towns.map((t): Pt => [10 + (t.km / Math.max(1, routeLength(route))) * 320, 100]), [towns, route])
  const straight = failed || !shapes
  const pts = straight ? flat : geo
  const view = useMemo(() => {
    if (straight) return { x: 0, y: 40, w: 340, h: 120 }
    const xs = geo.map((p) => p[0])
    const ys = geo.map((p) => p[1])
    let x0 = Math.min(...xs)
    let x1 = Math.max(...xs)
    let y0 = Math.min(...ys)
    let y1 = Math.max(...ys)
    const pad = Math.max(0.6, Math.max(x1 - x0, y1 - y0) * 0.18)
    x0 -= pad
    x1 += pad
    y0 -= pad
    y1 += pad
    // never closer than about 900 km across (the world's shapes are too coarse below that, and
    // Great Britain, the Low Countries or northern Spain stay recognisable: T-0155 review)
    const minW = minDegreesAcross(LAT_TOP - (y0 + y1) / 2)
    if (x1 - x0 < minW) {
      const grow = (minW - (x1 - x0)) / 2
      x0 -= grow
      x1 += grow
    }
    // about 1.7 wide for each 1 high, like the box it sits in
    const aspect = 1.7
    let w = x1 - x0
    let h = y1 - y0
    if (w / h < aspect) {
      const nw = h * aspect
      x0 -= (nw - w) / 2
      w = nw
    } else {
      const nh = w / aspect
      y0 -= (nh - h) / 2
      h = nh
    }
    return { x: x0, y: y0, w, h }
  }, [straight, geo])
  const px = view.w / 340 // one screen pixel, about, in map units
  const at = pointAt(route, km, pts)
  const walkedPts = [...pts.slice(0, reached + 1), at]
  const restPts = [at, ...pts.slice(reached + 1)]
  // the start, the finish and the next town carry their names; a name never sits under the marker
  // or on another name: it goes above or below its dot, and the next town's name is left out when
  // there is no room for it (the route is small at the map's closest zoom)
  const labels = useMemo(
    () => placeLabels(towns.map((t) => t.name), pts, [0, towns.length - 1, nextIndex], at, px),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [towns, pts, nextIndex, at[0], at[1], px],
  )
  const dotKey = (e: ReactKeyboardEvent, i: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setLabel(label === i ? null : i)
    }
  }
  const sel = label !== null ? towns[label] : null
  return (
    <div className="walk-map-wrap">
      <svg
        className="walk-map"
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label={`Map of the ${route.name}: ${wholeKm(walked)} of ${routeLength(route)} km walked`}
      >
        {!straight &&
          shapes!.map((s) => <path key={s.name} d={s.d} className="walk-land" vectorEffect="non-scaling-stroke" />)}
        <polyline points={restPts.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--pastel-lilac)" strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <polyline points={walkedPts.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--pastel-lilac)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {towns.map((t, i) => (
          <g
            key={t.name}
            className="walk-town"
            role="button"
            tabIndex={0}
            aria-label={`${t.name} · km ${t.km}${i <= reached && i > 0 ? ', postcard' : ''}`}
            onClick={() => setLabel(label === i ? null : i)}
            onKeyDown={(e) => dotKey(e, i)}
          >
            {/* a bigger, invisible target round each dot */}
            <circle cx={pts[i][0]} cy={pts[i][1]} r={px * 10} fill="transparent" />
            <circle
              cx={pts[i][0]}
              cy={pts[i][1]}
              r={px * 3.5}
              fill={i <= reached ? 'var(--pastel-lilac)' : 'var(--text)'}
              stroke="var(--pastel-lilac)"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
            {labels.has(i) && (
              <text x={pts[i][0]} y={labels.get(i)} fontSize={px * 11} textAnchor="middle" className="walk-town-name">
                {t.name}
              </text>
            )}
          </g>
        ))}
        <g className="walk-marker" transform={`translate(${at[0] - px * 12} ${at[1] - px * 12})`} aria-hidden>
          <circle cx={px * 12} cy={px * 12} r={px * 12} fill="var(--surface-solid)" stroke="var(--pastel-lilac)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          <svg x={px * 2} y={px * 2} width={px * 20} height={px * 20} viewBox="0 0 64 64" overflow="visible">
            <DogPortrait colours={colours} size={64} />
          </svg>
        </g>
      </svg>
      {sel && (
        <p className="small-text walk-map-label" aria-live="polite">
          {sel.name} · km {sel.km}
          {label! > 0 && label! <= reached && onPostcard && (
            <>
              {' '}
              <button type="button" className="link-btn small-text" onClick={() => onPostcard(sel.name)}>
                Postcard ›
              </button>
            </>
          )}
        </p>
      )}
    </div>
  )
}

// ---- postcards -----------------------------------------------------------------------------------

const EMBLEM: Record<string, string> = { c: '⚓', s: '🐚', h: '🦌', b: '📖' }

/** A postcard drawn by the app (Design §2): a pastel scene, the town's name large, her dog in front, a stamp. */
export function PostcardArt({ card, colours, big = false }: { card: Postcard; colours: readonly string[]; big?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const long = card.town.length > 16
  return (
    <svg className={`postcard${big ? ' big' : ''}`} viewBox="0 0 300 200" role="img" aria-label={`Postcard from ${card.town}`}>
      <defs>
        <linearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf8ef" />
          <stop offset="1" stopColor={card.letter === 'h' ? '#e9e1f7' : card.letter === 's' ? '#fbe9cf' : card.letter === 'b' ? '#fbe3ee' : '#e3eefb'} />
        </linearGradient>
      </defs>
      <rect width="300" height="200" rx="10" fill={`url(#sky${id})`} />
      {card.letter === 'c' && (
        <>
          <rect x="0" y="120" width="300" height="80" fill="#a8cbf2" />
          <path d="M0 132 C40 124 80 140 120 130 C160 120 200 138 240 128 C270 122 290 130 300 128 L300 200 L0 200 Z" fill="#c7ddf6" />
          <path d="M150 150 C190 118 250 112 300 118 L300 200 L120 200 Z" fill="#f2dc8e" />
          <rect x="246" y="56" width="14" height="66" fill="#fdf8ef" stroke="#e8a0b4" strokeWidth="2" />
          <rect x="246" y="70" width="14" height="10" fill="#e8a0b4" />
          <rect x="246" y="94" width="14" height="10" fill="#e8a0b4" />
          <path d="M242 56 L264 56 L253 44 Z" fill="#c8b1ee" />
        </>
      )}
      {card.letter === 's' && (
        <>
          <path d="M0 140 C60 96 120 120 170 100 C220 82 260 110 300 96 L300 200 L0 200 Z" fill="#f2dc8e" />
          <path d="M0 165 C70 140 140 160 210 140 C250 130 280 140 300 136 L300 200 L0 200 Z" fill="#f7c09c" />
          <path d="M250 150 L270 140 L250 130 L256 140 Z" fill="#e2b53c" />
          <g transform="translate(232 70)">
            <path d="M0 22 C-4 6 4 -2 12 -2 C20 -2 28 6 24 22 Z" fill="#fbe9cf" stroke="#e2b53c" strokeWidth="1.5" />
            {[3, 8, 13, 18].map((x) => (
              <line key={x} x1={12} y1={20} x2={x + 1} y2={2} stroke="#e2b53c" strokeWidth="1" />
            ))}
          </g>
        </>
      )}
      {card.letter === 'h' && (
        <>
          <path d="M0 120 L60 70 L110 112 L170 60 L240 116 L300 80 L300 200 L0 200 Z" fill="#c8b1ee" />
          <rect x="0" y="130" width="300" height="30" fill="#a8cbf2" opacity="0.8" />
          <path d="M0 160 C80 148 160 168 300 152 L300 200 L0 200 Z" fill="#a6dfc4" />
          {[30, 48, 260, 278].map((x) => (
            <circle key={x} cx={x} cy={170} r={4} fill="#c8b1ee" />
          ))}
        </>
      )}
      {card.letter === 'b' && (
        <>
          <path d="M0 150 C80 138 200 160 300 146 L300 200 L0 200 Z" fill="#f4b6cf" />
          <g transform="translate(222 60)">
            <path d="M0 10 C14 4 26 4 34 10 L34 46 C26 40 14 40 0 46 Z" fill="#fdf8ef" stroke="#e8a0b4" strokeWidth="2" />
            <path d="M34 10 C42 4 54 4 68 10 L68 46 C54 40 42 40 34 46 Z" fill="#fdf8ef" stroke="#e8a0b4" strokeWidth="2" />
          </g>
        </>
      )}
      <text x="18" y={long ? 46 : 52} className="postcard-town" fontSize={long ? 20 : 30} fill="#2d2038">
        {card.town}
      </text>
      <text x="18" y={long ? 66 : 72} fontSize="11" fill="#5b4a66">
        Greetings from the {card.route}
      </text>
      <g transform="translate(26 104)">
        <DogPortrait colours={colours} size={88} />
      </g>
      {/* the stamp with the route's emblem, and a postmark */}
      <g transform="translate(250 10)">
        <rect width="40" height="46" rx="3" fill="#fdf8ef" stroke={card.letter === 'b' ? '#e8a0b4' : '#c8b1ee'} strokeWidth="2" strokeDasharray="3 2" />
        <text x="20" y="31" fontSize="20" textAnchor="middle">
          {EMBLEM[card.letter] ?? '✉️'}
        </text>
      </g>
      <circle cx="238" cy="44" r="16" fill="none" stroke="#9b86b8" strokeWidth="1.2" opacity="0.7" />
      <text x="238" y="47" fontSize="7" textAnchor="middle" fill="#9b86b8" opacity="0.9">
        {card.index}. stop
      </text>
    </svg>
  )
}

/** The big postcard view: a dialog with ← → and ×, focus inside, Esc closes. */
export function PostcardDialog({ cards, start, colours, onClose }: { cards: Postcard[]; start: number; colours: readonly string[]; onClose: () => void }) {
  const [i, setI] = useState(start)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])
  const card = cards[i]
  if (!card) return null
  const onKey = (e: ReactKeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
    } else if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1))
    else if (e.key === 'ArrowRight') setI((x) => Math.min(cards.length - 1, x + 1))
  }
  return (
    <div className="postcard-dialog" role="dialog" aria-label={`Postcard from ${card.town}`} tabIndex={-1} ref={ref} onKeyDown={onKey}>
      <PostcardArt card={card} colours={colours} big />
      <div className="postcard-dialog-bar">
        <button type="button" className="btn icon small" aria-label="Previous postcard" disabled={i === 0} onClick={() => setI(i - 1)}>
          ←
        </button>
        <span className="small-text muted">
          {i + 1} of {cards.length}
        </span>
        <button type="button" className="btn icon small" aria-label="Next postcard" disabled={i >= cards.length - 1} onClick={() => setI(i + 1)}>
          →
        </button>
        <button type="button" className="btn icon small" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
    </div>
  )
}

/** The album (Design §2): grouped by route in the order reached, each route's badge once finished. */
export function PostcardAlbum({ dog, open, setOpen }: { dog: DogApi; open: string | null; setOpen: (id: string | null) => void }) {
  const cards = dog.walk.postcards
  const finished = new Set(dog.dog.f ?? '')
  const groups: Array<{ letter: string; cards: Postcard[] }> = []
  for (const c of cards) {
    const g = groups.find((x) => x.letter === c.letter)
    if (g) g.cards.push(c)
    else groups.push({ letter: c.letter, cards: [c] })
  }
  const at = open ? cards.findIndex((c) => c.id === open) : -1
  return (
    <div className="room-row" role="group" aria-label="Postcards">
      <span className="muted small-text">Postcards</span>
      {cards.length === 0 ? (
        <p className="muted small-text">Every town you reach sends a postcard.</p>
      ) : (
        groups.map((g) => {
          const badge = ROUTE_BADGES.find(([l]) => l === g.letter)?.[1]
          return (
            <div key={g.letter} className="album-group">
              <h4 className="small-text album-route">
                {routeName(g.letter)}
                {finished.has(g.letter) && badge && (
                  <span className="album-badge">
                    {' '}
                    {badge.icon} {badge.name}
                  </span>
                )}
              </h4>
              <div className="album-cards">
                {g.cards.map((c) => (
                  <button key={c.id} type="button" className="album-card" aria-label={`Postcard from ${c.town}`} onClick={() => setOpen(c.id)}>
                    <PostcardArt card={c} colours={dog.colours} />
                  </button>
                ))}
              </div>
            </div>
          )
        })
      )}
      {at >= 0 && <PostcardDialog cards={cards} start={at} colours={dog.colours} onClose={() => setOpen(null)} />}
    </div>
  )
}

// ---- the finish party ----------------------------------------------------------------------------

function FinishParty({ dog, letter }: { dog: DogApi; letter: string }) {
  const badge = ROUTE_BADGES.find(([l]) => l === letter)?.[1]
  const trick = WALK_TRICKS[Math.min(WALK_TRICKS.length, dog.dog.f?.length ?? 1) - 1]
  useEffect(() => {
    if (!reducedMotion()) confetti()
    dog.play({ kind: 'trick', trick: reducedMotion() ? 'headTilt' : 'dance' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="walk-party" role="status">
      <p className="walk-party-head">
        <strong>You walked the whole {routeName(letter)} together! 🎉</strong>
      </p>
      {badge && (
        <p className="walk-badge-chip small-text">
          {badge.icon} {badge.name}
        </p>
      )}
      {(dog.dog.f?.length ?? 0) <= WALK_TRICKS.length && trick && <p className="small-text">She learned {TRICK_NAMES[trick]}.</p>}
      <p className="small-text">She wears her new scarf today.</p>
      <div className="dashboard-bar-actions">
        <button type="button" className="btn small primary" onClick={dog.walk.seeFinish}>
          Where next?
        </button>
      </div>
    </div>
  )
}

// ---- the section ---------------------------------------------------------------------------------

/** Walks in her panel: the party, the picker, or the walk with its newest postcard. */
export function WalksSection({ dog, onOpenCard }: { dog: DogApi; onOpenCard: (id: string) => void }) {
  const { view, unseen, finishPending, todayToy } = dog.walk
  const newest = unseen.at(-1)
  const ref = useRef<HTMLDivElement>(null)
  // after Start the section moves below Tricks: bring "Off we go!" and the map into view
  useEffect(() => {
    if (!view || !scrollToWalk) return
    scrollToWalk = false
    ref.current?.scrollIntoView?.({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [view])
  // a new postcard (the envelope in the room, or the dashboard line): bring it into view, also on a phone
  const cardRef = useRef<HTMLDivElement>(null)
  const newestKey = newest ? `${newest.town}-${unseen.length}` : null
  useEffect(() => {
    if (!newestKey) return
    cardRef.current?.scrollIntoView?.({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [newestKey])
  return (
    <div ref={ref} className="room-row walks" role="group" aria-label="Walks">
      <span className="muted small-text">Walks</span>
      {finishPending ? (
        <FinishParty dog={dog} letter={finishPending} />
      ) : !view ? (
        <Picker dog={dog} next={!!dog.dog.f} />
      ) : (
        <>
          {newest && (
            <div ref={cardRef} className="walk-new-card">
              <p className="small-text">
                <strong>A postcard from {newest.town}!</strong>
              </p>
              <PostcardArt card={newest} colours={dog.colours} />
              <div className="dashboard-bar-actions">
                {unseen.length > 1 && <span className="muted small-text">+{unseen.length - 1} more in your album</span>}
                <button type="button" className="btn small" onClick={() => dog.walk.seePostcards()}>
                  Put in album
                </button>
              </div>
            </div>
          )}
          {dog.walk.startedToday && view.walked === view.today && (
            <p className="small-text walk-off">
              Off we go! First stop: {view.route.towns[1]?.name}, {view.route.towns[1]?.km} km.
            </p>
          )}
          <RouteMap
            route={view.route}
            walked={view.walked}
            reached={view.reached}
            colours={dog.colours}
            nextIndex={Math.min(view.route.towns.length - 1, view.reached + 1)}
            onPostcard={(town) => onOpenCard(`${view.route.letter}:${town}`)}
          />
          <p className="walk-km">
            <strong>
              {wholeKm(view.walked)} of {wholeKm(view.total)} km
            </strong>
          </p>
          <span className="dog-bar-track walk-bar" aria-hidden>
            <span style={{ width: `${Math.round((view.walked / view.total) * 100)}%` }} />
          </span>
          <p className="small-text">
            Next: {view.next.name} in {Math.ceil(view.nextIn / 10)} km
          </p>
          <p className="muted small-text">
            {view.today > 0
              ? dog.muddy
                ? `Today: +${tenthsKm(view.today)} km in the rain. Muddy paws!`
                : `Today: +${tenthsKm(view.today)} km so far`
              : "Today's walk starts with your first pages"}
          </p>
          {todayToy && <p className="small-text">She found a {toyName(todayToy)} on the walk!</p>}
        </>
      )}
    </div>
  )
}

/** "Her toys": the two starters and every toy found on walks, as small dots in their pastel. */
export function HerToys({ found }: { found: string }) {
  const toys = [...new Set(found)].map((l) => TOYS.find((t) => t.letter === l)).filter((t): t is (typeof TOYS)[number] => !!t)
  return (
    <div className="dog-toys">
      <span className="muted small-text">Her toys</span>
      <span className="small-text">
        <span className="toy-dot" style={{ background: 'var(--pastel-mint)' }} aria-hidden /> tennis ball
        <span className="toy-dot" style={{ background: 'var(--pastel-lilac)' }} aria-hidden /> rope
        {toys.map((t) => (
          <span key={t.letter}>
            <span className="toy-dot" style={{ background: t.colour }} aria-hidden /> {t.name}
          </span>
        ))}
      </span>
    </div>
  )
}
