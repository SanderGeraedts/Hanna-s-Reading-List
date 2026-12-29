import { AlbumLink } from './albums/openAlbum'
import { useEffect, useMemo, useState } from 'react'
import { PageBack } from './PageBack'
import type { Book } from '#/lib/library'
import { startYear, yearOf } from '#/lib/garden/garden'
import type { YearGarden } from '#/lib/garden/garden'
import { isNight } from '#/lib/garden/seasons'
import { arrivedLine, countLine, gardenLine, gardenSentence, pathSentence } from '#/lib/garden/words'
import { KINDNESSES } from '#/lib/garden/kindness'
import type { KindnessId } from '#/lib/garden/kindness'
import { TASKS } from '#/lib/garden/dailyTask'
import { cornerSentence } from '#/lib/garden/corner'
import { SKY_WEATHER, dayLine, gardenDay } from '#/lib/garden/gardenDay'
import { dayPlaces } from '#/lib/garden/dayView'
import { MORE_SHEEP, lastStone, lifePlaces, lifeThings, lifeUnit, sheepJump, sheepThings, visitSpots } from '#/lib/garden/mapLife'
import { boxOf, gardenScene } from '#/lib/garden/mapThings'
import { fixedPlaces } from '#/lib/garden/mapLayout'
import { MAP } from '#/lib/garden/mapShape'
import { dayJobs, findPlace, jobPoints } from '#/lib/garden/gardenJobs'
import type { JobId } from '#/lib/garden/gardenJobs'
import { gardenMovers } from '#/lib/garden/gardenMoves'
import { meadowFlowers } from '#/lib/garden/seeds'
import { branchOf } from '#/lib/tree/choiceTree'
import { GARDEN_PREVIEW_KEY, gardenLook, gardenPreview } from '#/lib/devPreview'
import { gardenVisits, theVisit, visitLine, visitPreviewOf } from '#/lib/garden/creatureVisits'
import type { Visit } from '#/lib/garden/creatureVisits'
import type { PetLike } from '#/lib/creatures/personality'
import { useCreatures } from './creatures/CreaturesContext'
import type { Sky } from '#/lib/weather'
import { useDog } from './dog/DogContext'
import { useSay } from './creatures/parts'
import { useReducedMotion } from './creatures/pageHooks'
import { GardenStage } from './garden/GardenStage'
import { GardenLife } from './garden/GardenLife'
import type { GardenLifeProps } from './garden/GardenLife'
import { GardenJobs } from './garden/GardenJobs'
import type { GardenJob } from './garden/GardenJobs'
import { useGardenMap, useMapLayout, useSame } from './garden/useGardenMap'
import { GardenShareButton } from './garden/GardenShare'
import { useGarden } from './garden/useGarden'
import { useSheep } from './garden/useSheep'
import { useSeen } from './garden/useSeen'
import { useGardenMore } from './garden/GardenMore'
import { GreenhouseSpot, GreenhouseInside, PlantingOut } from './garden/Greenhouse'
import { useGreenhouse } from './garden/useGreenhouse'
import { plantedOutLine } from '#/lib/garden/greenhouse'

/**
 * The Garden tab (T-0288, T-0289, D-0154 to D-0156): the year's garden as an illustrated map and nothing
 * round it but small arrows to other years, one line of words, Share and the way to her album. What she
 * can do today is in the garden itself, as a soft light on the thing it is about; what her reading
 * brought stands there by itself. No text says that a job waits, and none counts them.
 *
 * Nothing here moves a plant: it stands in the corner of the season she finished the book in, so the
 * garden is read, not arranged.
 */

