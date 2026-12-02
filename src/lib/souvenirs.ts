import type { Book } from './library'
import { MAP_COUNTRY_SET } from './mapCountries'
import { finished, placesOf } from './places'
import { isUpNext } from './upNext'
import { shelfKind } from './bookLooks'

/**
 * Souvenirs tucked in books (BOOKS B, Hanna, 29 November 2026), drawn only, nothing saved:
 * - a postcard from the country a read book is set in, when that is not the Netherlands;
 * - a torn scrap of an old map for a read book set in a made-up world;
 * - a pressed flower in a romance or cosy book she rated 4 or 5 stars;
 * - a tiny bookshop receipt in a book she bought from her wishlist.
 * At most one per book, and a bookmark (reading, paused, put aside) or the Up next ribbon comes
 * first. Only paper books (there are pages to tuck it between); never a wish. One switch in the 🎨
 * panel turns them all on or off.
 */

export type SouvenirKind = 'postcard' | 'map' | 'flower' | 'receipt'

export interface Souvenir {
  kind: SouvenirKind
  /** the postcard's country */
  country?: string
}

const HOME = 'Netherlands'
const COSY = /romance|romantasy|cosy|cozy|feel[- ]?good/i

/** `digital`: the shelf's digital look (an e-reader or CD case has none); off, every book is paper (Hanna, 2 Dec). */
export function souvenirOf(book: Book, digital = true): Souvenir | undefined {
  if (book.wish || shelfKind(book, digital) !== 'paper') return undefined
  // the bookmark and the ribbon come first
  if (book.status === 'reading' || book.status === 'paused' || book.status === 'dnf' || isUpNext(book)) return undefined
  if (finished(book) && book.places?.length) {
    const { countries, imaginary } = placesOf(book.places, MAP_COUNTRY_SET)
    const abroad = countries.find((c) => c !== HOME)
    if (abroad) return { kind: 'postcard', country: abroad }
    if (imaginary.length) return { kind: 'map' }
  }
  if ((book.rating ?? 0) >= 4 && book.genres?.some((g) => COSY.test(g))) return { kind: 'flower' }
  if (book.wasWished) return { kind: 'receipt' }
  return undefined
}
