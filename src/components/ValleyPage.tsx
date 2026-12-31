import { useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { aquariumTanks } from '#/lib/aquarium'
import { village } from '#/lib/cottage'
import { forestOf } from '#/lib/podcasts/treehouse'
import type { Treehouse } from '#/lib/podcasts/treehouse'
import { shops as shopsOf } from '#/lib/shops'
import { treeGifts, villageGifts } from '#/lib/tree/choiceTree'
import type { Tree } from '#/lib/tree/store'
import { villageLane, villageTreehouse } from '#/lib/villagePage'
import {
  creatureLabel,
  keepScroll,
  keepYear,
  keptScroll,
  keptYear,
  pondLabel,
  stepYear,
  valleyHouses,
  valleyLabel,
  valleyYears,
  wanderSpots,
  wanderers,
} from '#/lib/valley'
import type { ValleyPart } from '#/lib/valley'
import { useKeptDays } from './KeptDaysContext'
import { ROUND } from './Dialog'
import { useAllGoals } from './useYearGoal'
import { Bloom, ChoiceTreeFelt, Creature, DenFelt, FISH, Felt, Fish, Foreground, GardenPlot, House, Knot, Lane, Landscape, MeadowKnots, PondFelt, Tag, ValleyFelt, lifted } from './ValleyArt'
import { WorldAnswerContext } from './useWorldAnswer'
import { useCreatures } from './creatures/CreaturesContext'
import { useReducedMotion } from './creatures/pose'

/** Where a tap on the creature den goes (Hanna, 17 Dec 2026): the full Creatures page, or its first hatch while she has none. */
export type DenTo = 'creatures' | 'hatch'

interface Props {
  books: Book[]
  accountId?: string | null
  treehouse?: Treehouse
  tree?: Tree
  /** for tests: the day the village is worked out for (else today) */
  today?: string
  /** for tests: year → book goal (else her kept goals) */
  goals?: Readonly<Record<number, number>>
  /** the pond, the village, the garden or the Choice tree: that page opens (in the chosen year) */
  onOpen: (part: Exclude<ValleyPart, 'creatures'>) => void
  /** a creature was tapped: the Creatures page on it */
  onVisit: () => void
  /** the creature den was tapped: the Creatures page (with "← Valley" back), or the first hatch */
  onDen: (to: DenTo) => void
}

const W = 900
const H = 600

/** A tappable part of the scene: a button for the keyboard and a screen reader, 44 px at least. */
function Hit({ label, onPress, children, className = '' }: { label: string; onPress: () => void; children: ReactNode; className?: string }) {
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onPress()
    }
  }
  return (
    <g role="button" tabIndex={0} aria-label={label} className={`valley-hit ${className}`} onClick={onPress} onKeyDown={key}>
      {children}
    </g>
  )
}

/** The slots of the village street: a back row and a front row, in the scene's box. */
const SLOTS: ReadonlyArray<readonly [number, number]> = [
  [400, 330],
  [458, 330],
  [516, 330],
  [574, 330],
  [428, 392],
  [490, 392],
  [552, 392],
]

/** The pages' own cut-off for a long name in a label. */
const cut = (s: string, n = 18) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

/**
 * The 🏞️ Valley (Hanna, 15 and 17 Dec 2026, T-0231): one flat felt scene (like the Night page, no
 * 3D) that joins her Village, Aquarium (the pond), Creatures (the den and the creatures wandering),
 * reading Garden and Choice tree. Every part is a button that opens the page it was before. The
 * year switch at the top changes the pond, the garden and the village street together, and is
 * kept (in memory only) while she moves between the valley and its parts. Nothing is saved.
 */
