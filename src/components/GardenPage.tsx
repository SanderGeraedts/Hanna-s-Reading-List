import { AlbumLink } from './albums/openAlbum'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { GARDEN_ITEMS } from '#/lib/garden/numbers'
import type { GardenItemId } from '#/lib/garden/numbers'
import { startYear, yearOf } from '#/lib/garden/garden'
import type { YearGarden } from '#/lib/garden/garden'
import { SEASONS, SEASON_LABEL, isNight } from '#/lib/garden/seasons'
import type { Season } from '#/lib/garden/seasons'
import { EMPTY_GARDEN, countLine, emptyYear, gardenSentence, lockedLine, nextLine, nextSceneryLine, seasonChip } from '#/lib/garden/words'
import { WEATHERS, WEATHER_LABEL, weatherChip } from '#/lib/garden/weather'
import type { GardenWeather } from '#/lib/garden/weather'
import { KINDNESSES, kindnessLine } from '#/lib/garden/kindness'
import type { KindnessId } from '#/lib/garden/kindness'
import { arrivalLines } from '#/lib/garden/scenery'
import { findPlants } from '#/lib/garden/find'
import type { Found } from '#/lib/garden/find'
import { newsLine } from '#/lib/garden/seen'
import { pathFit, yearLayout } from '#/lib/garden/pathView'
import { pathSentence } from '#/lib/garden/words'
import { PathButtons } from './garden/PathButtons'
import { cornerSentence } from '#/lib/garden/corner'
import { cornerPlaces } from '#/lib/garden/cornerView'
import { SKY_WEATHER, dayLine, gardenDay } from '#/lib/garden/gardenDay'
import { dayPlaces, walkStops } from '#/lib/garden/dayView'
import { GARDEN_PREVIEW_KEY, gardenPreview } from '#/lib/devPreview'
import { gardenVisits, visitLine, visitPlaces, visitPreviewOf } from '#/lib/garden/creatureVisits'
import type { Visit } from '#/lib/garden/creatureVisits'
import type { PetLike } from '#/lib/creatures/personality'
import { flatPalette, speciesById } from '#/lib/creatures/species'
import { useCreatures } from './creatures/CreaturesContext'
import type { GardenVisitor } from './garden/GardenScene'
import type { FlatVisitor } from './garden/CornerFlat'
import type { Sky } from '#/lib/weather'
import { useDog } from './dog/DogContext'
import { useSay } from './creatures/parts'
import { usePhone, useReducedMotion, webglAvailable } from './creatures/pose'
import { SceneBoundary } from './creatures/SceneBoundary'
import { GardenFlat } from './garden/GardenFlat'
import { GardenScene } from './garden/GardenScene'
import { SpotLayer } from './garden/SpotLayer'
import { PlantPeek } from './garden/PlantPeek'
import { GardenShareButton } from './garden/GardenShare'
import { flatPlace, flatPoint, sceneAspect, sceneColumns, scenePlace, scenePoint } from './garden/gardenView'
import { useGarden } from './garden/useGarden'
import { useSheep } from './garden/useSheep'
import { SheepHillFlat } from './garden/SheepFlat'
import { hillPlace } from './garden/sheepModel'
import { useSeen } from './garden/useSeen'
import { BorderLayer, GardenJobCard, HiddenFind, useFuller, useGardenMore } from './garden/GardenMore'
import { StarStrip, useSkyDots } from './StarSky'
import { GreenhouseCard, GreenhouseDoor, GreenhouseInside, PlantingOut } from './garden/Greenhouse'
import { useGreenhouse } from './garden/useGreenhouse'
import { plantedOutLine } from '#/lib/garden/greenhouse'

/**
 * The 🌱 Garden tab (T-0061 Design §1–§5, T-0063, T-0064, T-0066): the year's
 * garden drawn flat on a phone and in the cosy 3D on a computer (D-0051), the
 * chips for her reading years, one bed at a time for a closer look, the cover
 * behind a plant, finding a book, a look at another season or after dark, a
 * picture to share, and the garden items she has unlocked by reading.
 *
 * Nothing here moves a plant: they stand in the order she finished the books
 * (D-0071 §1), so the garden is read, not arranged.
 */

