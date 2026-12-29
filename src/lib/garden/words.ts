import type { Garden, Plant, YearGarden } from './garden'
import { SEASON_ICON, SEASON_LABEL } from './seasons'
import type { Season } from './seasons'
import { itemSpec } from './numbers'
import type { GardenItemId } from './numbers'
import { WEATHER_LINE } from './weather'
import type { GardenWeather } from './weather'
import { arrivalLines, scenerySpec } from './scenery'
import type { SceneryId } from './scenery'
import { markOf } from './path'
import { CORNERS } from './mapShape'
import type { Corner } from './mapShape'
import type { Newness } from './seen'
import type { GardenPath, Stone } from './path'

/**
 * Every word the garden says (T-0061 … T-0065). No hint texts (D-0014): the
 * lines here are labels, the state of the garden, and what a screen reader
 * hears instead of the picture.
 */

const HERE = ['Upper left', 'Upper right', 'Lower right', 'Lower left'] as const
const plantCount = (n: number) => `${n} plant${n === 1 ? '' : 's'}`

/** "Summer corner"; in the garden of books without a day the corners have no season: "Lower right corner". */
export const cornerName = (corner: Corner, earlier = false) => `${earlier ? HERE[corner] : SEASON_LABEL[CORNERS[corner]]} corner`
/** A corner's list, for a screen reader: "Summer corner, 33 plants". */
export const cornerLabel = (corner: Corner, n: number, earlier = false) => `${cornerName(corner, earlier)}, ${plantCount(n)}`
/** "in Summer", at the foot of a plant's card. */
export const cornerPlace = (corner: Corner, earlier = false) => (earlier ? 'in this corner' : `in ${SEASON_LABEL[CORNERS[corner]]}`)

const extras = (p: Plant): string[] => [
  ...(p.growth < 0.2 ? ['still a sprout'] : []),
  ...(p.night ? ['night-blooming'] : []),
  ...(p.reads === 2 ? ['read twice'] : p.reads > 2 ? [`read ${p.reads} times`] : []),
]
/** What the card says of a plant: "Rose · finished 14 May · read twice". */
export const plantDetails = (p: Plant) => [p.kind.name, ...(p.since ? [`finished ${dayWords(p.since)}`] : []), ...extras(p)].join(' · ')
/** What a screen reader says of a plant: "Rose, Beach Read, finished 14 May, new". */
export const plantSpoken = (p: Plant, news?: Newness) =>
  [p.kind.name, p.book.title, ...(p.since ? [`finished ${dayWords(p.since)}`] : []), ...(news === 'new' ? ['new'] : news ? ['has grown'] : []), ...extras(p)].join(', ')

/** The path, for a screen reader: "Path of 2026: 344 reading days, 61 gold stones". */
export function pathLabel(year: number, path: GardenPath | null | undefined): string {
  const days = path?.stones.length ?? 0
  const gold = path?.gold ?? 0
  return `Path of ${year}: ${days} reading day${days === 1 ? '' : 's'}, ${gold} gold stone${gold === 1 ? '' : 's'}`
}

export const seasonChip = (season: Season) => `${SEASON_ICON[season]} ${SEASON_LABEL[season]}`

/** "Garden stones, a fence and a brook." — the scenery standing in the garden, for a screen reader. */
export function sceneryLine(ids: readonly SceneryId[]): string {
  if (!ids.length) return ''
  const names = ids.map((id) => withArticle(scenerySpec(id).name.toLowerCase()))
  return `${list(names).replace(/^./, (c) => c.toUpperCase())}.`
}

/**
 * "114 plants · 12 in bloom · 212 stones" (T-0135 Design §5). A year with stones and no plants
 * yet says only "212 stones". `stones` false leaves the path out (the dashboard block).
 */
export function countLine(year: YearGarden, stones = true, season?: Season): string {
  const n = year.plants.length
  const s = stones ? (year.path?.stones.length ?? 0) : 0
  const path = s > 0 ? `${s} stone${s === 1 ? '' : 's'}` : ''
  if (n === 0 && path) return path
  // in winter so much of the garden flowers by itself that the number would look wrong beside it
  return [`${n} plant${n === 1 ? '' : 's'}`, season === 'winter' ? '' : `${year.blooming} in bloom`, path].filter(Boolean).join(' · ')
}

/**
 * "A path of 212 stones, 31 gold, 2 lanterns and 9 benches." — parts with none are left out.
 * `benches` are the ones standing on the map (D-0155 §6): at most one a month.
 */