interface Props {
  books: Book[]
  /** something is over the page (the book panel, a sheet) */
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

/** what she has just done is said this long, then the day's own line comes back */
const SAID_MS = 6000

export function GardenPage({ books, paused, onShowBook, onOpenDay, hour, townSky, initialYear = null }: Props) {
  const reduce = useReducedMotion()
  const layout = useMapLayout()
  const [said, say] = useSay()
  const [year, setYear] = useState<number | null>(initialYear)
  // another season, weather or hour: only for trying one on the dev server (D-0156)
  const [look] = useState(() => (import.meta.env.DEV ? gardenLook() : {}))
  const { garden, beKind } = useGarden(books, { season: look.season, weather: look.weather ?? (townSky ? SKY_WEATHER[townSky] : undefined), now: true })
  const night = look.night ?? isNight(hour ?? new Date().getHours())
  const seen = useSeen(garden, true)
  const shown = year !== null && garden.years.some((y) => y.year === year) ? year : startYear(garden)!
  // there is always a garden: at least this year's, still empty
  const current = yearOf(garden, shown)!
  const m = MAP[layout ?? 'tall']
  const map = useGardenMap(layout, current)
  // the small jobs, the flowers she planted and the hidden find: only in today's own year garden
  const more = useGardenMore(books, garden)
  const ownYear = current.year === Number(garden.today.slice(0, 4))
  // the stepping-stone path (T-0135), and the reading tree, the pond and the bench (Garden part 1)
  const path = current.path?.stones.length ? current.path : null
  const corner = current.corner ?? null
  // her dog followed her out: she lies by the bench while the garden is open (the room behind is covered,
  // so she is never in two places on one screen)
  const dogApi = useDog()
  const dogColours = corner && dogApi?.met ? dogApi.colours.join() : null
  const dog = useMemo(() => dogColours?.split(',') ?? null, [dogColours])
  // something new each day (Garden part 2): only in today's own year garden, worked out, never saved
  const thisYear = !!corner && ownYear
  const today = useMemo(() => {
    if (!thisYear || !corner) return null
    const worked = gardenDay({ day: garden.today, weather: garden.weather, season: garden.season, night, dog: !!dog, path: !!path })
    // a dev-only look at a surprise, a visitor or what her dog does (?garden=rainbow, ?garden=off)
    const day = import.meta.env.DEV ? gardenPreview(worked, !!dog) : worked
    return { day, at: dayPlaces(day, lifePlaces(m), lastStone(m, path), !corner.bench) }
  }, [thisYear, corner, garden.today, garden.weather, garden.season, night, dog, path, m])
  const todayLine = today ? dayLine(today.day) : ''
  // one of her creatures out in the garden (Hanna, 3 Dec 2026, D-0156), only in today's own garden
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
      walking: today.day.dog === 'walk' && !!path?.stones.length,
      kindness: new Set(kindnessKey ? (kindnessKey.split(',') as KindnessId[]) : []),
    })
    const one = theVisit(import.meta.env.DEV ? visitPreview(worked, pets) : worked)
    const pet = pets.find((p) => p.id === one[0]?.petId)
    const [at] = visitSpots(m, one, today.at, night)
    return pet && at ? { line: visitLine(one, garden.season, night), guest: { ...at, species: pet.species, stage: pet.stage, shiny: pet.shiny } } : null
  }, [today, corner, pets, garden.today, garden.season, night, kindnessKey, m, path])
  // counting sheep (TODO LIST part 11): the year's flock on its hill
  const sheep = useSheep(books, shown, garden.today)
  const hill = sheep.flock.sheep.length > 0 ? sheep : null

  // today's jobs (T-0289): the day gives them their places, whatever is done already
  const task = more.task.task
  const jobs = useMemo(() => (map && ownYear ? dayJobs(map, garden.today, garden.season, task) : null), [map, ownYear, garden.today, garden.season, task])
  const done = useMemo(() => new Set(kindnessKey ? (kindnessKey.split(',') as KindnessId[]) : []), [kindnessKey])
  const watered = done.has('water') ? (jobs?.water?.plant.id ?? null) : null

  // everything in the painting (T-0288): worked out again only when something in it changed
  const decorations = more.treasures.complete
  const { planted: seeds, waiting } = more.seeds
  const flock = hill?.kinds
  const jumper = hill?.jumper
  const bookColour = corner?.bench?.book?.color ?? null
  const scene = useSame(
    useMemo(() => {
      if (!map) return null
      const life = lifeThings(map.shape, { day: today?.day ?? null, at: today?.at ?? null, season: garden.season, night, dog, creature: visiting?.guest ?? null, book: bookColour })
      if (jobs) life.push(jobs.seed.thing)
      const s = today?.day.surprise === 'rainbow' ? today.at.surprise : null
      const u = map.shape.unit * 1.5
      return gardenScene({
        map,
        year: current.year,
        season: garden.season,
        corner,
        stones: path?.stones,
        items: garden.available,
        scenery: garden.scenery,
        decorations,
        ...(ownYear ? { meadow: meadowFlowers(seeds, more.wild), grow: more.grow, mound: true, avoid: jobs ? jobPoints(jobs) : [], watered } : {}),
        sheep: flock && sheepThings(map.shape, flock, garden.season, { map, grow: ownYear ? more.grow : 1, jumping: !!jumper }),
        life,
        rainbow: s ? { x: s.x * u, y: s.z * u, r: s.r * u } : undefined,
        stepIcon: (step) => branchOf('p').steps[step - 1].emoji,
      })
    }, [map, current, garden.season, garden.available, garden.scenery, corner, path, ownYear, decorations, seeds, more.wild, more.grow, flock, jumper, today, night, dog, visiting, bookColour, jobs, watered]),
  )
  // what sways and grazes; with reduced motion everything stands in the painting itself
  // (the map is a new one for every change to a book; the same scene has the same places, and new movers
  // would paint the whole garden again)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const movers = useMemo(() => (scene && map && !reduce ? gardenMovers(scene, map) : undefined), [scene, reduce])

  // what can be done now, in the order of the keyboard: a job that is done isn't there
  const offered = useMemo<GardenJob[]>(() => {
    if (!jobs || !map || !scene) return []
    const out: GardenJob[] = []
    const kind = (id: KindnessId) => KINDNESSES.find((k) => k.id === id)!.name
    if (!done.has('sweep')) out.push({ id: 'sweep', name: kind('sweep'), ...jobs.sweep })
    if (jobs.water && !done.has('water')) {
      const { plant, ...at } = jobs.water
      out.push({ id: 'water', name: `Water the ${plant.kind.name.toLowerCase()} of ${plant.book.title}`, ...at })
    }
    if (!done.has('seed')) out.push({ id: 'seed', name: kind('seed'), ...jobs.seed })
    if (!more.task.done) out.push({ id: 'task', name: TASKS[task].name(garden.season), ...jobs.task })
    const near = jobPoints(jobs)
    if (waiting.length && scene.mound) {
      const thing = { name: 'mound', season: garden.season, ...scene.mound, unit: map.shape.unit * 0.8 }
      const b = boxOf(thing)!
      const at = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }
      near.push(at)
      out.push({ id: 'plant', name: `Plant the seed from ${waiting[0].title}`, ...at, thing })
    }
    // nor beside her dog, a visitor or the creature that is out
    const u = lifeUnit(map.shape)
    for (const a of [today?.at.dog, today?.at.visitor]) if (a) near.push({ x: a.x * u, y: a.z * u })
    if (visiting) near.push(visiting.guest)
    if (!more.treasures.foundToday) out.push({ id: 'find', name: 'Something small is hidden here', ...findPlace(map.shape, garden.today, near), icon: more.treasures.today.icon })
    return out
  }, [jobs, map, scene, done, more.task.done, task, garden.season, garden.today, waiting, more.treasures, today, visiting])

  // the swept path and the filled table, the newest last: today's visitor came for them
  const [lastGift, setLastGift] = useState<KindnessId | null>(null)
  const gifts = useMemo(() => {
    const out: { at: NonNullable<typeof jobs>['sweep']; kind: 'path' | 'seed' }[] = []
    if (jobs && done.has('seed')) out.push({ at: jobs.seed, kind: 'seed' })
    if (jobs && done.has('sweep')) out.push({ at: jobs.sweep, kind: 'path' })
    return (lastGift === 'seed' ? out.reverse() : out) satisfies GardenLifeProps['gifts']
  }, [jobs, done, lastGift])

  const [just, setJust] = useState('')
  useEffect(() => {
    if (!just) return
    const t = window.setTimeout(() => setJust(''), SAID_MS)
    return () => window.clearTimeout(t)
  }, [just])
  const doJob = (id: JobId) => {
    const line = id === 'task' ? more.doTask() : id === 'plant' ? more.plant() : id === 'find' ? more.find() : beKind(id)
    if (!line) return
    if (id === 'seed' || id === 'sweep') setLastGift(id)
    setJust(line)
    say(line)
  }

  // the greenhouse in the corner (T-0188): her pile as seedlings, Someday as seed packets, and a
  // finished book's pot carried out to its plant on the next visit
  const planted = useMemo(() => new Set(garden.years.flatMap((y) => y.plants.map((p) => p.id))), [garden.years])
  const gh = useGreenhouse(books, planted, garden.today)
  const [ghOpen, setGhOpen] = useState(false)
  const plantedLine = plantedOutLine(gh.plantOut.map((b) => b.title))

  const share = (x: number, y: number) => ({ left: (x / m.W) * 100, top: (y / m.H) * 100 })
  const house = boxOf({ name: 'greenhouse', season: garden.season, ...fixedPlaces(m).greenhouse })
  const [badgeX, badgeY] = MORE_SHEEP[m.id]
  // a sheep that found no free place on the hill is counted, not hidden behind a tree
  const uncounted = hill && scene ? hill.flock.sheep.length - scene.things.filter((t) => t.name.startsWith('sheep-')).length - Number(!!jumper) : 0
  const arrived = arrivedLine(seen.unlocked.filter((i) => garden.available.includes(i)), seen.scenery)
  const line = just || gardenLine(garden, current, [plantedLine, arrived, hill?.line ?? '', todayLine, visiting?.line ?? ''])

  return (
    <div className="dashboard">
      <div className="garden-page">
        <PageBack />
        <header className="challenges-head garden-head">
          <h1>
            <span aria-hidden>🌱 </span>Valley garden
          </h1>
          <YearArrows
            years={garden.years}
            shown={current}
            onYear={(y) => {
              setJust('')
              setYear(y.year)
              say(yearName(y))
            }}
          />
        </header>
        <section className="dash-card garden-card" aria-label={`${current.label} garden`}>
          {/* the stage's shape is there before the window is known, so the page never jumps */}
          <div className="garden-map-frame">
            {layout && (
              <GardenStage
                layout={layout}
                year={current.year}
                map={map}
                scene={scene}
                path={path}
                season={garden.season}
                night={night}
                weather={garden.weather}
                movers={movers}
                paused={paused}
                news={seen.plants}
                onShowBook={onShowBook}
                onOpenDay={onOpenDay}
                jobs={ownYear && !ghOpen && <GardenJobs jobs={offered} m={m} season={garden.season} night={night} onDo={doJob} />}
                over={
                  ghOpen && (
                    <GreenhouseInside
                      state={gh}
                      reduce={reduce}
                      onShowBook={onShowBook}
                      onClose={() => {
                        // Escape on the book's card over the garden closes the card, not the greenhouse
                        if (!paused) setGhOpen(false)
                      }}
                    />
                  )
                }
              >
                <GardenLife shape={m} season={garden.season} night={night} reduce={reduce} today={ownYear && !!map} gifts={gifts} full={done.has('seed') ? jobs?.seed : null} jumper={hill?.jumper} />
                {uncounted > 0 && (
                  <span className="garden-sheep-more-badge" aria-hidden="true" style={{ left: `${share(badgeX, 0).left}%`, top: `${share(0, badgeY).top}%` }}>
                    +{uncounted}
                  </span>
                )}
                {!ghOpen && house && (
                  <GreenhouseSpot
                    state={gh}
                    at={{ ...share(house.x0, house.y0), width: ((house.x1 - house.x0) / m.W) * 100, height: ((house.y1 - house.y0) / m.H) * 100 }}
                    onOpen={() => setGhOpen(true)}
                  />
                )}
                {gh.plantOut.length > 0 && !ghOpen && map && (
                  <PlantingOut
                    books={gh.plantOut}
                    reduce={reduce}
                    target={(id) => {
                      const p = map.corners.flatMap((c) => c.plants).find((x) => x.plant.id === id)
                      return p ? share(p.x, p.y) : null
                    }}
                  />
                )}
              </GardenStage>
            )}
          </div>
          <p className="visually-hidden">
            {[gardenSentence(current, garden.season, garden.weather, garden.scenery, garden.available), pathSentence(path, map?.benches.length), cornerSentence(corner, !!dog), todayLine, visiting?.line ?? '', hill?.line ?? ''].filter(Boolean).join(' ')}
          </p>
          <p className="garden-line">{line}</p>
          <div className="garden-tools">
            <GardenShareButton
              label={`${current.label} garden`}
              picture={() =>
                scene && {
                  // the newest sheep is still jumping over the painting: on the picture it stands on the hill
                  scene: hill?.jumper ? { ...scene, things: [...scene.things, sheepJump(m, hill.jumper, garden.season).thing] } : scene,
                  title: current.year ? `My ${current.year} garden` : 'My earlier garden',
                  line: countLine(current, true, garden.season),
                  night,
                  weather: garden.weather,
                }
              }
            />
            <AlbumLink id="garden" label="Garden album" />
          </div>
        </section>
        <p className="visually-hidden" role="status" aria-live="polite">
          {said}
        </p>
      </div>
    </div>
  )
}

const yearName = (y: YearGarden) => (y.year ? `Garden of ${y.year}` : 'Earlier garden')

/** ‹ 2026 ›: to the year before and the year after. At an end the arrow stays, pale; with one year there are none. */
function YearArrows({ years, shown, onYear }: { years: readonly YearGarden[]; shown: YearGarden; onYear: (y: YearGarden) => void }) {
  // the newest year comes first
  const at = years.findIndex((y) => y.year === shown.year)
  const arrow = (to: YearGarden | undefined, sign: string, none: string) => (
    <button type="button" className="btn icon garden-year-step" aria-label={to ? yearName(to) : none} aria-disabled={!to} onClick={() => to && onYear(to)}>
      {sign}
    </button>
  )
  return (
    <div className="garden-years" role="group" aria-label="Garden year">
      {years.length > 1 && arrow(years[at + 1], '‹', 'No older garden')}
      <span className="garden-year">{shown.label}</span>
      {years.length > 1 && arrow(years[at - 1], '›', 'No newer garden')}
    </div>
  )
}
