/**
 * "About her" (Hanna, grilled 29 November 2026, built 3 December): what Hanna tells the app about
 * her dog. Saved short in the dog key (`h`, D-0120), never sent anywhere else and never written
 * into the repository: her toy, treat and spot as one letter each, habits as letters, her age,
 * and up to two quirks in Hanna's own words (40 characters each).
 *
 * The app uses it for the day's line in her panel: a habit or quirk, or how she reacts to the
 * genre of the book Hanna is reading (cosy with romance, alert with thrillers…); her favourite
 * toy lies by the basket; her age makes her more puppy-like or calmer.
 *
 * No imports at run time, so `store.ts` can use it.
 */

export interface About {
  /** favourite toy: a letter of TOYS in walks.ts */
  t?: string
  /** favourite treat: a letter of TREATS */
  e?: string
  /** favourite sleeping spot: a letter of SPOTS */
  z?: string
  /** habits: letters of HABITS, at most 4 */
  k?: string
  /** age in years, 0–25 */
  g?: number
  /** her quirks, in Hanna's words: at most 2 of 40 characters */
  q?: string[]
}

export const TREATS = [
  { letter: 'a', name: 'dog biscuits' },
  { letter: 'b', name: 'cheese' },
  { letter: 'c', name: 'chicken' },
  { letter: 'd', name: 'carrots' },
  { letter: 'e', name: 'peanut butter' },
  { letter: 'f', name: 'little sausages' },
  { letter: 'g', name: 'apple slices' },
] as const

export const SPOTS = [
  { letter: 'a', name: 'her basket' },
  { letter: 'b', name: 'the sofa' },
  { letter: 'c', name: 'your bed' },
  { letter: 'd', name: 'a sunny spot' },
  { letter: 'e', name: 'under a blanket' },
  { letter: 'f', name: 'by the radiator' },
] as const

/** Habits to pick from, each with the line it gives (`{n}` is her name, filled in at run time). */
export const HABITS = [
  { letter: 'a', name: 'Tilts her head at sounds', line: '{n} tilts her head at every page you turn.' },
  { letter: 'b', name: 'Sticks her tongue out', line: '{n} is sticking her tongue out again. 😛' },
  { letter: 'c', name: 'Sleeps on her back', line: '{n} is asleep on her back, paws in the air.' },
  { letter: 'd', name: 'Steals socks', line: '{n} is stealing a sock again. 🧦' },
  { letter: 'e', name: 'Gets the zoomies', line: '{n} just did a round of zoomies!' },
  { letter: 'f', name: 'Sighs dramatically', line: '{n} lets out a very big sigh.' },
  { letter: 'g', name: 'Rolls in the grass', line: '{n} wants to roll in the grass after the walk.' },
  { letter: 'h', name: 'Leans on you', line: '{n} is leaning against your legs.' },
] as const

export const QUIRK_MAX = 40
export const QUIRKS_MAX = 2
export const AGE_MAX = 25

const letterOf = (list: ReadonlyArray<{ letter: string }>, v: unknown) => (typeof v === 'string' && list.some((x) => x.letter === v) ? v : undefined)

/** A quirk made safe: one line, trimmed, at most 40 characters. */
export function cleanQuirk(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  const s = Array.from(v.replace(/\s+/g, ' ').trim()).slice(0, QUIRK_MAX).join('').trim()
  return s || undefined
}

/** The saved `h` made safe; toys are checked by the caller's list (`toyLetters`). */
export function cleanAbout(raw: unknown, toyLetters: readonly string[]): About | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const out: About = {}
  if (typeof r.t === 'string' && toyLetters.includes(r.t)) out.t = r.t
  const e = letterOf(TREATS, r.e)
  if (e) out.e = e
  const z = letterOf(SPOTS, r.z)
  if (z) out.z = z
  if (typeof r.k === 'string') {
    const k = [...new Set([...r.k])].filter((l) => HABITS.some((h) => h.letter === l)).slice(0, 4).join('')
    if (k) out.k = k
  }
  if (Number.isInteger(r.g) && (r.g as number) >= 0 && (r.g as number) <= AGE_MAX) out.g = r.g as number
  if (Array.isArray(r.q)) {
    const q = r.q.map(cleanQuirk).filter((x): x is string => !!x).slice(0, QUIRKS_MAX)
    if (q.length) out.q = q
  }
  return Object.keys(out).length ? out : undefined
}

/** How she is by age: a puppy (under 2) plays more, a senior (10+) is calmer. */
export function lifeStage(a: About | undefined): 'puppy' | 'adult' | 'senior' | undefined {
  if (a?.g === undefined) return undefined
  return a.g < 2 ? 'puppy' : a.g >= 10 ? 'senior' : 'adult'
}

/** How she reacts to the genre of the book Hanna is reading (idle flavour only). */
const GENRE_MOODS: Array<[RegExp, string]> = [
  [/romance|love/i, '{n} snuggles up close: a romance calls for cuddles. 💕'],
  [/thriller|crime|mystery|suspense|detective/i, '{n} sits up, ears alert: is that a clue?'],
  [/horror|ghost/i, '{n} hides her nose under a paw during the spooky bits.'],
  [/fantasy|myth|dragon/i, '{n} dozes off dreaming of dragons during this long fantasy.'],
  [/science fiction|sci-fi|dystop|space/i, '{n} stares at the stars out of the window.'],
  [/humou?r|comedy/i, '{n} wags along, as if she gets the jokes.'],
  [/histor|classic/i, '{n} lies by your feet like a dog in an old painting.'],
  [/cosy|cozy|feel-good/i, '{n} curls up warm beside you: perfect for a cosy read.'],
  [/children|young adult|middle grade/i, '{n} is ready for an adventure, just like your book.'],
]

const pick = <T,>(list: readonly T[], day: string): T => {
  let h = 0
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return list[h % list.length]
}

/**
 * The day's line about her, or undefined: on a day she's reading, how the dog reacts to the
 * book's genre or one of her habits and quirks, taking turns by the day. Fixed for the day.
 */
export function aboutLine(about: About | undefined, name: string, genres: readonly string[], day: string): string | undefined {
  const lines: string[] = []
  for (const g of genres) {
    const m = GENRE_MOODS.find(([re]) => re.test(g))
    if (m) {
      lines.push(m[1])
      break
    }
  }
  for (const l of about?.k ?? '') {
    const h = HABITS.find((x) => x.letter === l)
    if (h) lines.push(h.line)
  }
  for (const q of about?.q ?? []) lines.push(`{n} ${q.replace(/^she\s+/i, '')}`)
  if (about?.z) lines.push(`{n} is napping in ${SPOTS.find((s) => s.letter === about.z)!.name}.`)
  if (about?.e) lines.push(`{n} is hoping for some ${TREATS.find((t) => t.letter === about.e)!.name}.`)
  if (!lines.length) return undefined
  return pick(lines, day).replaceAll('{n}', name)
}

/**
 * The greeting when Hanna comes back (by time away, kept per device only): after a few hours a
 * wag, after a day she trots over, after several days she jumps, spins and brings her toy.
 * Never sad.
 */
export function greetingFor(hoursAway: number): 'none' | 'wag' | 'trot' | 'party' {
  if (!(hoursAway >= 3)) return 'none'
  if (hoursAway < 24) return 'wag'
  if (hoursAway < 72) return 'trot'
  return 'party'
}
