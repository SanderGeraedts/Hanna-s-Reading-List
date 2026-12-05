/**
 * Surprise buildings (Hanna, 5 December 2026): about one in five new building plots turns out to be
 * something other than a cottage: a bookshop, a bakery, a windmill, a lighthouse, a flower shop or a
 * post office. Which plots do is fixed by the plot's number (nothing is saved), and only plots begun
 * on or after SURPRISE_FROM can be one, so every cottage she had already started stays a cottage.
 *
 * The first 10 pieces look just like a cottage's; then a "Coming soon" sign goes up and the last 10
 * pieces are the building's own. A finished building gets a villager: a felt animal with a taste in
 * books, who suggests a book from her pile now and then (villagers.ts).
 *
 * No imports, so cottage.ts can use it freely.
 */

/** The first day a new plot can be a surprise building (the day Hanna chose them). */
export const SURPRISE_FROM = '2026-12-05'

/** Roughly one plot in this many is a surprise. */
export const SURPRISE_ONE_IN = 5

/** The pieces a surprise building shares with a cottage, before the "Coming soon" sign. */
export const SHARED_PIECES = 10

export type BuildingKind = 'library' | 'bakery' | 'windmill' | 'lighthouse' | 'flowershop' | 'postoffice'

/** What a villager likes to suggest. */
export type Taste = 'oldest' | 'shortest' | 'series' | 'random' | 'seasonal' | 'author'

export const TASTES: readonly Taste[] = ['oldest', 'shortest', 'series', 'random', 'seasonal', 'author']

export interface Piece {
  id: string
  label: string
}

export interface BuildingInfo {
  kind: BuildingKind
  /** "the bookshop" */
  name: string
  /** the word on its sign */
  sign: string
  /** its 10 own pieces, after the shared ones */
  pieces: readonly Piece[]
  villager: { first: string; animal: string; taste: Taste; cousins: readonly string[] }
  /** what its villager leaves in the window when she finishes a book they suggested */
  keepsake: { one: string; many: string }
}

const p = (kind: string, list: Array<[string, string]>): Piece[] => list.map(([id, label]) => ({ id: `${kind}-${id}`, label }))

export const BUILDINGS: Readonly<Record<BuildingKind, BuildingInfo>> = {
  library: {
    kind: 'library',
    name: 'the bookshop',
    sign: 'BOOKS',
    pieces: p('library', [
      ['awning', 'a striped awning'],
      ['sign', 'the BOOKS sign'],
      ['books-left', 'books in the window'],
      ['books-right', 'more books in the window'],
      ['cart', 'a cart of books'],
      ['bench', 'a reading bench'],
      ['lamp', 'a lamp post'],
      ['path', 'the garden path'],
      ['pots', 'flower pots'],
      ['bunting', 'bunting'],
    ]),
    villager: { first: 'Olive', animal: 'owl', taste: 'oldest', cousins: ['Ivy', 'Barnaby', 'Luna'] },
    keepsake: { one: 'a little book', many: 'little books' },
  },
  bakery: {
    kind: 'bakery',
    name: 'the bakery',
    sign: 'BAKERY',
    pieces: p('bakery', [
      ['awning', 'a striped awning'],
      ['sign', 'the BAKERY sign'],
      ['bread', 'loaves in the window'],
      ['cakes', 'cakes in the window'],
      ['puff', 'a warm puff from the oven'],
      ['table', 'a little tea table'],
      ['teapot', 'a teapot sign'],
      ['path', 'the garden path'],
      ['pots', 'flower pots'],
      ['bunting', 'bunting'],
    ]),
    villager: { first: 'Hazel', animal: 'hedgehog', taste: 'shortest', cousins: ['Conker', 'Nutmeg', 'Prickles'] },
    keepsake: { one: 'a fresh loaf', many: 'fresh loaves' },
  },
  windmill: {
    kind: 'windmill',
    name: 'the windmill',
    sign: 'MILL',
    pieces: p('windmill', [
      ['hub', 'the sail hub'],
      ['sails-a', 'the first sails'],
      ['sails-b', 'the other sails'],
      ['sign', 'the MILL sign'],
      ['sacks', 'sacks of flour'],
      ['barrow', 'a wheelbarrow'],
      ['fence', 'a little fence'],
      ['path', 'the garden path'],
      ['flowers', 'flowers'],
      ['vane', 'a weather vane'],
    ]),
    villager: { first: 'Milo', animal: 'mouse', taste: 'series', cousins: ['Poppy', 'Crumb', 'Tilly'] },
    keepsake: { one: 'a little flour sack', many: 'little flour sacks' },
  },
  lighthouse: {
    kind: 'lighthouse',
    name: 'the lighthouse',
    sign: 'LIGHT',
    pieces: p('lighthouse', [
      ['base', 'the tower'],
      ['top', 'the top of the tower'],
      ['stripes', 'red stripes'],
      ['gallery', 'the gallery rail'],
      ['lantern', 'the lantern room'],
      ['dome', 'the dome'],
      ['beam', 'the light'],
      ['rocks', 'rocks and waves'],
      ['buoy', 'a lifebuoy'],
      ['gull', 'a seagull'],
    ]),
    villager: { first: 'Seb', animal: 'seal', taste: 'random', cousins: ['Pearl', 'Finn', 'Marina'] },
    keepsake: { one: 'a seashell', many: 'seashells' },
  },
  flowershop: {
    kind: 'flowershop',
    name: 'the flower shop',
    sign: 'FLOWERS',
    pieces: p('flowershop', [
      ['awning', 'a striped awning'],
      ['sign', 'the FLOWERS sign'],
      ['buckets-left', 'buckets of flowers'],
      ['buckets-right', 'more buckets of flowers'],
      ['baskets', 'hanging baskets'],
      ['boxes', 'window boxes'],
      ['roses', 'climbing roses'],
      ['can', 'a watering can'],
      ['path', 'the garden path'],
      ['bunting', 'bunting'],
    ]),
    villager: { first: 'Rosie', animal: 'rabbit', taste: 'seasonal', cousins: ['Clover', 'Daisy', 'Bramble'] },
    keepsake: { one: 'a flower pot', many: 'flower pots' },
  },
  postoffice: {
    kind: 'postoffice',
    name: 'the post office',
    sign: 'POST',
    pieces: p('postoffice', [
      ['awning', 'a striped awning'],
      ['sign', 'the POST sign'],
      ['postbox', 'a red postbox'],
      ['parcels', 'a stack of parcels'],
      ['letters', 'letters in the window'],
      ['flag', 'a flag'],
      ['clock', 'a clock'],
      ['bench', 'a bench'],
      ['path', 'the garden path'],
      ['lamp', 'a lamp post'],
    ]),
    villager: { first: 'Basil', animal: 'badger', taste: 'author', cousins: ['Bertie', 'Mabel', 'Jasper'] },
    keepsake: { one: 'a stamped letter', many: 'stamped letters' },
  },
}