interface Props {
  books: Book[]
  /** something is over the page (the book panel, a sheet): the 3D garden stops rendering */
  paused?: boolean
  /** opens a book's panel from its plant (T-0066) */
  onShowBook?: (id: string) => void
  /** a gold stone opens the Calendar page on its day (Hanna, 29 November 2026) */
  onOpenDay?: (day: string) => void
  /** the hour of the day, for tests; the device's clock otherwise */
  hour?: number
  /** her town's sky when the room's weather window has fresh weather (D-0135); else the garden's own */
  townSky?: Sky | null
  /** the valley's year switch (T-0231): the year the garden opens on, when she has one */
  initialYear?: number | null
}

/** Dev only: the garden preview's `pet-…` parts put into today's visitors (`visitPreviewOf`). */
function visitPreview(base: Visit[], pets: readonly PetLike[]): Visit[] {
  try {
    return visitPreviewOf(localStorage.getItem(GARDEN_PREVIEW_KEY), base, pets)
  } catch {
    return base
  }
}

/** One bed on its own, as a year garden of its own, so either view draws it unchanged. */
function oneBed(year: YearGarden, bed: number): YearGarden {
  return {
    ...year,
    beds: 1,
    plants: year.plants.filter((p) => p.bed === bed).map((p) => ({ ...p, bed: 0 })),
    items: new Map(),
    // a closer look at one bed shows that bed only, without the path (T-0135 Design §1)
    path: undefined,
  }
}

/** The stage's size in pixels, for the gold stones' buttons, whose least size is in pixels. */
function useStageSize(ref: React.RefObject<HTMLDivElement | null>, aspect: number): { width: number; height: number } {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setWidth(el.clientWidth)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  })
  // before it is measured (and where nothing is laid out, as in tests): a phone's width
  const w = width || 360
  return { width: w, height: w / aspect }
}

