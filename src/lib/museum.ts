import type { Book } from './library'
import { longDay } from './cottage'
import { seededText } from './surprise'
import { seasonLines } from './villagePage'
import type { Pet } from './creatures/creature'
import { SPECIES, speciesById } from './creatures/species'
import type { SpeciesId, Tier } from './creatures/species'
import type { Season } from './darts/season'
import { meritOf } from './darts/season'
import type { DartsPages } from './darts/pages'
import { fishLook } from './aquarium'
import type { FishKind } from './aquarium'

/**
 * The 🏛️ Village museum (Hanna, 9 December 2026, T-0178): a special building on the village lane
 * that opens once she has ten treasures. A treasure is a shiny creature or a rare-or-rarer one she
 * hatched (still hers), or a darts trophy: a tournament she won, a nine-darter, a year at the top
 * of the Order of Merit. Inside, the Creature hall shows statues on plinths and the Darts hall
 * trophies in glass cabinets; a tap on one reads its plaque. Worked out from what is already
 * saved: nothing new is kept but a "welcome card seen" mark on the device.
 */

/** the museum opens at this many treasures */
export const MUSEUM_AT = 10

/** the tiers that make a creature a treasure by itself (a shiny of any tier is one too) */
export const TREASURE_TIERS: readonly Tier[] = ['rare', 'very rare', 'epic', 'legendary']

export type Hall = 'creature' | 'darts'
export type TreasureKind = 'shiny' | 'rare' | 'tournament' | 'nine-darter' | 'merit'