export function ValleyPage({ books, accountId = null, treehouse, tree, today = localDay(), goals: givenGoals, onOpen, onVisit, onDen }: Props) {
  const thisYear = Number(today.slice(0, 4))
  const kept = useAllGoals(accountId)
  const keptDays = useKeptDays()
  const goals = givenGoals ?? kept
  const tanks = useMemo(() => aquariumTanks(books, goals, undefined, keptDays), [books, goals, keptDays])
  const v = useMemo(() => village(books, today), [books, today])
  const forest = useMemo(() => forestOf(villageTreehouse(treehouse, today)), [treehouse, today])
  const given = useMemo(() => treeGifts(tree, books, today), [tree, books, today])
  const shopRow = useMemo(() => shopsOf(books, today, villageGifts(given)), [books, today, given])
  const lane = useMemo(() => villageLane(v, forest, shopRow), [v, forest, shopRow])
  const years = useMemo(() => valleyYears([...tanks.map((t) => t.year), ...lane.flatMap((s) => (s.kind === 'signpost' ? [s.year] : []))], thisYear), [tanks, lane, thisYear])

  const [year, setYear] = useState(() => {
    const k = keptYear()
    return k !== null && years.includes(k) ? k : thisYear
  })
  const shown = years.includes(year) ? year : thisYear
  const go = (by: -1 | 1) => {
    const next = stepYear(years, shown, by)
    setYear(next)
    keepYear(next)
  }
  const tank = tanks.find((t) => t.year === shown)
  const fish = tank?.fish.length ?? 0
  // a part opens on the year she is looking at, and the switch is kept while she is there
  const open = (part: Exclude<ValleyPart, 'creatures'>) => {
    keepYear(shown)
    onOpen(part)
  }
  const houses = useMemo(() => valleyHouses(lane, shown), [lane, shown])

  const { c, setCurrent } = useCreatures(books)
  const reduce = useReducedMotion()
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden)
  useEffect(() => {
    const on = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  const still = reduce || hidden
  const out = useMemo(() => wanderers(c.pets, c.pet?.id), [c.pets, c.pet?.id])

  // something small to see in one of its parts (T-0295): the gold dot of the tabs, on that part's name
  const { waiting } = useContext(WorldAnswerContext)
  const small = (part: ValleyPart) => (waiting === part ? ', something small to see' : '')

  const felt = `valley-felt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  // opens centred on the village, or where she left it; a dot under the scene says which part is in view
  const scroller = useRef<HTMLDivElement>(null)
  const [dot, setDot] = useState(1)
  const near = (el: HTMLElement) => {
    const max = el.scrollWidth - el.clientWidth
    if (max <= 0) return 1
    const r = el.scrollLeft / max
    return r < 0.25 ? 0 : r > 0.75 ? 2 : 1
  }
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const left = keptScroll()
    el.scrollLeft = left >= 0 ? left : Math.max(0, (520 / W) * el.scrollWidth - el.clientWidth / 2)
    setDot(near(el))
    return () => keepScroll(el.scrollLeft)
  }, [])

  const pondName = fish === 0 ? `Pond, ${shown}, nothing yet` : pondLabel(shown, fish)
  const blooms = Math.min(12, tank?.fish.length ?? 0)

  return (
    <div className="dashboard valley-page">
      <header className="challenges-head">
        <h1>🏞️ Valley</h1>
        <div className="calendar-nav" role="group" aria-label="Year">
          <button type="button" className={ROUND} aria-label="Earlier year" disabled={shown === years[0]} onClick={() => go(-1)}>
            ‹
          </button>
          <span className="challenges-year">{shown}</span>
          <span className="visually-hidden" aria-live="polite">
            {valleyLabel(shown)}
          </span>
          <button type="button" className={ROUND} aria-label="Later year" disabled={shown === years[years.length - 1]} onClick={() => go(1)}>
            ›
          </button>
        </div>
      </header>
      <div className="valley-scroll" ref={scroller} onScroll={(e) => setDot(near(e.currentTarget))}>
        <svg className="valley-scene" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={valleyLabel(shown)} data-year={shown}>
          <defs>
            <ValleyFelt id={felt} />
            <linearGradient id={`${felt}-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#cfd7cd" />
              <stop offset="0.55" stopColor="#e4dfcd" />
              <stop offset="1" stopColor="#efe3cc" />
            </linearGradient>
          </defs>
          <Landscape f={felt} sky={`${felt}-sky`} />
          <MeadowKnots />
          <Lane f={felt} />
          <Foreground f={felt} />

          {/* the pond: this year's tank */}
          <Hit label={pondName + small('aquarium')} onPress={() => open('aquarium')} className="valley-pond">
            <PondFelt f={felt} quiet={fish > 0} />
            {fish === 0 ? (
              <>
                <ellipse cx="156" cy="466" rx="26" ry="9" fill="none" stroke="#f6efe1" strokeWidth="1.6" strokeDasharray="4 3" className="valley-ripple" />
                <ellipse cx="156" cy="466" rx="48" ry="17" fill="none" stroke="#f6efe1" strokeWidth="1.4" strokeDasharray="5 4" opacity=".6" className="valley-ripple" />
              </>
            ) : (
              <Felt f={felt}>
                {Array.from({ length: Math.min(8, fish) }, (_, i) => (
                  <g key={i} transform={`translate(${96 + (i % 4) * 34} ${452 + Math.floor(i / 4) * 28})`}>
                    <g className={still ? 'valley-fish still' : 'valley-fish'} style={{ animationDelay: `${-i * 1.7}s` }}>
                      <Fish colour={FISH[i % FISH.length]} />
                    </g>
                  </g>
                ))}
              </Felt>
            )}
            <rect x="30" y="400" width="260" height="140" fill="transparent" />
            <Tag x={160} y={556} text={fish === 0 ? `Nothing yet in ${shown}` : 'Pond'} dot={waiting === 'aquarium'} />
          </Hit>

          {/* the village: this year's street, the back row and the front row each a felt layer */}
          <Hit label={`Village, ${shown}, ${houses.length} ${houses.length === 1 ? 'building' : 'buildings'}${small('village')}`} onPress={() => open('village')} className="valley-village">
            <Felt f={felt}>
              {houses.slice(0, 4).map((h, i) => (
                <House key={h.key} stop={h} x={SLOTS[i][0]} y={SLOTS[i][1]} smoke={i === 0 || i === 2} />
              ))}
            </Felt>
            {houses.length > 4 && (
              <Felt f={lifted(felt)}>
                {houses.slice(4).map((h, i) => (
                  <House key={h.key} stop={h} x={SLOTS[i + 4][0]} y={SLOTS[i + 4][1]} />
                ))}
              </Felt>
            )}
            <rect x="398" y="285" width="252" height="170" fill="transparent" />
            <Tag x={505} y={452} text="Village" dot={waiting === 'village'} />
          </Hit>

          {/* the garden plot, with its stepping stones to the lane */}
          <Hit label={`Valley garden, ${shown}${blooms ? `, ${blooms} ${blooms === 1 ? 'plant' : 'plants'}` : ', bare soil'}`} onPress={() => open('garden')} className="valley-garden">
            <Felt f={lifted(felt)}>
              <GardenPlot />
            </Felt>
            <Felt f={felt}>
              {Array.from({ length: blooms }, (_, i) => {
                const x = 692 + (i % 6) * 32
                const y = 436 + Math.floor(i / 6) * 46
                return (
                  <g key={i} transform={`translate(${x} ${y})`} className="valley-bloom">
                    <Bloom colour={FISH[i % FISH.length]} />
                  </g>
                )
              })}
              {blooms === 0 && [0, 1, 2].map((k) => <Knot key={k} x={720 + k * 50} y={478 + (k % 2) * 4} colour="#b39878" r={2.4} />)}
            </Felt>
            <Tag x={770} y={556} text="Valley garden" />
          </Hit>

          {/* the Choice tree on the right hill */}
          <Hit label="Choice tree" onPress={() => open('tree')} className="valley-tree">
            <Felt f={lifted(felt)}>
              <ChoiceTreeFelt />
            </Felt>
            <rect x="796" y="180" width="92" height="132" fill="transparent" />
            <Tag x={842} y={330} text="Choice tree" />
          </Hit>

          {/* the creature den, beside the lane */}
          <Hit label={out.length === 0 ? 'Creature den, hatch your first creature' : 'Creature den, open your creatures'} onPress={() => onDen(out.length === 0 ? 'hatch' : 'creatures')} className="valley-den">
            <Felt f={lifted(felt)}>
              <DenFelt empty={out.length === 0} />
            </Felt>
            <rect x="290" y="346" width="106" height="132" fill="transparent" />
            <Tag x={342} y={386} text="Creature den" />
            {out.length === 0 && <Tag x={342} y={360} text="Hatch your first creature" className="valley-sign" />}
          </Hit>


          {/* her creatures, last: in a fixed order for the keyboard, however they wander */}
          {out.map((p, i) => (
            <g key={p.id}>
              <Hit
                label={creatureLabel(cut(p.name))}
                onPress={() => {
                  setCurrent(p.id)
                  onVisit()
                }}
              >
                <Creature pet={p} still={still} spot={wanderSpots(i, out.length)} i={i} f={lifted(felt)} />
                <circle cx={wanderSpots(i, out.length).x} cy={wanderSpots(i, out.length).y - 6} r="24" fill="transparent" />
              </Hit>
            </g>
          ))}
          {/* a stitched edge round the whole felt picture */}
          <rect x="7" y="7" width="886" height="586" rx="14" fill="none" stroke="#f6efe1" strokeWidth="2" strokeDasharray="7 6" opacity=".75" pointerEvents="none" />
        </svg>
      </div>
      <div className="valley-dots" aria-hidden="true">
        {['Pond', 'Village', 'Garden'].map((n, i) => (
          <span key={n} className={i === dot ? 'valley-dot on' : 'valley-dot'} />
        ))}
      </div>
    </div>
  )
}