export function GardenPage({ books, paused, onShowBook, onOpenDay, hour, townSky, initialYear = null }: Props) {
  const phone = usePhone()
  const reduce = useReducedMotion()
  const [gl, setGl] = useState(false)
  useEffect(() => setGl(webglAvailable()), [])
  const [said, say] = useSay()
  const [year, setYear] = useState<number | null>(initialYear)
  const [bed, setBed] = useState<number | null>(null)
  const [peekId, setPeek] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [foundId, setFound] = useState<string | null>(null)
  // a look at another season or after dark: never saved, always back to now (D-0071 §5)
  const [look, setLook] = useState<Season | null>(null)
  const [dark, setDark] = useState<boolean | null>(null)
  // and a look at another weather, which is a look in exactly the same way (D-0083 §1)
  const [sky, setSky] = useState<GardenWeather | null>(null)
  const {
    garden,
    place: placeItem,
    takeAway,
    beKind,
  } = useGarden(books, { phone, season: look ?? undefined, weather: sky ?? (townSky ? SKY_WEATHER[townSky] : undefined) })
  const night = dark ?? isNight(hour ?? new Date().getHours())
  const looking = look !== null || dark !== null || sky !== null
  const seen = useSeen(garden, true)
  const news = seen.plants
  const arrived = arrivalLines(seen.scenery)
  const shown = year !== null && garden.years.some((y) => y.year === year) ? year : startYear(garden)
  const current = yearOf(garden, shown)
  // the flat garden on a phone, and wherever 3D can't be drawn (D-0051 §4)
  const flat = phone || !gl
  const inBed = current && bed !== null && bed < current.beds ? oneBed(current, bed) : null
  const drawn = inBed ?? current
  // more to do in the garden (TODO LIST part 2, item 10): its border, find and growth show only in
  // today's own year garden, never in a closer look at one bed
  const more = useGardenMore(books, garden)
  const ownYear = !inBed && !!current && current.year === Number(garden.today.slice(0, 4))
  const fuller = useFuller(drawn, more.grow, ownYear)
  const columns = flat ? 1 : sceneColumns(drawn?.beds ?? 1)
  // the stepping-stone path (T-0135): the whole year's, never in a closer look at one bed
  const path = !inBed && current?.path?.stones.length ? current.path : null
  // the reading tree, the pond and the bench (Garden part 1): the whole year's, never in a closer look at one bed
  const corner = !inBed && current?.corner ? current.corner : null
  // her dog followed her out: she lies by the bench while the garden is open (the room behind is covered,
  // so she is never in two places on one screen)
  const dogApi = useDog()
  const dog = corner && dogApi?.met ? dogApi.colours : null
  // the bandstand and the orchestra left the garden for their own Orchestra tab (Hanna, 2 Dec 2026):
  // no music lawn here any more; the music logic itself (music.ts, musicSeen.ts) is kept for that tab
  const layout = useMemo(() => yearLayout(drawn?.beds ?? 1, columns, !!path, true, false, !!corner), [drawn?.beds, columns, path, corner])
  const fit = useMemo(() => pathFit(drawn?.beds ?? 1, columns), [drawn?.beds, columns])
  // something new each day (Garden part 2): only in today's own year garden, worked out, never saved
  const thisYear = !!corner && current?.year === Number(garden.today.slice(0, 4))
  const today = useMemo(() => {
    if (!thisYear || !corner) return null
    const worked = gardenDay({ day: garden.today, weather: garden.weather, season: garden.season, night, dog: !!dog, path: !!path })
    // a dev-only look at a surprise, a visitor or what her dog does (?garden=rainbow, ?garden=off)
    const day = import.meta.env.DEV ? gardenPreview(worked, !!dog) : worked
    return { day, at: dayPlaces(day, cornerPlaces(layout, false), walkStops(path, fit), !corner.bench) }
  }, [thisYear, corner, garden.today, garden.weather, garden.season, night, dog, path, layout, fit])
  const todayLine = today ? dayLine(today.day) : ''
  // her creatures out in the garden (Hanna, 3 Dec 2026): one or two a day, only in today's own garden
  const { c: creaturesNow } = useCreatures(books)
  // the pets are worked out again every minute: keep the same list while nothing about them changed
  const petsKey = creaturesNow.pets.map((p) => `${p.id}:${p.name}:${p.species}:${p.stage}:${p.shiny}:${p.hatchDay}`).join('|')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pets = useMemo(() => creaturesNow.pets, [petsKey])
  const kindnessKey = garden.kindness.join()
  const visiting = useMemo(() => {
    if (!today || !corner || !pets.length) return null
    const worked = gardenVisits({
      pets,
      day: garden.today,
      season: garden.season,
      night,
      pond: corner.pond,
      dog: today.day.dog,
      walking: today.at.walk.length > 0,
      kindness: new Set(kindnessKey ? (kindnessKey.split(',') as KindnessId[]) : []),
    })
    const list = import.meta.env.DEV ? visitPreview(worked, pets) : worked
    const places = visitPlaces(list, cornerPlaces(layout, false), today.at, corner.pond?.radius ?? 0)
    const byId = new Map(pets.map((p) => [p.id, p]))
    const three: GardenVisitor[] = places.map((place) => {
      const p = byId.get(place.petId)!
      return { place, species: p.species, stage: p.stage, shiny: p.shiny }
    })
    const flatOnes: FlatVisitor[] = places.map((place) => {
      const p = byId.get(place.petId)!
      return { place, palette: flatPalette(speciesById(p.species), p.shiny), stage: p.stage }
    })
    return { line: visitLine(list, garden.season, night), three, flat: flatOnes }
  }, [today, corner, pets, garden.today, garden.season, night, kindnessKey, layout])
  const creaturesLine = visiting?.line ?? ''
  // her star sky (TODO LIST parts 12–13): tonight's season's stars over this year's garden at night
  const skyDots = useSkyDots(books, garden.today)
  const showSky = night && current?.year === Number(garden.today.slice(0, 4)) && skyDots.length > 0
  // counting sheep (TODO LIST part 11): the year's flock on its hill, never in a closer look at one bed
  const sheep = useSheep(books, shown ?? Number(garden.today.slice(0, 4)), garden.today)
  const hill = !inBed && sheep.flock.sheep.length > 0 ? sheep : null
  const peeked = drawn?.plants.find((p) => p.id === peekId) ?? null
  const hits = useMemo(() => findPlants(garden, query), [garden, query])
  const stage = useRef<HTMLDivElement>(null)
  const aspect = flat ? layout.width / layout.depth : sceneAspect(layout)
  const size = useStageSize(stage, aspect)
  const point = useMemo(() => (flat ? (p: { x: number; z: number }) => flatPoint(layout, p) : (p: { x: number; z: number }) => scenePoint(layout, p)), [flat, layout])
  const plantPlaces = useMemo(
    () => (drawn?.plants ?? []).map((p) => (flat ? flatPlace(layout, p.bed, p.spot) : scenePlace(layout, p.bed, p.spot))),
    [drawn, flat, layout],
  )
  // a plant's button: a spot wide, at most 11 % of the stage, and never under the least size for a finger
  const plantPx = Math.max(Math.min(size.width * 0.11, size.width / layout.width), phone ? 44 : 36)

  // a cover left open in one year or bed is closed when she looks somewhere else,
  // and a closer look belongs to the year it was taken in
  useEffect(() => setPeek(null), [shown, bed])
  useEffect(() => setBed(null), [shown])

  // the greenhouse in the corner (T-0188): her pile as seedlings, Someday as seed packets, and a
  // finished book's pot carried out to its plant on the next visit
  const planted = useMemo(() => new Set(garden.years.flatMap((y) => y.plants.map((p) => p.id))), [garden.years])
  const gh = useGreenhouse(books, planted, garden.today)
  const [ghOpen, setGhOpen] = useState(false)
  const plantedLine = plantedOutLine(gh.plantOut.map((b) => b.title))

  if (!garden.years.length || !current || !drawn) {
    return (
      <div className="dashboard">
        <div className="garden-page">
          <Head garden={garden} year={null} news="" night={night} />
          <p className="creatures-empty">{EMPTY_GARDEN}</p>
          <GreenhouseCard state={gh} onShowBook={onShowBook} reduce={reduce} />
        </div>
      </div>
    )
  }

  const place = (b: number, spot: number) => (flat ? flatPlace(layout, b, spot) : scenePlace(layout, b, spot))

  const onFound = (hit: Found) => {
    setYear(hit.year)
    setBed(null)
    setFound(hit.plant.id)
    setQuery('')
    say(`${hit.plant.book.title} stands in the ${hit.label} garden, bed ${hit.plant.bed + 1}.`)
  }

  return (
    <div className="dashboard">
      <div className="garden-page">
        <Head garden={garden} year={current.year} news={newsLine(news)} night={night} />
        <Find query={query} onQuery={setQuery} hits={hits} onPick={onFound} />
        {garden.years.length > 1 && (
          <div className="chips garden-years" role="group" aria-label="Reading years">
            {garden.years.map((y) => (
              <button
                key={y.year}
                type="button"
                className={y.year === current.year ? 'btn small active' : 'btn small'}
                aria-current={y.year === current.year ? 'true' : undefined}
                onClick={() => setYear(y.year)}
              >
                {y.label}
              </button>
            ))}
          </div>
        )}
        {current.beds > 1 && (
          <div className="chips garden-beds" role="group" aria-label="Look closer">
            <button
              type="button"
              className={bed === null ? 'btn small active' : 'btn small'}
              aria-pressed={bed === null}
              onClick={() => setBed(null)}
            >
              Whole year
            </button>
            {Array.from({ length: current.beds }, (_, b) => (
              <button
                key={b}
                type="button"
                className={bed === b ? 'btn small active' : 'btn small'}
                aria-pressed={bed === b}
                onClick={() => setBed(b)}
              >
                Bed {b + 1}
              </button>
            ))}
          </div>
        )}
        <section className="dash-card garden-card" aria-label={`${current.label} garden`}>
          {drawn.plants.length === 0 && !path ? (
            <>
              <p className="creatures-empty">{emptyYear(current.label)}</p>
              <GreenhouseCard state={gh} onShowBook={onShowBook} reduce={reduce} />
            </>
          ) : (
            <>
              {/* the phone's flat garden is seen from above: tonight's sky is a small strip over it */}
              {flat && showSky && <StarStrip books={books} today={garden.today} />}
              <div
                ref={stage}
                className={`garden-stage ${flat ? 'flat' : 'scene'}${night ? ' night' : ''}`}
                style={
                  {
                    aspectRatio: flat ? `${layout.width} / ${layout.depth}` : `${sceneAspect(layout)}`,
                    '--spot-w': `${100 / layout.width}%`,
                  } as React.CSSProperties
                }
              >
                {flat ? (
                  <GardenFlat
                    year={fuller ?? drawn}
                    season={garden.season}
                    night={night}
                    columns={1}
                    reduce={reduce}
                    found={foundId}
                    weather={garden.weather}
                    scenery={garden.scenery}
                    path={path}
                    corner={corner}
                    dog={dog}
                    today={today}
                    creatures={visiting?.flat}
                  />
                ) : (
                  <SceneBoundary onFail={() => setGl(false)}>
                    <GardenScene
                      year={fuller ?? drawn}
                      season={garden.season}
                      night={night}
                      reduce={reduce}
                      paused={paused || ghOpen}
                      weather={garden.weather}
                      scenery={garden.scenery}
                      path={path}
                      corner={corner}
                      dog={dog}
                      today={today}
                      creatures={visiting?.three}
                      stars={showSky ? skyDots : null}
                      sheep={hill && { kinds: hill.kinds, jumper: hill.jumper }}
                    />
                  </SceneBoundary>
                )}
                {hill && flat && (
                  <div className="garden-sheep-hill" style={{ width: `${(2.2 / layout.width) * 100}%` }}>
                    <SheepHillFlat kinds={hill.kinds} jumper={hill.jumper} more={hill.more} reduce={reduce} />
                  </div>
                )}
                {hill && !flat && hill.more > 0 && (
                  <span
                    className="garden-sheep-more-badge"
                    aria-hidden="true"
                    style={(({ left, top }) => ({ left: `${left}%`, top: `${top}%` }))(scenePoint(layout, { x: hillPlace(layout.width).x + hillPlace(layout.width).r * 0.75, z: -1.1 }))}
                  >
                    +{hill.more}
                  </span>
                )}
                {ownYear && <BorderLayer layout={layout} point={point} more={more} />}
                {ownYear && <HiddenFind layout={layout} point={point} corner={!!corner} more={more} onFound={say} />}
                <SpotLayer
                  year={drawn}
                  place={place}
                  peeked={peekId}
                  news={news}
                  found={foundId}
                  onPeek={(p) => {
                    setPeek(p.id)
                    setFound(null)
                  }}
                  onClose={() => setPeek(null)}
                />
                {path && (
                  <PathButtons
                    path={path}
                    fit={fit}
                    point={point}
                    plants={plantPlaces}
                    plantPx={plantPx}
                    stage={size}
                    onOpen={(day) => onOpenDay?.(day)}
                  />
                )}
                {peeked && (
                  <PlantPeek plant={peeked} at={place(peeked.bed, peeked.spot)} onClose={() => setPeek(null)} onShowBook={onShowBook} />
                )}
                {/* the greenhouse (T-0188): drawn flat over both gardens, never 3D (the 3D garden is at its cap) */}
                {!ghOpen && (
                  <GreenhouseDoor
                    state={gh}
                    onOpen={() => {
                      setPeek(null)
                      setGhOpen(true)
                    }}
                  />
                )}
                {gh.plantOut.length > 0 && !ghOpen && (
                  <PlantingOut
                    books={gh.plantOut}
                    reduce={reduce}
                    target={(id) => {
                      const p = drawn.plants.find((x) => x.id === id)
                      return p ? place(p.bed, p.spot) : null
                    }}
                  />
                )}
                {ghOpen && (
                  <GreenhouseInside
                    state={gh}
                    reduce={reduce}
                    onShowBook={onShowBook}
                    onClose={() => {
                      // Escape on the book's card over the garden closes the card, not the greenhouse
                      if (!paused) setGhOpen(false)
                    }}
                  />
                )}
              </div>
              <p className="visually-hidden">
                {[gardenSentence(drawn, garden.season, garden.weather, garden.scenery), pathSentence(path), cornerSentence(corner, !!dog), todayLine, creaturesLine, hill?.line ?? ''].filter(Boolean).join(' ')}
              </p>
              <div className="garden-tools">
                <p className="garden-counts">{countLine(drawn)}</p>
                <GardenShareButton stage={stage} label={`${current.label} garden`} line={countLine(drawn)} />
              </div>
              {/* today's surprise, visitor or what her dog is up to: one quiet line (Garden part 2) */}
              {todayLine && <p className="small-text garden-arrived garden-today-line">{todayLine}</p>}
              {creaturesLine && <p className="small-text garden-arrived garden-creatures-line">{creaturesLine}</p>}
              {hill?.line && <p className="small-text garden-arrived garden-sheep-line">{hill.line}</p>}
              {/* a piece of scenery that has arrived says so here, once, quietly: no pop-up (D-0013) */}
              {arrived && <p className="small-text garden-arrived">{arrived}</p>}
              {/* a finished book's pot carried out to its plant (T-0188); with reduced motion, this line alone */}
              {plantedLine && (
                <p className="small-text garden-arrived garden-planted-line" role="status">
                  🪴 {plantedLine}
                </p>
              )}
              <p className="small-text garden-coming">{nextSceneryLine(garden)}</p>
            </>
          )}
        </section>
        <GardenJobCard more={more} onSay={(line) => line && say(line)} />
        {/* the garden album, the collection box and the memory cards moved to 📚 Albums (Hanna, 5 Dec 2026) */}
        <AlbumLink id="garden" label="📸 Garden album" className="on-wallpaper" />
        <Look
          season={garden.season}
          weather={garden.weather}
          night={night}
          looking={looking}
          onSeason={setLook}
          onWeather={setSky}
          onDark={setDark}
          onNow={() => {
            setLook(null)
            setDark(null)
            setSky(null)
            say('Back to now.')
          }}
        />
        <Kindnesses
          done={new Set(garden.kindness)}
          onDo={(id) => {
            const line = beKind(id)
            if (line) say(line)
          }}
        />
        <AlbumLink id="finds" label="Collection box and memory cards" className="on-wallpaper" />
        <section className="dash-card garden-items-card" aria-labelledby="garden-items-title">
          <h2 id="garden-items-title">Garden items</h2>
          <div className="chips garden-items">
            {GARDEN_ITEMS.map((item) => (
              <ItemButton
                key={item.id}
                id={item.id}
                name={item.name}
                books={item.books}
                season={item.season}
                unlocked={garden.unlocked.includes(item.id)}
                here={garden.available.includes(item.id)}
                placed={current.items.has(item.id)}
                onPlace={() => {
                  const r = placeItem(current.year, item.id)
                  if (r.ok) say(r.say)
                  else if (r.why === 'no-slot') say('Every place in this garden is taken.')
                }}
                onTakeAway={() => {
                  const r = takeAway(current.year, item.id)
                  if (r.ok) say(r.say)
                }}
              />
            ))}
          </div>
          <p className="small-text garden-next">{nextLine(garden)}</p>
        </section>
        <p className="visually-hidden" role="status" aria-live="polite">
          {said}
        </p>
      </div>
    </div>
  )
}