export interface Treasure {
  id: string
  hall: Hall
  kind: TreasureKind
  /** the plaque's heading: her creature's name, "Worlds 2026", "Nine-darter" */
  name: string
  /** under the name: the creature's species, the trophy's full name */
  sub: string
  /** "Shiny", "Legendary", "Shiny · Epic" (creatures only) */
  tag?: string
  /** YYYY-MM-DD: the day it was hatched or won */
  day: string
  /** how it was earned: "Won the Worlds 2026 with Circe" */
  how: string
  /** a creature's statue */
  species?: SpeciesId
  stage?: Pet['stage']
  shiny?: boolean
  tier?: Tier
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const isTreasureTier = (t: Tier) => TREASURE_TIERS.includes(t)
/** "a rare egg", "an epic egg" */
const anEgg = (t: Tier) => `${/^[aeiou]/.test(t) ? 'an' : 'a'} ${t} egg`

// ---- the Creature hall --------------------------------------------------------------------------

export type MuseumPet = Pick<Pet, 'id' | 'species' | 'shiny' | 'tier' | 'name' | 'hatchDay' | 'stage'>

/** Her shiny creatures and her rare-or-rarer ones, one statue each. */
export function creatureTreasures(pets: readonly MuseumPet[]): Treasure[] {
  return pets
    .filter((p) => p.shiny || isTreasureTier(p.tier))
    .map((p) => {
      const rare = isTreasureTier(p.tier)
      return {
        id: `c-${p.id}`,
        hall: 'creature' as const,
        kind: p.shiny ? ('shiny' as const) : ('rare' as const),
        name: p.name,
        sub: speciesById(p.species).name,
        tag: [p.shiny && 'Shiny', rare && cap(p.tier)].filter(Boolean).join(' · '),
        day: p.hatchDay,
        how: p.shiny ? `Hatched shiny${rare ? ` from ${anEgg(p.tier)}` : ''}. Only a few eggs ever sparkle!` : `Hatched from ${anEgg(p.tier)}`,
        species: p.species,
        stage: p.stage,
        shiny: p.shiny,
        tier: p.tier,
      }
    })
}

// ---- the Darts hall -----------------------------------------------------------------------------

export type MuseumDarts = Pick<Season, 'game' | 'tournaments' | 'rawByDay'>

/** The book she read the most darts pages of from `from` to `to` (her star book of a tournament). */
export function topBook(byDay: DartsPages, from: string, to: string, books: readonly Pick<Book, 'id' | 'title'>[]): string | undefined {
  const sum = new Map<string, number>()
  for (const [day, d] of Object.entries(byDay)) if (day >= from && day <= to) for (const [id, p] of Object.entries(d.books)) sum.set(id, (sum.get(id) ?? 0) + p)
  const best = [...sum].filter(([id, p]) => p > 0 && books.some((b) => b.id === id)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  return best ? books.find((b) => b.id === best[0])?.title : undefined
}

/** Her tournament wins, nine-darters and years at the top of the Order of Merit. */
export function dartsTreasures(darts: MuseumDarts | null | undefined, books: readonly Pick<Book, 'id' | 'title'>[], today: string): Treasure[] {
  if (!darts) return []
  const out: Treasure[] = []
  for (const r of darts.tournaments) {
    if (!r.champion || !r.over) continue
    const year = r.window.end.slice(0, 4)
    const day = (r.ko?.roundDays.at(-1)?.at(-1) ?? r.pl?.finalNight ?? r.window.end) || r.window.end
    const book = topBook(darts.rawByDay, r.window.start, day, books)
    out.push({
      id: `t-${r.window.code}-${r.window.start}`,
      hall: 'darts',
      kind: 'tournament',
      name: `${r.tournament.short} ${year}`,
      sub: `${r.tournament.full} trophy`,
      day,
      how: `Won the ${r.tournament.short} ${year}${book ? ` with ${book}` : ''}`,
    })
  }
  for (const l of darts.game?.legs ?? []) {
    if (l.winner !== 'her') continue
    const nine = l.moments.find((m) => m.kind === 'nine-darter')
    if (!nine) continue
    out.push({
      id: `n-${l.match}-${l.number}`,
      hall: 'darts',
      kind: 'nine-darter',
      name: 'Nine-darter',
      sub: 'A perfect leg',
      day: nine.day,
      how: `A perfect leg in match ${l.match}${l.checkout ? `, checked out with ${l.checkout.title}` : ''}`,
    })
  }
  // a year's Order of Merit is its table on 31 December; only whole years that have ended count
  const firsts = [...darts.tournaments.map((r) => r.window.start), ...(darts.game?.matches ?? []).map((m) => m.start)].filter(Boolean).sort()
  const thisYear = Number(today.slice(0, 4))
  if (firsts.length)
    for (let y = Number(firsts[0].slice(0, 4)); y < thisYear; y++) {
      const m = meritOf(darts.game, darts.tournaments, `${y}-12-31`)
      if (m.points > 0 && m.place === 1)
        out.push({
          id: `m-${y}`,
          hall: 'darts',
          kind: 'merit',
          name: `Order of Merit ${y}`,
          sub: 'Top of the table',
          day: `${y}-12-31`,
          how: `Finished ${y} at the top of the Order of Merit`,
        })
    }
  return out
}

// ---- the whole museum ---------------------------------------------------------------------------

/** Newest first; on one day the Creature hall's before the Darts hall's, then by id. */
export function sortTreasures(list: readonly Treasure[]): Treasure[] {
  return [...list].sort((a, b) => b.day.localeCompare(a.day) || (a.hall === b.hall ? 0 : a.hall === 'creature' ? -1 : 1) || a.id.localeCompare(b.id))
}

export function museumTreasures(input: { pets: readonly MuseumPet[]; darts?: MuseumDarts | null; books: readonly Pick<Book, 'id' | 'title'>[]; today: string }): Treasure[] {
  return sortTreasures([...creatureTreasures(input.pets), ...dartsTreasures(input.darts, input.books, input.today)])
}

/** The museum stands on the lane from ten treasures on. */
export const museumOpen = (treasures: readonly unknown[]) => treasures.length >= MUSEUM_AT

/** The day the museum opened: the day of her tenth treasure (undefined before ten). */
export function museumOpenedOn(treasures: readonly Treasure[]): string | undefined {
  if (!museumOpen(treasures)) return undefined
  return [...treasures].map((t) => t.day).sort()[MUSEUM_AT - 1]
}

export const hallOf = (treasures: readonly Treasure[], hall: Hall) => treasures.filter((t) => t.hall === hall)

/**
 * How many places a hall has: its treasures, with the last row filled up by empty places; a full
 * last row gets one empty place on a new row, so there is always room for the next and the hall
 * grows as it fills. An empty hall shows one row of empty places.
 */
export function hallSlots(count: number, perRow = 4): number {
  const n = Math.max(1, Math.floor(perRow))
  if (count <= 0) return n
  return count % n === 0 ? count + 1 : Math.ceil(count / n) * n
}

/** How many treasures stand side by side: three on a phone, up to five on a wide screen. */
export function museumCols(width: number): number {
  if (width >= 820) return 5
  if (width >= 560) return 4
  return 3
}

/** "7 statues", "1 trophy". */
export function hallLine(hall: Hall, count: number): string {
  if (hall === 'creature') return count === 1 ? '1 statue' : `${count} statues`
  return count === 1 ? '1 trophy' : `${count} trophies`
}

/** The plaque under a treasure: its name, what it is, the day and how it was earned. */
export function plaqueLines(t: Treasure): { title: string; sub: string; day: string; how: string } {
  const verb = t.hall === 'creature' ? 'Hatched' : t.kind === 'merit' ? 'Crowned' : t.kind === 'nine-darter' ? 'Thrown' : 'Won'
  return { title: t.name, sub: t.tag ? `${t.sub} · ${t.tag}` : t.sub, day: `${verb} ${longDay(t.day)}`, how: t.how }
}

/** What a treasure's button says to a screen reader. */
export const treasureLabel = (t: Treasure) => `${t.name}, ${t.sub}${t.tag ? `, ${t.tag}` : ''}. Read its plaque`

// ---- the curator --------------------------------------------------------------------------------

/** The museum's curator: a wise old tortoise. */
export const CURATOR = { name: 'Professor Shellby', animal: 'tortoise' } as const

/** What the curator says, worked out from the museum (and the season and clock lines every resident has). */
export function curatorLines(treasures: readonly Treasure[]): string[] {
  const lines: string[] = []
  if (treasures.length) lines.push(`We have ${treasures.length} treasures now. I count them every morning!`)
  const newest = treasures[0]
  if (newest) lines.push(`Our newest treasure is ${newest.name}. I polished its plaque myself.`)
  const statues = hallOf(treasures, 'creature').length
  const cups = hallOf(treasures, 'darts').length
  if (statues) lines.push(`${hallLine('creature', statues)} in the Creature hall. Mind the plinths!`)
  if (cups) lines.push(`${hallLine('darts', cups)} in the glass cabinets. No fingerprints, please!`)
  lines.push("Take your time. Treasures don't run away, and neither do I.")
  return lines
}

/** The curator's hello: one line, the same all day, a different one tomorrow (like every resident). */
export function curatorHello(input: { treasures: readonly Treasure[]; today: string; hour: number; seasonDay?: string }): string {
  const lines = [...curatorLines(input.treasures), ...seasonLines(input.seasonDay ?? input.today, input.hour)]
  return lines[Math.floor(seededText(`${input.today}|museum`) * lines.length)]
}

/** The welcome card's words, the first time the museum opens on a device. */
export function welcomeLines(count: number): string[] {
  return [
    `You've found ${count} treasures, so the village built a museum to keep them in!`,
    `I'm ${CURATOR.name}, the curator. Your creatures stand in the Creature hall and your darts trophies shine in the Darts hall.`,
    'Tap any treasure to read its plaque.',
  ]
}

// ---- the Night room (T-0225) --------------------------------------------------------------------

/** A sleep read's night creature resting in the Night room's glass case, as it swims in her aquarium (T-0224). */
export interface NightCreature {
  bookId: string
  title: string
  kind: FishKind
  body: string
  fin: string
  accent: string
}

/** The glass case holds this many night creatures: the newest. */
export const NIGHT_CASE_MAX = 9

/** The last night she read a sleep read: a night logged or a finish day ('' when neither). */
const lastNight = (b: Book) => [...Object.entries(b.readingLog ?? {}).filter(([, s]) => s > 0).map(([d]) => d), ...(b.finished ?? [])].sort().at(-1) ?? ''

/**
 * The night creatures in the Night room's case (Hanna, 14 December 2026, T-0225): one for each
 * sleep read she has read in (a night logged, or finished), the same kind and colours as in her
 * aquarium, the most recently read first, at most NIGHT_CASE_MAX. Worked out, never saved.
 */
export function nightCase(books: readonly Book[], sleep: ReadonlySet<string>): NightCreature[] {
  return books
    .filter((b) => sleep.has(b.id))
    .map((b) => ({ b, last: lastNight(b) }))
    .filter((x) => x.last)
    .sort((x, y) => y.last.localeCompare(x.last) || x.b.title.localeCompare(y.b.title))
    .slice(0, NIGHT_CASE_MAX)
    .map(({ b }) => {
      const look = fishLook(b.id, true)
      return { bookId: b.id, title: b.title, kind: look.kind, ...look.colours }
    })
}

/** The line on the Night room's sign. */
export function nightLine(count: number): string {
  if (count === 0) return 'Read a sleep read and its night creature comes to rest here.'
  return count === 1 ? '1 night creature resting by the lamp' : `${count} night creatures resting by the lamp`
}

// ---- dev-only preview ---------------------------------------------------------------------------

/**
 * The treasures `?museum=all` lends the museum on the dev server (never saved, never in a build):
 * eight statues and five trophies over the last year, named after her (demo) books.
 */
export function previewTreasures(books: readonly Pick<Book, 'title'>[], today: string): Treasure[] {
  const at = (back: number) => {
    const d = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10) - back))
    return d.toISOString().slice(0, 10)
  }
  const title = (i: number) => books[i % Math.max(1, books.length)]?.title ?? 'a good book'
  const names = ['Pip', 'Juniper', 'Biscuit', 'Moss', 'Clementine', 'Fig', 'Willow', 'Pebble']
  const picks = SPECIES.filter((s) => isTreasureTier(s.tier)).slice(0, 6)
  const pets: MuseumPet[] = [
    ...picks.map((s, i) => ({ id: `preview-${s.id}`, species: s.id, shiny: i === 2, tier: s.tier, name: names[i], hatchDay: at(20 + i * 40), stage: i % 3 === 0 ? ('grown' as const) : ('young' as const) })),
    ...SPECIES.slice(0, 2).map((s, i) => ({ id: `preview-shiny-${s.id}`, species: s.id, shiny: true, tier: s.tier, name: names[6 + i], hatchDay: at(9 + i * 90), stage: 'baby' as const })),
  ]
  const year = Number(today.slice(0, 4))
  const darts: Treasure[] = [
    { id: 'preview-t-w', hall: 'darts', kind: 'tournament', name: `Worlds ${year}`, sub: 'World Championship trophy', day: at(330), how: `Won the Worlds ${year} with ${title(0)}` },
    { id: 'preview-t-m', hall: 'darts', kind: 'tournament', name: `World Matchplay ${year}`, sub: 'World Matchplay trophy', day: at(140), how: `Won the World Matchplay ${year} with ${title(1)}` },
    { id: 'preview-t-p', hall: 'darts', kind: 'tournament', name: `Premier League ${year}`, sub: 'Premier League trophy', day: at(190), how: `Won the Premier League ${year} with ${title(2)}` },
    { id: 'preview-n', hall: 'darts', kind: 'nine-darter', name: 'Nine-darter', sub: 'A perfect leg', day: at(60), how: `A perfect leg in match 4, checked out with ${title(3)}` },
    { id: 'preview-m', hall: 'darts', kind: 'merit', name: `Order of Merit ${year - 1}`, sub: 'Top of the table', day: `${year - 1}-12-31`, how: `Finished ${year - 1} at the top of the Order of Merit` },
  ]
  return sortTreasures([...creatureTreasures(pets), ...darts])
}