export function pathSentence(path: GardenPath | null | undefined, benches = 0): string {
  const n = path?.stones.length ?? 0
  if (!path || n === 0) return ''
  const parts: string[] = []
  if (path.gold) parts.push(`${path.gold} gold`)
  if (path.lanterns) parts.push(`${path.lanterns} lantern${path.lanterns === 1 ? '' : 's'}`)
  if (benches) parts.push(`${benches} bench${benches === 1 ? '' : 'es'}`)
  return `A path of ${n} stone${n === 1 ? '' : 's'}${parts.length ? `, ${list(parts)}` : ''}.`
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "3 March". */
export const dayWords = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1] ?? ''}`

/** "3 to 4 March", "30 March to 2 April", or "3 March" for one day. */
export function dayRange(first: string, last: string): string {
  if (first === last) return dayWords(first)
  if (first.slice(0, 7) === last.slice(0, 7)) return `${Number(first.slice(8, 10))} to ${dayWords(last)}`
  return `${dayWords(first)} to ${dayWords(last)}`
}

/**
 * A gold stone's button name (T-0135 Design §6): "Gold stone, 3 March: The Hobbit", "Gold
 * stones, 3 to 4 March: The Hobbit and Dune", and ", series finished: Middle-earth" with a lantern.
 */
export function goldLabel(stones: readonly Stone[]): string {
  const sorted = [...stones].sort((a, b) => a.day.localeCompare(b.day))
  const first = sorted[0].day
  const last = sorted[sorted.length - 1].day
  const titles = sorted.flatMap((s) => (markOf(s, 'gold')?.books ?? []).map((b) => b.title))
  const series = sorted.flatMap((s) => markOf(s, 'lantern')?.series ?? [])
  const head = sorted.length > 1 ? `Gold stones, ${dayRange(first, last)}` : `Gold stone, ${dayWords(first)}`
  // a golden note (T-0156 Design A5): she read and practised that day
  const note = sorted.some((s) => markOf(s, 'note')) ? ', golden note' : ''
  return `${head}: ${list(titles)}${series.length ? `, series finished: ${list([...series])}` : ''}${note}`
}

/** "Next: a pond at 25 books (6 to go)", or that she has them all. */
export function nextLine(garden: Garden): string {
  if (!garden.next) return 'Every garden item unlocked.'
  const { name, books, toGo } = garden.next
  return `Next: ${withArticle(name.toLowerCase())} at ${books} books (${toGo} to go)`
}

/** "a bench", "lanterns": a plural item takes no article. */
export const withArticle = (name: string) => (name.endsWith('s') ? name : `a ${name}`)

const list = (parts: string[]): string =>
  parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`

/**
 * The whole garden in one sentence, for a screen reader instead of the picture
 * (T-0061 §5): "Your 2026 garden in winter: 114 plants, 12 in bloom,
 * with a bench, a pond and a greenhouse."
 *
 * The day's weather and the scenery that has arrived are said here too
 * (D-0083), so what she hears is what she would have seen.
 */
export function gardenSentence(year: YearGarden, season: Season, weather?: GardenWeather, scenery: readonly SceneryId[] = [], items: readonly GardenItemId[] = []): string {
  const n = year.plants.length
  const where = year.year === 0 ? 'Your earlier garden' : `Your ${year.year} garden`
  const sky = weather ? `, with ${WEATHER_LINE[weather]}` : ''
  if (n === 0) return `${where} in ${SEASON_LABEL[season].toLowerCase()}${sky}: nothing planted yet.`
  const parts = [plantCount(n), `${year.blooming} in bloom`]
  // at most three items: ten of them read as a list, not as a garden
  const own = items.slice(0, 3).map((i) => withArticle(itemSpec(i).name.toLowerCase()))
  if (own.length) parts.push(`with ${list(own)}`)
  const around = sceneryLine(scenery)
  return `${where} in ${SEASON_LABEL[season].toLowerCase()}${sky}: ${parts.join(', ')}.${around ? ` ${around}` : ''}`
}

/** "A pond now stands in the garden.": what her reading has brought since she last looked. */
export function arrivedLine(items: readonly GardenItemId[], scenery: readonly SceneryId[]): string {
  // the path is always there
  const own = items.filter((i) => i !== 'path')
  const n = own.length + scenery.length
  if (n > 2) return `${n} new things have arrived in the garden.`
  const says = own.map((i) => {
    const name = itemSpec(i).name.toLowerCase()
    return `${withArticle(name).replace(/^./, (c) => c.toUpperCase())} now stand${name.endsWith('s') ? '' : 's'} in the garden.`
  })
  return [...says, arrivalLines(scenery)].filter(Boolean).join(' ')
}

/**
 * The one line under the garden (T-0289 Design §1): how many plants there are, and the first thing there is
 * to say. It never says that a job waits, and never counts them (D-0156).
 */
export function gardenLine(garden: Garden, year: YearGarden, says: readonly string[]): string {
  const n = year.plants.length
  const first = says.find(Boolean) ?? ''
  if (n) return [plantCount(n), first].filter(Boolean).join(' · ')
  return [garden.plants ? EMPTY_YEAR : EMPTY_GARDEN, first].filter(Boolean).join(' ')
}

export const EMPTY_GARDEN = 'Finish a book and the first plant appears.'
export const EMPTY_YEAR = 'No plants yet.'
