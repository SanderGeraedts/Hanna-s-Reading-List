/**
 * Her dog's outfits (Hanna, 3 December 2026): earned only, never bought. Five pastel bandanas at
 * friendship levels, a raincoat after her first finished walking route and a Christmas sweater from
 * Advent door 24. What she has earned is worked out from what is already saved (friendship points,
 * finished routes, her reading days); only her pick is saved, as one letter `o` in the dog key.
 *
 * Some go on by themselves: the raincoat on a rainy walk (once earned), a tiny darts bandana on
 * darts days, a little Piet cap on 5 December and a bow tie on her concert days (always, not
 * outfits to earn). Otherwise she wears her pick.
 */

export type OutfitKind = 'bandana' | 'coat'
export interface Outfit {
  letter: string
  name: string
  kind: OutfitKind
  /** the main pastel */
  colour: string
  /** how she earns it, for the locked chip */
  how: string
}

/** The five bandanas' friendship levels (of 10), lilac first. */
export const BANDANA_LEVELS: ReadonlyArray<readonly [string, number]> = [
  ['l', 2],
  ['m', 4],
  ['p', 6],
  ['u', 8],
  ['k', 10],
]

export const OUTFITS: readonly Outfit[] = [
  { letter: 'l', name: 'Lilac bandana', kind: 'bandana', colour: '#c8b1ee', how: 'At Getting to know you' },
  { letter: 'm', name: 'Mint bandana', kind: 'bandana', colour: '#a6dfc4', how: 'At Walk pals' },
  { letter: 'p', name: 'Peach bandana', kind: 'bandana', colour: '#f6c4a3', how: 'At Cuddle crew' },
  { letter: 'u', name: 'Baby blue bandana', kind: 'bandana', colour: '#a8cbf2', how: 'At Inseparable' },
  { letter: 'k', name: 'Pink bandana', kind: 'bandana', colour: '#f4b6cf', how: 'At Best friend' },
  { letter: 'r', name: 'Raincoat', kind: 'coat', colour: '#f3df8a', how: 'Finish your first walking route' },
  { letter: 'x', name: 'Christmas sweater', kind: 'coat', colour: '#e9a3a8', how: 'Open Advent door 24' },
]
export const OUTFIT_LETTERS = OUTFITS.map((o) => o.letter).join('')
export const outfitOf = (letter: string | undefined) => OUTFITS.find((o) => o.letter === letter)

/** The darts bandana's colours: a soft board green with a cream ring and a red bull. */
export const DARTS_BANDANA = { colour: '#a3d4b4', ring: '#f3ead7', bull: '#e88c8c' } as const
/** The coats' second colours: the raincoat's trim, the sweater's white stripes and mint cuffs. */
export const COAT_TRIM = { r: '#e5c65a', x: '#fbf7f0', xCuff: '#a6dfc4' } as const

/**
 * Door 24 is open in some year: a reading day on or after 24 December (up to today), since
 * reading on day d opens every door up to d (christmas.ts `openDoors`).
 */
export function door24Opened(days: Iterable<string>, today: string): boolean {
  for (const d of days) if (d <= today && d.slice(5, 7) === '12' && Number(d.slice(8, 10)) >= 24) return true
  return false
}

export interface EarnInput {
  /** her friendship level, 1..10 */
  level: number
  /** routes finished (the dog key's `f`) */
  routesFinished: number
  door24: boolean
}

/** The letters of the outfits she has earned, in the list's order. */
export function earnedOutfits(e: EarnInput): string[] {
  const out: string[] = []
  for (const [letter, level] of BANDANA_LEVELS) if (e.level >= level) out.push(letter)
  if (e.routesFinished > 0) out.push('r')
  if (e.door24) out.push('x')
  return out
}

/** What she wears now: a coat and/or something round her neck. */
export interface Worn {
  coat?: 'raincoat' | 'sweater'
  /** a bandana's colour */
  bandana?: string
  /** the darts bandana (with its little target) */
  darts?: boolean
  /** a little Piet cap with a feather, on 5 December (Hanna, 5 December 2026); always, not an outfit to earn */
  pietCap?: boolean
  /** a little black bow tie on her collar on Hanna's concert days (5 December 2026), in place of a bandana */
  bowTie?: boolean
}

/**
 * What she wears (Hanna, 3 December): on a rainy walk the raincoat by itself once earned (in
 * place of a picked sweater), on a darts day the darts bandana (in place of a picked bandana);
 * everything else is her pick. A pick she hasn't earned is never worn.
 */
export function wornOutfit(o: { pick?: string; earned: readonly string[]; rainyWalk: boolean; dartsDay: boolean; sinterklaasEve?: boolean; concertDay?: boolean }): Worn {
  const out: Worn = {}
  const pick = o.pick && o.earned.includes(o.pick) ? outfitOf(o.pick) : undefined
  if (o.rainyWalk && o.earned.includes('r')) out.coat = 'raincoat'
  else if (pick?.kind === 'coat') out.coat = pick.letter === 'r' ? 'raincoat' : 'sweater'
  // on a concert day the bow tie has her collar: no bandana then, the darts one neither
  if (o.concertDay) out.bowTie = true
  else if (o.dartsDay) out.darts = true
  else if (pick?.kind === 'bandana') out.bandana = pick.colour
  if (o.sinterklaasEve) out.pietCap = true
  return out
}

/** A short key for what she wears, so a view only redraws when it changes. */
export const wornKey = (w: Worn) => `${w.coat ?? ''}|${w.bandana ?? ''}|${w.darts ? 1 : ''}|${w.pietCap ? 1 : ''}|${w.bowTie ? 1 : ''}`

/**
 * Match wins not yet celebrated on this device (her happy spin, once per win). `seen` null: the
 * first time on this device, nothing is new. At most 3 spins at once.
 */
export function winsToCelebrate(won: number, seen: number | null): number {
  if (seen === null || won <= seen) return 0
  return Math.min(3, won - seen)
}
