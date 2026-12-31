import { DAY_KINDS, FISH_PALETTES, GOLDEN, NIGHT_KINDS } from '../fishKinds'
import type { FishColours, FishKind } from '../fishKinds'
import { TOYS_ART } from './toyArt'
import { VILLAGER_COLOURS } from './villagerColours'

/**
 * The pictures of the villagers, the aquarium and the bookshop's customers (T-0277, D-0170): round 3D
 * toys rendered beforehand by `scripts/render-toys.mjs`. The offline worker (public/sw.js) keeps the
 * folder for good, so the address carries the version. Free of three.js.
 */
export const toySrc = (name: string) => `/toys/${name}.webp?v=${TOYS_ART}`

export const villagerSrc = (animal: string, round: number, wave = false) => {
  const a = VILLAGER_COLOURS[animal] ? animal : 'mouse'
  return toySrc(`${a}-${round % VILLAGER_COLOURS[a].length}-${wave ? 'wave' : 'stand'}`)
}

/** A villager with a book in its paws; the cover's own picture lies over it in the book's colour. */
export const readsSrc = (animal: string, round: number) => villagerSrc(animal, round).replace('-stand', '-reads')

/** A fish's picture by its colours; none for colours the toys don't have. */
export function fishSrc(kind: FishKind, { body, fin, accent }: FishColours, asleep = false): string | undefined {
  const same = (c: FishColours) => c.body === body && c.fin === fin && c.accent === accent
  const n = FISH_PALETTES[kind].findIndex(same)
  const look = n >= 0 ? n : same(GOLDEN) ? 'gold' : null
  return look === null ? undefined : toySrc(`${kind}-${look}${asleep ? '-asleep' : ''}`)
}

/**
 * The bookshop's customers (Hanna, 31 December 2026: "A", animals in coats), back to front: where each
 * stands while the shop is still (its feet, in the drawing's units), how tall its picture's figure is and
 * how it stands there.
 */
export const SHOP_ANIMALS = [
  { animal: 'fox', round: 1, coat: '#7f95b5', at: [112, 65], tall: 21, turn: 0.9, pose: { step: 1 } },
  { animal: 'bear', round: 0, coat: '#93ac8c', at: [95, 69], tall: 22, turn: 0.35, pose: { wave: true } },
  { animal: 'rabbit', round: 0, coat: '#a591bb', at: [50, 73], tall: 23, turn: -0.35, pose: { hold: '#b85a3a' } },
  { animal: 'cat', round: 1, coat: '#bd987a', at: [122, 70.4], tall: 22.6, turn: 0.8, pose: { hold: '#3f6b8a', step: 0.7 } },
] as const

/**
 * Where the pictures of the two dogs lie in the drawing: the shop's own on the rug, hers when she visits, by
 * the door. The customers' way (`toys/ShopStage.ts`) goes round both.
 */
export const SHOP_DOGS = {
  nap: { x: 71.5, y: 61, w: 17, h: 11.3 },
  visit: { x: 131.3, y: 61.4, w: 20.2, h: 15.5 },
} as const

/** Every picture there is, with the job that renders it (`scripts/toys-art/render.js`). */
export function toyJobs(): Array<[name: string, job: string, ...args: unknown[]]> {
  const four = [0, 1, 2, 3]
  return [
    ...Object.entries(VILLAGER_COLOURS).flatMap(([animal, rounds]) => rounds.flatMap((_, r) => [false, true].map((wave): [string, string, ...unknown[]] => [`${animal}-${r}-${wave ? 'wave' : 'stand'}`, 'villager', animal, r, wave]))),
    // a villager with her book, the cover that takes its colour, the book lying open and the cat beside it (T-0295)
    ...Object.entries(VILLAGER_COLOURS).flatMap(([animal, rounds]) => rounds.map((_, r): [string, string, ...unknown[]] => [`${animal}-${r}-reads`, 'reads', animal, r])),
    ['reads-cover', 'readscover'],
    ...(['sand', 'sofa'] as const).flatMap((where) => [false, true].map((cover): [string, string, ...unknown[]] => [`book-${where}${cover ? '-cover' : ''}`, 'openbook', where, cover])),
    ['cat-sofa', 'catsofa'],
    ...SHOP_ANIMALS.map((_, i): [string, string, number] => [`customer-${i}`, 'customer', i]),
    ['customer-sitting', 'sitting'],
    ['cat-nap', 'catnap'],
    ['dog-nap', 'dognap'],
    ['dog-visit', 'visitor'],
    ...[...DAY_KINDS, ...NIGHT_KINDS].flatMap((kind) => {
      const day = (DAY_KINDS as readonly string[]).includes(kind)
      const looks: Array<number | string> = [...FISH_PALETTES[kind].keys(), ...(day ? ['gold'] : [])]
      return looks.flatMap((look) => (day ? [false, true] : [false]).map((asleep): [string, string, ...unknown[]] => [`${kind}-${look}${asleep ? '-asleep' : ''}`, 'fish', kind, look, asleep]))
    }),
    ...['plant', 'night', 'shell', 'star'].flatMap((what) => four.map((n): [string, string, number] => [`${what}-${n}`, what, n])),
    ...['chest', 'castle', 'diver', 'sand'].map((what): [string, string] => [what, what]),
  ]
}