/** The order the surprises come in (fixed): each once before any comes back. */
export const BUILDING_ORDER: readonly BuildingKind[] = ['library', 'windmill', 'bakery', 'lighthouse', 'postoffice', 'flowershop']

/** A number from 0 (incl.) to 1 (excl.) that is always the same for the same `n`. */
export function seeded(n: number): number {
  let x = (Math.floor(n) + 0x9e3779b9) | 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  x ^= x >>> 16
  return (x >>> 0) / 4294967296
}

/** The same, for a word (a day, a book id). */
export function seededText(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return seeded(h)
}

/** Does plot `index` (0 for her first) come up as a surprise, if it began late enough? Fixed per plot. */
export const surpriseRoll = (index: number) => index > 0 && seeded(index * 13 + 5) < 1 / SURPRISE_ONE_IN

/** The building of the `nth` surprise (0 first): each kind once, then round two in new colours, … */
export function surpriseBuilding(nth: number): { kind: BuildingKind; round: number } {
  const i = Math.max(0, Math.floor(nth))
  return { kind: BUILDING_ORDER[i % BUILDING_ORDER.length], round: Math.floor(i / BUILDING_ORDER.length) }
}

export interface VillagerInfo {
  /** "Olive the owl", or "Ivy the owl" for a cousin */
  name: string
  first: string
  animal: string
  /** "Olive's cousin" from round two on */
  cousinOf?: string
  taste: Taste
  kind: BuildingKind
  round: number
}

/** The villager of a building: the first of its kind, or a cousin (own name, own taste) when it comes back. */
export function villagerOf(kind: BuildingKind, round: number): VillagerInfo {
  const v = BUILDINGS[kind].villager
  const r = Math.max(0, Math.floor(round))
  const first = r === 0 ? v.first : v.cousins[(r - 1) % v.cousins.length]
  const taste = TASTES[(TASTES.indexOf(v.taste) + r) % TASTES.length]
  return { name: `${first} the ${v.animal}`, first, animal: v.animal, ...(r > 0 && { cousinOf: `${v.first}'s cousin` }), taste, kind, round: r }
}

/** What a taste sounds like, after the villager's first name. */
export const TASTE_LINE: Readonly<Record<Taste, string>> = {
  oldest: 'loves the book that has waited longest on your pile',
  shortest: 'likes a short, sweet read',
  series: 'wants to know what happens next in a series you have started',
  random: 'brings you a surprise from your pile',
  seasonal: 'picks a book that suits the season',
  author: 'suggests more by the author you finished last',
}

/** "Coming soon: the windmill!" */
export const comingSoon = (kind: BuildingKind) => `Coming soon: ${BUILDINGS[kind].name}!`

/** "Olive the owl opened the bookshop!" */
export const openedLine = (v: VillagerInfo) => `${v.name} opened ${BUILDINGS[v.kind].name}!`
