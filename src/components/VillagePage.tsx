import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, RefObject } from 'react'
import { ROUND } from './Dialog'
import { PageBack } from './PageBack'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { Pet } from '#/lib/creatures/creature'
import type { Season } from '#/lib/garden/seasons'
import { longDay, village } from '#/lib/cottage'
import { villagerOf } from '#/lib/surprise'
import { keepsakeLine, keepsakes as keepsakesOf, tasteLine, villagersOf } from '#/lib/villagers'
import type { Keepsake } from '#/lib/villagers'
import type { Suggested, VillageRecord } from '#/lib/villageStore'
import { forestOf, treeLine } from '#/lib/podcasts/treehouse'
import type { Treehouse } from '#/lib/podcasts/treehouse'
import type { Podcast } from '#/lib/podcasts/store'
import {
  GROUND,
  SCENE_COLOURS,
  dayPart,
  helloLine,
  isDecember,
  laneCols,
  laneRows,
  newestTreehousePodcasts,
  stopName,
  treehouseBuiltLine,
  villageClock,
  villageSeason,
  villageLane,
  villagePreviewOf,
  villageTreehouse,
  windowsLit,
} from '#/lib/villagePage'
import type { DayPart, LaneStop } from '#/lib/villagePage'
import { useCreatures } from './creatures/CreaturesContext'
import { CottagePlot } from './CottagePlot'
import { MiniCottage } from './CottageArt'
import { MiniBuilding } from './BuildingArt'
import { MiniTreehouse, TreehouseArt } from './podcasts/TreehouseArt'
import { VillagerArt } from './VillagerArt'
import { WavingVillager } from './toys/WavingVillager'
import { cottageResident } from './VillageAlbum'
import { FestivalPanel } from './FestivalScene'
import { festivalOn, festivalReadDays, previewFestivalDays, readDays, stagesUp, stallsOf } from '#/lib/festivals'
import { SuggestionBubble, VillagerWelcome, useTodaysSuggestion } from './VillageSuggestion'
import { openAlbum } from './albums/openAlbum'
import { Museum, MuseumTile } from './MuseumPage'
import { curatorHello, museumOpen, museumTreasures, nightCase, previewTreasures } from '#/lib/museum'
import { sleepReadIds } from '#/lib/sleepSeries'
import type { MuseumDarts } from '#/lib/museum'
import { readShopSeen, shopInfo, shopNextLine, shopPop, shopkeeperOf, shops as shopsOf, writeShopSeen } from '#/lib/shops'
import type { Shop, ShopPop, Shops } from '#/lib/shops'
import { treeGifts, villageGifts, villageKeepsakes } from '#/lib/tree/choiceTree'
import type { Tree } from '#/lib/tree/store'
import { ShopArt, SignpostArt } from './ShopArt'
import { laneOfYear } from '#/lib/valley'
import type { Neighbour } from '#/lib/worldAnswers'
import { AnswerButton } from './AnswerScene'
import { useAnswerHere } from './useWorldAnswer'

/** useLayoutEffect in the browser (no flash before the pop-in), useEffect on the server. */
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/**
 * The shops' one-time pop-in (T-0187): a new piece pops in once on the next village visit, and a
 * shop finished since lets its shopkeeper wave hello. Only a device "seen" mark is kept.
 */
function useShopPop(s: Shops, loaded: boolean): ShopPop | null {
  const [pop, setPop] = useState<ShopPop | null>(null)
  const handled = useRef<{ key: string; pop: ShopPop } | null>(null)
  useBrowserLayoutEffect(() => {
    if (!loaded) return
    const key = `${s.total},${s.done.length}`
    // worked out once per change, so StrictMode's second run doesn't lose the pop-in
    if (handled.current?.key !== key) {
      const p = shopPop(readShopSeen(), s)
      writeShopSeen(p.seen)
      handled.current = { key, pop: p }
    }
    const p = handled.current.pop
    if (p.piece === undefined && p.opened === undefined) return
    if (p.piece !== undefined && reducedMotion()) return
    setPop(p)
  }, [loaded, s])
  return pop
}

