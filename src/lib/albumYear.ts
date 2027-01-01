import type { Book } from './library'
import { localDay } from './library'
import type { AlbumCounts } from './albums'
import { bingoAlbum } from './bingoAlbum'
import { starSky } from './stars/starSky'
import { CONSTELLATIONS } from './stars/constellations'
import { RARE_SHEEP, allSheep } from './garden/sheep'
import { quiltAlbum } from './night/quilt'
import { shelfTreasures } from './shelfTreasures'
import { christmasDays } from './christmas'
import { celebrationCollection } from './celebrationExtras'
import type { CelebrationSettings } from './celebrations'
import { village } from './cottage'
import { yearAlbum } from './garden/album'

/**
 * What came into her albums in one year (the year story's album shelf, Hanna 5 Dec 2026), for the
 * albums that are worked out from her books alone: garden pictures, bingo cards, stars, rare sheep,
 * quilt squares, souvenirs, celebration keepsakes and cottages. Creatures, postcards, trophies and
 * garden finds live in her choices and extras, so the caller adds them when it has them.
 */
export function albumYearCounts(
  books: Book[],
  year: number,
  today = localDay(),
  opts: { swaps?: ReadonlyMap<string, string>; celebrations?: CelebrationSettings } = {},
): AlbumCounts {
  const inYear = (day: string | undefined) => !!day && day.startsWith(`${year}-`)
  const out: AlbumCounts = {}
  const put = (id: keyof AlbumCounts, have: number, total?: number) => {
    if (have > 0) out[id] = total ? { have, total } : { have }
  }

  // a garden grows only in a year she finished books in
  if (books.some((b) => (b.finished ?? []).some(inYear))) put('garden', yearAlbum(books, null, year, today).length, 4)
  put('bingo', bingoAlbum(books, today, opts.swaps).filter((c) => c.year === year).length)
  // by the sky's year, like the story's own sky slide: December's belong to the next year's winter (D-0176)
  put('stars', starSky(books, today).finished.filter((l) => l.year === year).length, CONSTELLATIONS.length)
  const rare = new Set(allSheep(books, today).filter((s) => s.kind !== 'white' && inYear(s.day)).map((s) => s.kind))
  put('sheep', rare.size, RARE_SHEEP.length)
  const quilt = quiltAlbum(books, today).find((q) => q.year === year && q.sheep > 0)
  put('quilts', quilt?.squares.length ?? 0, 12)
  put('souvenirs', shelfTreasures(books).filter((t) => inYear(t.day)).length)
  const keepsakes = celebrationCollection(christmasDays(books), today, opts.celebrations ?? {}).find((g) => g.year === year)
  if (keepsakes) put('celebrations', keepsakes.entries.filter((e) => e.state === 'found').length, keepsakes.entries.length)
  put('village', village(books, today).done.filter((c) => inYear(c.finishedOn)).length)
  return out
}