function Head({
  garden,
  year,
  news,
  night,
}: {
  garden: ReturnType<typeof useGarden>['garden']
  year: number | null
  news: string
  night: boolean
}) {
  return (
    <header className="challenges-head garden-head">
      <h1>Valley garden</h1>
      <div className="garden-state">
        <span className="garden-season">
          {seasonChip(garden.season)} · {weatherChip(garden.weather)}
          {night ? ' · 🌙 Night' : ''}
        </span>
        <span className="garden-total">
          {garden.plants} plant{garden.plants === 1 ? '' : 's'}
        </span>
        {news && <span className="garden-news">{news}</span>}
      </div>
      {year === null && <span className="visually-hidden">Nothing planted yet.</span>}
    </header>
  )
}

/**
 * A look at another season, at another weather or after dark, never saved
 * (D-0071 §5, D-0083 §1). The weather belongs here for the same reason the
 * season does: it is the day's own, and looking at another one changes nothing
 * and keeps nothing.
 */
function Look({
  season,
  weather,
  night,
  looking,
  onSeason,
  onWeather,
  onDark,
  onNow,
}: {
  season: Season
  weather: GardenWeather
  night: boolean
  looking: boolean
  onSeason: (s: Season) => void
  onWeather: (w: GardenWeather) => void
  onDark: (d: boolean) => void
  onNow: () => void
}) {
  return (
    <section className="dash-card garden-look" aria-labelledby="garden-look-title">
      <div className="dash-card-head">
        <h2 id="garden-look-title">Have a look</h2>
        {looking && (
          <span className="muted small-text">
            Looking at {SEASON_LABEL[season].toLowerCase()}, {WEATHER_LABEL[weather].toLowerCase()}
            {night ? ', at night' : ''}
          </span>
        )}
      </div>
      <div className="chips garden-look-chips" role="group" aria-label="Have a look">
        {SEASONS.map((s) => (
          <button
            key={s}
            type="button"
            className={s === season ? 'btn small active' : 'btn small'}
            aria-pressed={s === season}
            onClick={() => onSeason(s)}
          >
            {seasonChip(s)}
          </button>
        ))}
        <button type="button" className={night ? 'btn small active' : 'btn small'} aria-pressed={night} onClick={() => onDark(!night)}>
          🌙 Night
        </button>
        {looking && (
          <button type="button" className="btn small" onClick={onNow}>
            Now
          </button>
        )}
      </div>
      <div className="chips garden-look-chips garden-weather-chips" role="group" aria-label="Have a look at the weather">
        {WEATHERS.map((w) => (
          <button
            key={w}
            type="button"
            className={w === weather ? 'btn small active' : 'btn small'}
            aria-pressed={w === weather}
            onClick={() => onWeather(w)}
          >
            {weatherChip(w)}
          </button>
        ))}
      </div>
    </section>
  )
}