interface Props {
  books: Book[]
  /** her villagers' suggestions (the `village` extras note) */
  record?: VillageRecord
  /** her podcast treehouse (the `treehouse` extras key) */
  treehouse?: Treehouse
  /** her podcasts, to name the newest treehouse's */
  podcasts?: readonly Podcast[]
  onNote?: (s: Suggested) => void
  /** her saved extras have been read this visit, so noting a suggestion by itself is safe */
  canNote?: boolean
  onShowBook?: (id: string) => void
  onAddUpNext?: (book: Book) => void
  /** for tests: the day her village is worked out for (else today) */
  today?: string
  /** for tests: the day and hour the scene is drawn for (else now, or the dev preview's) */
  clock?: { day: string; hour: number }
  /** her darts season, for the museum's trophies (T-0178); null before her darts kick-off */
  darts?: MuseumDarts | null
  /** her 🌳 Choice tree picks (the `tree` extras key, T-0190): extra shop pieces and the year's village keepsakes */
  tree?: Tree
  /** the valley's year switch (T-0231): only that year's street of the lane, when it has one */
  year?: number | null
}

/** `?museum=1` opens the museum; on the dev server `?museum=all` also lends it treasures (T-0178). */
const museumParam = () => {
  try {
    return new URLSearchParams(window.location.search).get('museum')
  } catch {
    return null
  }
}
const museumPreview = () => import.meta.env.DEV && import.meta.env.MODE !== 'test' && museumParam() === 'all'

/** How many stops fit side by side in the scene, measured as it is laid out. */
function useLaneCols(el: RefObject<HTMLElement | null>, shown = true): number {
  const [cols, setCols] = useState(2)
  useEffect(() => {
    const node = el.current
    if (!node) return
    const measure = () => setCols(laneCols(node.clientWidth || window.innerWidth || 360))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(node)
    return () => watch.disconnect()
  }, [el, shown])
  return cols
}

/**
 * The 🏡 Village page (Hanna, 9 December 2026, T-0173): her village on one flat pastel hillside. The
 * lane winds down the page, newest at the top, past her finished cottages, surprise buildings and
 * podcast treehouses by the day they were finished; the plot in progress and the half-built
 * treehouse stand at its top end. A tap on a building lets its resident pop out with a hello; a
 * second tap opens a small card with who lives there, the day it was finished and what built it.
 * The sky follows the time of day and the hillside the season (blossom, summer green, autumn
 * leaves, snow on the roofs, a little Christmas in December). Nothing new is saved.
 */
