import type { Garden } from './garden'
import { growthOf } from './garden'
import type { AlbumPage } from './album'
import { pageLine } from './album'
import { GARDEN_ITEMS } from './numbers'
import { inCorners, mapGarden, warmCorner } from './mapLayout'
import type { Corner } from './mapShape'
import { gardenScene } from './mapThings'
import type { GardenScene } from './mapThings'
import { hasMark } from './path'
import { readingSoFar, sceneryFor } from './scenery'
import { gardenPicture } from '../gardenShare'

/**
 * A garden album page as a picture (Garden part 2, T-0288 Design §10): the phone's map as the garden was
 * on the season's last day, by the same painter as the page. Worked out from her books each time, so it
 * can always be painted again.
 */

/** The year's garden as it was on the page's day: the plants of then at the size of then, the stones laid by then. */
export function gardenThen(garden: Garden, page: AlbumPage) {
  const year = garden.years.find((y) => y.year === page.year)
  const stones = (year?.path?.stones ?? []).filter((s) => s.day <= page.day)
  const days = stones.map((s) => s.day)
  const plants = (year?.plants ?? [])
    .filter((p) => p.since && p.since <= page.day)
    .map((p) => {
      const reads = (p.book.finished ?? []).filter((d) => d <= page.day).length
      return { ...p, growth: growthOf(p.since, days, Object.keys(p.book.readingLog ?? {}).length > 0), reads: Math.max(1, reads) }
    })
  const everything = garden.years.flatMap((y) => y.plants)
  const finished = everything.filter((p) => !p.since || p.since <= page.day).length
  const so = readingSoFar(
    finished,
    garden.years.reduce((n, y) => n + (y.path?.stones ?? []).filter((s) => s.day <= page.day).length, 0),
  )
  return {
    year: page.year,
    plants,
    stones,
    // what she had unlocked by then stands there by itself (D-0156), a seasonal item in its season
    items: GARDEN_ITEMS.filter((i) => finished >= i.books && (!i.season || i.season === page.season)).map((i) => i.id),
    scenery: sceneryFor(so),
    corner: { tree: page.tree, pond: page.pond, bench: null },
  }
}

/** Everything on a page's picture. */
export async function snapshotScene(garden: Garden, page: AlbumPage): Promise<GardenScene> {
  const then = gardenThen(garden, page)
  // the places come in short goes, so the album stays quick to turn
  const counts = inCorners(then).map((l) => l.length)
  for (let c = 0; c < 4; c++) while (!warmCorner('tall', c as Corner, counts[c])) await new Promise((r) => setTimeout(r, 0))
  const repaired = new Set(then.stones.filter((s) => hasMark(s, 'shield')).map((s) => s.day))
  const map = mapGarden('tall', { year: then.year, plants: then.plants, days: then.stones.map((s) => s.day), repaired })
  return gardenScene({ map, year: then.year, season: page.season, corner: then.corner, stones: then.stones, items: then.items, scenery: then.scenery })
}

/** The page as a picture, or null where the device can't draw. `width` smaller for one she only looks at. */
export async function snapshotBlob(garden: Garden, page: AlbumPage, width?: number): Promise<Blob | null> {
  if (!document.createElement('canvas').getContext('2d')) return null
  return gardenPicture({ scene: await snapshotScene(garden, page), title: page.label, line: `My reading garden · ${pageLine(page)}`, width })
}