/**
 * Small kindnesses (D-0083 §3): three things to do that are never needed.
 * Nothing wilts and nothing dies (D-0050), there is no streak and no reminder,
 * and the line under them says so plainly, so the card can never read as a
 * list of chores.
 */
function Kindnesses({ done, onDo }: { done: ReadonlySet<KindnessId>; onDo: (id: KindnessId) => void }) {
  return (
    <section className="dash-card garden-kindness" aria-labelledby="garden-kindness-title">
      <div className="dash-card-head">
        <h2 id="garden-kindness-title">Small kindnesses</h2>
      </div>
      <div className="chips garden-kindness-chips" role="group" aria-label="Small kindnesses">
        {KINDNESSES.map((k) => {
          const did = done.has(k.id)
          return did ? (
            <span key={k.id} className="btn small garden-kind done" data-kindness={k.id} aria-disabled="true">
              {k.done}
            </span>
          ) : (
            <button key={k.id} type="button" className="btn small garden-kind" data-kindness={k.id} onClick={() => onDo(k.id)}>
              {k.name}
            </button>
          )
        })}
      </div>
      <p className="small-text garden-kindness-line">{kindnessLine(done)}</p>
    </section>
  )
}

/** Finding a book's plant, across every reading year (T-0066). */
function Find({
  query,
  onQuery,
  hits,
  onPick,
}: {
  query: string
  onQuery: (q: string) => void
  hits: Found[]
  onPick: (hit: Found) => void
}) {
  return (
    <div className="garden-find">
      <label className="visually-hidden" htmlFor="garden-find">
        Find a book in the garden
      </label>
      <input
        id="garden-find"
        type="search"
        className="input"
        placeholder="Find a book…"
        value={query}
        autoComplete="off"
        onChange={(e) => onQuery(e.target.value)}
      />
      {query.trim() !== '' && (
        <ul className="garden-find-hits">
          {hits.length === 0 ? (
            <li className="small-text garden-find-none">No plant for that book.</li>
          ) : (
            hits.map((hit) => (
              <li key={hit.plant.id}>
                <button type="button" className="btn small" onClick={() => onPick(hit)}>
                  {hit.plant.book.title} <span className="small-text">· {hit.label}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

/**
 * A garden item: unlocked by reading, and put in the garden or taken away with
 * a tap. Plants are no longer moved (D-0071 §1), but an item still is: it is
 * one tap, never a drag.
 */
function ItemButton({
  id,
  name,
  books,
  season,
  unlocked,
  here,
  placed,
  onPlace,
  onTakeAway,
}: {
  id: GardenItemId
  name: string
  books: number
  season: Season | null
  unlocked: boolean
  /** unlocked and in its season: a seasonal item waits for its season (T-0066) */
  here: boolean
  placed: boolean
  onPlace: () => void
  onTakeAway: () => void
}) {
  if (!unlocked)
    return (
      <span className="btn small garden-item locked" aria-disabled="true" data-item={id}>
        {lockedLine(name, books)}
      </span>
    )
  if (!here && season)
    return (
      <span className="btn small garden-item off-season" aria-disabled="true" data-item={id}>
        {name} · in {SEASON_LABEL[season].toLowerCase()}
      </span>
    )
  return (
    <button
      type="button"
      className={placed ? 'btn small garden-item placed' : 'btn small garden-item'}
      data-item={id}
      aria-pressed={placed}
      onClick={placed ? onTakeAway : onPlace}
    >
      {placed ? `${name} · Take away` : name}
    </button>
  )
}