export function VillagePage({ books, record, treehouse, podcasts, onNote, canNote = false, onShowBook, onAddUpNext, today = localDay(), clock: givenClock, darts, tree, year = null }: Props) {
  const clock = useMemo(() => givenClock ?? villageClock(), [givenClock])
  const part = dayPart(clock.hour)
  const season = villageSeason(clock.day)
  const xmas = isDecember(clock.day)
  const lit = windowsLit(clock.hour)
  const snow = season === 'winter'
  const colours = SCENE_COLOURS[part]

  const { c } = useCreatures(books)
  const pets = c.pets
  const v = useMemo(() => village(books, today), [books, today])
  const vs = useMemo(() => villagersOf(v), [v])
  const sug = useTodaysSuggestion({ books, villagers: vs, record, today, onNote, canNote })
  const gifts = useMemo(() => keepsakesOf(books, record), [books, record])
  const trees = useMemo(() => villageTreehouse(treehouse, today), [treehouse, today])
  const forest = useMemo(() => forestOf(trees), [trees])
  const treeNames = useMemo(() => newestTreehousePodcasts(trees, podcasts), [trees, podcasts])
  // on the dev server, ?village=all lends a few buildings to the lane (villagePage.ts)
  const lane = useMemo(() => villagePreviewOf(v, books, today), [v, books, today])
  // the shops (T-0187): every finished book, one street per reading year, signposts along the lane
  // the Choice tree (T-0190): its village steps add shop pieces, and from step 2 a keepsake of the year
  const treeGiven = useMemo(() => treeGifts(tree, books, today), [tree, books, today])
  const treeKeepsakes = villageKeepsakes(treeGiven, Number(today.slice(0, 4)))
  const shopRow = useMemo(() => shopsOf(books, today, villageGifts(treeGiven)), [books, today, treeGiven])
  const shopPopped = useShopPop(shopRow, books.length > 0)
  const wholeLane = useMemo(() => villageLane(lane, forest, shopRow), [lane, forest, shopRow])
  // a villager reads aloud the book she just finished (T-0295): at its own door, when that stands here
  const answer = useAnswerHere('village')
  const reader = answer?.answer.reader
  const listener = answer?.answer.listener
  const stops = useMemo(() => {
    const one = year === null ? [] : laneOfYear(wholeLane, year)
    if (one.length === 0) return wholeLane
    // its door stands in an older street: with this year chosen the whole lane shows, or she would never find it
    const elsewhere = reader && year === Number(today.slice(0, 4)) && !one.some((s) => livesAt(s, reader)) && wholeLane.some((s) => livesAt(s, reader))
    return elsewhere ? wholeLane : one
  }, [wholeLane, year, reader, today])
  const readsHere = !!reader && stops.some((s) => livesAt(s, reader))
  // a festival week (T-0175): the day follows the village clock, so a preview day shows its festival
  const fest = festivalOn(clock.day)
  const festRead = useMemo(() => (fest ? (previewFestivalDays() ?? festivalReadDays(fest, readDays(books), clock.day)) : 0), [fest, books, clock.day])
  const stalls = fest ? stallsOf(fest.info.id, vs.map((x) => ({ first: x.info.first, kind: x.info.kind })), pets.map((p) => p.name)) : []

  // the museum (T-0178): earned at ten treasures; ?museum=all lends some on the dev server
  const treasures = useMemo(() => {
    const hers = museumTreasures({ pets, darts, books, today })
    return !museumOpen(hers) && museumPreview() ? previewTreasures(books, today) : hers
  }, [pets, darts, books, today])
  const hasMuseum = museumOpen(treasures)
  const curator = curatorHello({ treasures, today, hour: clock.hour, seasonDay: clock.day })
  const [inside, setInside] = useState(() => {
    const m = museumParam()
    return m === '1' || m === 'all'
  })
  const showMuseum = inside && hasMuseum

  const scene = useRef<HTMLDivElement>(null)
  const cols = useLaneCols(scene, !showMuseum)
  const rows = laneRows(stops, cols)
  // one tap: the resident says hello; a second tap on the same building: its card
  const [active, setActive] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const tap = (key: string) => {
    if (active === key) setOpen(open === key ? null : key)
    else {
      setActive(key)
      setOpen(null)
    }
  }
  // a shop: one tap brings out its shopkeeper and its card together; a second tap closes them
  const tapShop = (key: string) => {
    if (active === key && open === key) {
      setActive(null)
      setOpen(null)
    } else {
      setActive(key)
      setOpen(key)
    }
  }
  // a shop finished since this device last looked: its shopkeeper says hello by itself
  const openedKey = shopPopped?.opened !== undefined ? `s${shopPopped.opened}` : null
  useEffect(() => {
    if (openedKey) setActive(openedKey)
  }, [openedKey])

  if (showMuseum)
    return (
      <div className="dashboard">
        <div className="village-page">
          <Museum treasures={treasures} hello={curator} onBack={() => setInside(false)} night={nightCase(books, sleepReadIds(books))} />
        </div>
      </div>
    )

  const style = {
    '--vp-sky-top': colours.skyTop,
    '--vp-sky-low': colours.skyLow,
    '--vp-ground': GROUND[season][part === 'night' ? 'night' : 'day'],
    '--vp-ground-ink': colours.groundInk,
    '--vp-pill': colours.pill,
    '--vp-pill-ink': colours.pillInk,
  } as CSSProperties

  const buildings = lane.done.length
  const finishedTrees = forest.done.length
  const finishedShops = shopRow.done.length
  const empty = buildings === 0 && finishedTrees === 0 && finishedShops === 0 && v.current.pieces === 0 && shopRow.current.pieces === 0
  const newestTree = forest.done.at(-1)?.index

  return (
    <div className="dashboard">
      <div className="village-page">
        <PageBack />
        <header className="challenges-head">
          <h1>🏡 Village</h1>
        </header>
        <p className="muted small-text village-page-sum">
          {buildings + finishedTrees + finishedShops === 0
            ? 'Your village is just beginning.'
            : listed([
                buildings > 0 && `${buildings} ${buildings === 1 ? 'building' : 'buildings'}`,
                finishedShops > 0 && `${finishedShops} ${finishedShops === 1 ? 'shop' : 'shops'}`,
                finishedTrees > 0 && `${finishedTrees} ${finishedTrees === 1 ? 'treehouse' : 'treehouses'}`,
              ]) + ', newest at the top. Tap a house to say hello.'}
        </p>
        <div ref={scene} className={`vp-scene vp-${part} vp-${season}${xmas ? ' vp-xmas' : ''}${lit ? ' vp-lit' : ''}`} style={style} data-part={part} data-season={season} data-answers>
          <VillageSky part={part} season={season} xmas={xmas} />
          <div className="vp-news">
            <VillagerWelcome villagers={vs} where="on this hill" />
            {sug && <SuggestionBubble sug={sug} today={today} onShowBook={onShowBook} onAddUpNext={onAddUpNext} onNote={onNote} />}
            {fest && <FestivalPanel week={fest} read={festRead} day={clock.day} stages={stagesUp(festRead)} stalls={stalls} />}
            {treeKeepsakes.length > 0 && (
              <p className="vp-tree-keepsakes small-text" data-tree-keepsakes={treeKeepsakes.length}>
                🌳 From your Choice tree:{' '}
                {treeKeepsakes.map((s) => (
                  <span key={s.name} className="vp-tree-keepsake">
                    <span aria-hidden="true">{s.emoji}</span> {s.name}
                  </span>
                ))}
              </p>
            )}
          </div>
          <div className="vp-top">
            <div className="dash-card vp-tile vp-plot">
              <CottagePlot books={books} pets={pets} today={today} rowless hour={clock.hour} />
            </div>
            {forest.total > 0 && (
              <div className="dash-card vp-tile vp-tree">
                <TreehouseArt pieces={forest.pieces} ghostNext />
                <p className="small-text treehouse-line">{treeLine(forest)}</p>
              </div>
            )}
            {hasMuseum && <MuseumTile count={treasures.length} hello={curator} snow={snow} onEnter={() => setInside(true)} />}
          </div>
          {empty && <p className="vp-pill vp-empty">Finish a book from your pile to lay the first brick</p>}
          {rows.length > 0 && (
            <div className="vp-lane-start" aria-hidden="true">
              <span className="vp-lane vp-lane-in" />
            </div>
          )}
          {rows.map((row, r) => {
            const rtl = r % 2 === 1
            const last = r === rows.length - 1
            const opened = row.find((s) => s.key === open)
            return (
              <Fragment key={r}>
                <div className={`vp-row-wrap${rtl ? ' vp-rtl' : ''}${last && !opened ? ' vp-last' : ''}`}>
                  <span className="vp-lane vp-lane-in" aria-hidden="true" />
                  <span className="vp-lane vp-lane-across" aria-hidden="true" />
                  {!(last && !opened) && <span className="vp-lane vp-lane-out" aria-hidden="true" />}
                  <ul className="vp-row" style={{ '--vp-cols': cols } as CSSProperties} aria-label={r === 0 ? 'Your village, newest first' : undefined}>
                    {row.map((stop, i) => (
                      <Stop
                        key={stop.key}
                        stop={stop}
                        side={(r * cols + i) % 2 === 0 ? 'left' : 'right'}
                        edge={edgeOf(rtl ? cols - 1 - i : i, cols)}
                        active={active === stop.key}
                        open={open === stop.key}
                        onTap={() => (stop.kind === 'shop' ? tapShop(stop.key) : tap(stop.key))}
                        pets={pets}
                        gifts={stop.kind === 'building' ? (gifts.get(stop.cottage.index) ?? []) : []}
                        hello={
                          stop.kind === 'shop' && !stop.shop.done
                            ? shopNextLine(stop.shop)
                            : helloLine({
                                today,
                                seasonDay: clock.day,
                                hour: clock.hour,
                                books,
                                key: stop.key,
                                ...(stop.kind === 'building'
                                  ? { builtBy: stop.cottage.steps.at(-1)?.book.title }
                                  : stop.kind === 'shop'
                                    ? { shop: shopInfo(stop.shop.kind).name }
                                    : { treehouse: true }),
                              })
                        }
                        popPiece={stop.kind === 'shop' && !stop.shop.done ? shopPopped?.piece : undefined}
                        season={season}
                        snow={snow}
                        lit={lit}
                        xmas={xmas}
                        out={readsHere && !!listener && livesAt(stop, listener)}
                        scene={
                          answer && livesAt(stop, reader) ? (
                            <AnswerButton
                              key={answer.answer.key}
                              {...answer}
                              className="vp-answer"
                              onOpen={() => {
                                setActive(null)
                                setOpen(null)
                              }}
                            />
                          ) : undefined
                        }
                      />
                    ))}
                  </ul>
                </div>
                {opened && (
                  <div className={`vp-card-wrap${rtl ? ' vp-rtl' : ''}${last ? ' vp-last' : ''}`}>
                    {!last && <span className="vp-lane vp-lane-down" aria-hidden="true" />}
                    {opened.kind === 'shop' ? (
                      <ShopCard
                        shop={opened.shop}
                        onShowBook={onShowBook}
                        onClose={() => {
                          setOpen(null)
                          setActive(null)
                        }}
                      />
                    ) : opened.kind === 'signpost' ? null : (
                      <StopCard
                        stop={opened}
                        pets={pets}
                        gifts={opened.kind === 'building' ? (gifts.get(opened.cottage.index) ?? []) : []}
                        podcasts={opened.kind === 'treehouse' && opened.tree.index === newestTree ? treeNames : []}
                        onShowBook={onShowBook}
                        onClose={() => setOpen(null)}
                      />
                    )}
                  </div>
                )}
              </Fragment>
            )
          })}
          <div className="vp-foot">
            <button type="button" className="btn primary" onClick={() => openAlbum('village')}>
              🏡 Open the village album
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** The first column as drawn is on the left edge, the last on the right (one column: the middle). */
const edgeOf = (col: number, cols: number) => (cols > 1 && col === 0 ? 'left' : cols > 1 && col === cols - 1 ? 'right' : 'middle')

/** One house along the lane, with a little tree of the season beside it. */
function Stop({
  stop,
  side,
  edge,
  active,
  open,
  onTap,
  pets,
  gifts,
  hello,
  season,
  snow,
  lit,
  xmas,
  popPiece,
  out,
  scene,
}: {
  stop: LaneStop
  /** a shop in progress: its newest piece pops in once */
  popPiece?: number
  /** who lives here is out, listening to a neighbour */
  out?: boolean
  /** who lives here reads aloud before the door */
  scene?: ReactNode
  side: 'left' | 'right'
  /** where it stands in the row as drawn, so its hello bubble stays inside the scene */
  edge: 'left' | 'middle' | 'right'
  active: boolean
  open: boolean
  onTap: () => void
  pets: readonly Pet[]
  gifts: Keepsake[]
  hello: string
  season: Season
  snow: boolean
  lit: boolean
  xmas: boolean
}) {
  const name = stopName(stop)
  const neighbour = villagerAt(stop)
  const label = [
    name,
    stop.day ? `finished ${longDay(stop.day)}` : '',
    gifts.length ? `${gifts.length} ${gifts.length === 1 ? 'keepsake' : 'keepsakes'}` : '',
  ]
    .filter(Boolean)
    .join(', ')
  if (stop.kind === 'signpost')
    return (
      <li className="vp-stop vp-signpost" data-stop={stop.key}>
        <span className="vp-art">
          <SignpostArt snow={snow} />
        </span>
        <span className="vp-pill vp-name vp-year">
          <span className="visually-hidden">The street of </span>
          {stop.year}
        </span>
      </li>
    )
  const inProgress = stop.kind === 'shop' && !stop.shop.done
  const shopLabel =
    stop.kind === 'shop'
      ? inProgress
        ? `${name}, being built: ${stop.shop.pieces} of 10 pieces. Tap to see what comes next`
        : `${label}. ${active ? 'Tap again to close' : 'Tap to meet the shopkeeper'}`
      : ''
  return (
    <li className={`vp-stop vp-${stop.kind}${inProgress ? ' vp-shop-building' : ''}${active ? ' active' : ''}${scene ? ' vp-reads' : ''}`} data-stop={stop.key}>
      <DecoTree season={season} xmas={xmas} side={side} />
      {active && (
        <div className={`vp-hello vp-hello-${edge}`} role="status">
          {!inProgress && !scene && <Resident stop={stop} pets={pets} />}
          <p>{hello}</p>
        </div>
      )}
      <span className="vp-spot">
        <button
          type="button"
          className="vp-house"
          aria-label={stop.kind === 'shop' ? shopLabel : `${label}. ${active ? 'Tap again for more' : 'Tap to say hello'}`}
          aria-expanded={active ? open : undefined}
          onClick={onTap}
        >
          <span className="vp-art">
            {stop.kind === 'shop' ? (
              <ShopArt
                kind={stop.shop.kind}
                round={stop.shop.round}
                palette={stop.shop.palette}
                pieces={stop.shop.pieces}
                ghostNext={inProgress}
                popPiece={popPiece}
                size={86}
                snow={snow}
                lit={lit}
                outside={stop.shop.done}
              />
            ) : stop.kind === 'treehouse' ? (
              <MiniTreehouse animal={stop.tree.animal.emoji} snow={snow} />
            ) : stop.cottage.surprise ? (
              <MiniBuilding kind={stop.cottage.surprise.kind} palette={stop.cottage.palette} size={86} snow={snow} lit={lit} />
            ) : (
              <MiniCottage palette={stop.cottage.palette} size={74} snow={snow} lit={lit} />
            )}
            {/* who lives there stands beside the door, and comes out for the hello */}
            {neighbour && !active && !scene && !out && (
              <span className="vp-neighbour">
                <VillagerArt villager={neighbour} size={56} />
              </span>
            )}
          </span>
          {gifts.length > 0 && (
            <span className="village-gift-star vp-gift" aria-hidden="true">
              ✦
            </span>
          )}
        </button>
        {scene}
      </span>
      <span className="vp-pill vp-name" aria-hidden="true">
        {name}
      </span>
    </li>
  )
}

/** Whether this neighbour's own door is at this stop. */
const livesAt = (stop: LaneStop, who: Neighbour | undefined) => {
  const v = who && stop.key === who.stop ? villagerAt(stop) : undefined
  return !!v && v.animal === who!.animal && v.first === who!.first
}

/** Who runs a finished shop or lives in a surprise building; nobody of the village's in the rest. */
const villagerAt = (stop: LaneStop) =>
  stop.kind === 'shop' && stop.shop.done ? shopkeeperOf(stop.shop.kind, stop.shop.round) : stop.kind === 'building' && stop.cottage.surprise ? villagerOf(stop.cottage.surprise.kind, stop.cottage.surprise.round) : undefined

/** Who pops out: a cottage's creature, a surprise building's villager, a treehouse's forest animal. */
function Resident({ stop, pets }: { stop: LaneStop; pets: readonly Pet[] }) {
  if (stop.kind === 'signpost') return null
  if (stop.kind === 'treehouse')
    return (
      <span className="vp-face vp-animal" role="img" aria-label={stop.tree.animal.name}>
        {stop.tree.animal.emoji}
      </span>
    )
  const villager = villagerAt(stop)
  if (villager)
    return (
      <span className="vp-face vp-villager" role="img" aria-label={villager.name}>
        <WavingVillager villager={villager} />
      </span>
    )
  if (stop.kind === 'shop') return null
  const who = cottageResident(stop.cottage, pets)
  return who?.src ? (
    <img className="vp-face" src={who.src} alt={who.name} width={52} height={52} />
  ) : (
    <span className="vp-face vp-animal" role="img" aria-label={who?.name ?? 'A little visitor'}>
      🐾
    </span>
  )
}

/** The small card a second tap opens: who lives there, the day it was finished and what built it. */
function StopCard({
  stop,
  pets,
  gifts,
  podcasts,
  onShowBook,
  onClose,
}: {
  stop: Extract<LaneStop, { kind: 'building' | 'treehouse' }>
  pets: readonly Pet[]
  gifts: Keepsake[]
  podcasts: readonly string[]
  onShowBook?: (id: string) => void
  onClose: () => void
}) {
  const name = stopName(stop)
  const villager = stop.kind === 'building' && stop.cottage.surprise ? villagerOf(stop.cottage.surprise.kind, stop.cottage.surprise.round) : undefined
  const who = stop.kind === 'treehouse' ? stop.tree.animal.name : (villager?.name ?? cottageResident(stop.cottage, pets)?.name ?? 'Someone')
  return (
    <section className="dash-card vp-card" aria-label={name}>
      <button type="button" className={`${ROUND} vp-card-close`} aria-label="Close" onClick={onClose}>
        ×
      </button>
      <p className="village-name">{name}</p>
      <p className="small-text">
        {who} lives here{stop.day ? ` · ${villager ? 'opened' : 'finished'} ${longDay(stop.day)}` : ''}
      </p>
      {villager && <p className="muted small-text">{tasteLine(villager)}</p>}
      {villager && gifts.length > 0 && (
        <p className="small-text village-gifts">
          🎁 {keepsakeLine(villager, gifts.length)}: for {gifts.map((g) => g.book.title).join(', ')}
        </p>
      )}
      {stop.kind === 'treehouse' ? (
        <>
          <p className="muted small-text">{treehouseBuiltLine()}</p>
          {podcasts.length > 0 && <p className="small-text">🎧 {podcasts.join(', ')}</p>}
        </>
      ) : (
        <>
          <p className="muted small-text village-built-by">Built from</p>
          <ul className="vp-books">
            {stop.cottage.steps.map((s) => (
              <li key={`${s.book.id}-${s.day}`}>
                <button type="button" className="link-btn" onClick={() => onShowBook?.(s.book.id)} disabled={!onShowBook}>
                  {s.book.title}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="link-btn" onClick={() => openAlbum('village')}>
        Open in the album →
      </button>
    </section>
  )
}

/** "a, b and c" */
const listed = (parts: Array<string | false>) => {
  const p = parts.filter((x): x is string => !!x)
  return p.length <= 1 ? (p[0] ?? '') : `${p.slice(0, -1).join(', ')} and ${p.at(-1)}`
}

/** A shop's card (T-0187): its shopkeeper and the books that built it with their finish days; for the shop in progress, what comes next. */
function ShopCard({ shop, onShowBook, onClose }: { shop: Shop; onShowBook?: (id: string) => void; onClose: () => void }) {
  const name = stopName({ kind: 'shop', key: `s${shop.index}`, shop })
  const keeper = shopkeeperOf(shop.kind, shop.round)
  return (
    <section className="dash-card vp-card vp-shop-card" aria-label={name}>
      <button type="button" className={`${ROUND} vp-card-close`} aria-label="Close" onClick={onClose}>
        ×
      </button>
      <p className="village-name">{name}</p>
      {shop.done ? (
        <p className="small-text">
          {keeper.name} runs it{shop.finishedOn ? ` · opened ${longDay(shop.finishedOn)}` : ''}
        </p>
      ) : (
        <>
          <p className="small-text">
            Being built: {shop.pieces}
            {shop.half ? '½' : ''} of 10 pieces
          </p>
          <p className="muted small-text">{shopNextLine(shop)}</p>
        </>
      )}
      {shop.steps.length > 0 && (
        <>
          <p className="muted small-text village-built-by">{shop.done ? 'Built from' : 'Built so far from'}</p>
          <ul className="vp-shop-books">
            {shop.steps.map((s) => (
              <li key={`${s.book.id}-${s.day}${s.bonus ? '-tree' : ''}`}>
                <button type="button" className="link-btn" onClick={() => onShowBook?.(s.book.id)} disabled={!onShowBook}>
                  {s.book.title}
                </button>
                <span className="muted small-text">
                  {' '}
                  · {longDay(s.day)}
                  {s.sleep ? ' · half a piece (sleep read)' : ''}
                  {s.bonus ? ` · 🌳 +${s.bonus} ${s.bonus === 1 ? 'piece' : 'pieces'} from your Choice tree` : ''}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** A little tree of the season beside a house: blossom, summer green, autumn orange, snowy, a lit fir in December. */
function DecoTree({ season, xmas, side }: { season: Season; xmas: boolean; side: 'left' | 'right' }) {
  return (
    <svg className={`vp-deco vp-deco-${side}`} viewBox="0 0 30 40" aria-hidden="true">
      {xmas ? (
        <>
          <rect x={13.5} y={32} width={3} height={7} className="vp-trunk" />
          <path d="M15 3 L26 33 H4 Z" className="vp-fir" />
          {[
            [12, 14],
            [18, 18],
            [10, 24],
            [20, 27],
            [15, 22],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={1.6} className={`vp-bulb vp-bulb-${i % 4}`} />
          ))}
          <path d="M15 0.5 l1.2 2.6 2.8 .3 -2.1 1.9 .6 2.8 -2.5 -1.4 -2.5 1.4 .6 -2.8 -2.1 -1.9 2.8 -.3 Z" className="vp-star" />
        </>
      ) : (
        <>
          <rect x={13.5} y={24} width={3} height={15} className="vp-trunk" />
          <circle cx={15} cy={16} r={11} className="vp-crown" />
          {season === 'spring' && [[9, 12], [19, 10], [14, 19], [21, 18], [8, 19]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.8} className="vp-blossom" />)}
          {season === 'autumn' && [[6, 37], [22, 38], [25, 33]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={2} ry={1.1} className="vp-leaf" />)}
          {season === 'winter' && <path d="M4.4 13 Q9 4 15 5 Q21 4 25.6 13 Q21 10 15 11 Q9 10 4.4 13 Z" className="vp-snowcap" />}
        </>
      )}
    </svg>
  )
}

/** The sky over the hill: sun, clouds, the moon and stars at night; snowflakes, petals or leaves by season; lights in December. */
function VillageSky({ part, season, xmas }: { part: DayPart; season: Season; xmas: boolean }) {
  const night = part === 'night'
  return (
    <svg className="vp-sky" viewBox="0 0 1200 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {night ? (
        <>
          <circle cx={720} cy={30} r={14} className="vp-moon" />
          <circle cx={726} cy={26} r={12} className="vp-moon-cut" />
          {Array.from({ length: 30 }, (_, i) => [20 + i * 40 + ((i * 17) % 23), 10 + ((i * 37) % 62)]).map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.8 : 1.2} className="vp-star-dot" style={{ animationDelay: `${(i % 5) * 0.6}s` }} />
          ))}
        </>
      ) : (
        <>
          <circle cx={part === 'morning' ? 470 : part === 'evening' ? 740 : 610} cy={part === 'day' ? 26 : 62} r={part === 'day' ? 16 : 18} className={`vp-sun vp-sun-${part}`} />
          <g className="vp-clouds">
            {[150, 520, 690, 1010].map((x, i) => (
              <path key={x} transform={`translate(${x - 100} ${i % 2 ? -12 : 0})`} d="M100 40 a9 9 0 0 1 15 -6 a11 11 0 0 1 20 4 a7 7 0 0 1 2 13 H103 a7 7 0 0 1 -3 -11 Z" />
            ))}
          </g>
        </>
      )}
      {season === 'winter' && (
        <g className="vp-flakes">
          {Array.from({ length: 22 }, (_, i) => 25 + i * 54).map((x, i) => (
            <circle key={x} cx={x} cy={14 + ((i * 23) % 70)} r={1.6} style={{ animationDelay: `${i * 0.7}s` }} />
          ))}
        </g>
      )}
      {season === 'spring' && (
        <g className="vp-petals">
          {[90, 330, 450, 560, 700, 790, 980, 1120].map((x, i) => (
            <ellipse key={x} cx={x} cy={30 + ((i * 19) % 50)} rx={2.2} ry={1.3} style={{ animationDelay: `${i * 0.9}s` }} />
          ))}
        </g>
      )}
      {season === 'autumn' && (
        <g className="vp-leaves">
          {[120, 300, 440, 580, 680, 770, 930, 1100].map((x, i) => (
            <ellipse key={x} cx={x} cy={26 + ((i * 21) % 56)} rx={2.6} ry={1.4} style={{ animationDelay: `${i * 0.8}s` }} />
          ))}
        </g>
      )}
      {/* distant hills in the season's colour */}
      <path d="M0 96 Q90 70 200 88 Q300 66 400 86 Q500 70 600 90 Q700 68 800 86 Q900 70 1000 88 Q1100 72 1200 84 V110 H0 Z" className="vp-far" />
      {xmas && (
        <g className="vp-garland">
          <path d={Array.from({ length: 12 }, (_, i) => `Q${i * 100 + 50} 22 ${i * 100 + 100} 4`).reduce((d, q) => `${d} ${q}`, 'M0 4')} />
          {Array.from({ length: 48 }, (_, i) => {
            const x = 12 + i * 25
            const t = (x % 100) / 100
            const y = 4 + 9 * 4 * t * (1 - t)
            return <circle key={i} cx={x} cy={y + 3} r={2.4} className={`vp-bulb vp-bulb-${i % 4}`} style={{ animationDelay: `${(i % 4) * 0.4}s` }} />
          })}
        </g>
      )}
    </svg>
  )
}
