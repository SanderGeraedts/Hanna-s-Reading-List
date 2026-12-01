/**
 * Darts checkouts (D-0116 §9): one table from 2 to 170, a finish of at most three darts ending on
 * a double or the bull. Numbers with no finish (169, 168, 166, 165, 163, 162, 159) have none. The
 * bookmark, the "Check out!" saying and part 3's Checkout of the day all read it.
 *
 * Worked out once, the way a caller would choose: a double straight away; else two darts leaving
 * a favourite double (D20, D16, D18, …, the bull); else a big treble first.
 */

interface Dart {
  label: string
  value: number
}

const single = (n: number): Dart => ({ label: String(n), value: n })
const treble = (n: number): Dart => ({ label: `T${n}`, value: 3 * n })
const double = (n: number): Dart => ({ label: `D${n}`, value: 2 * n })
const BULL: Dart = { label: 'Bull', value: 50 }
const OUTER: Dart = { label: '25', value: 25 }

/** the doubles a player likes to finish on, best first; the bull last */
const FINISHES: Dart[] = [20, 16, 18, 12, 10, 8, 19, 17, 15, 14, 13, 11, 9, 7, 6, 5, 4, 3, 2, 1].map(double).concat(BULL)

/** one dart scoring exactly `n`, the way it is usually thrown: a single, a treble, the bull, a double */
function oneDart(n: number): Dart | null {
  if (n >= 1 && n <= 20) return single(n)
  if (n === 25) return OUTER
  if (n % 3 === 0 && n / 3 >= 1 && n / 3 <= 20) return treble(n / 3)
  if (n === 50) return BULL
  if (n % 2 === 0 && n / 2 >= 1 && n / 2 <= 20) return double(n / 2)
  return null
}

function twoDarts(n: number): Dart[] | null {
  for (const end of FINISHES) {
    const first = oneDart(n - end.value)
    if (first) return [first, end]
  }
  return null
}

/** the first dart of a three-dart finish, best first */
const OPENERS: Dart[] = [
  ...Array.from({ length: 20 }, (_, i) => treble(20 - i)),
  BULL,
  OUTER,
  ...Array.from({ length: 20 }, (_, i) => single(20 - i)),
]

function route(n: number): Dart[] | null {
  const straight = FINISHES.find((d) => d.value === n)
  if (straight) return [straight]
  const two = twoDarts(n)
  if (two) return two
  for (const first of OPENERS) {
    if (first.value >= n) continue
    const rest = twoDarts(n - first.value)
    if (rest) return [first, ...rest]
  }
  return null
}

const TABLE: ReadonlyMap<number, string> = (() => {
  const m = new Map<number, string>()
  for (let n = 2; n <= 170; n++) {
    const r = route(n)
    if (r) m.set(n, r.map((d) => d.label).join(' '))
  }
  return m
})()

/** The checkout for `n` ("T20 T20 Bull", "D16"), or null when it has none. */
export function checkoutFor(n: number): string | null {
  return TABLE.get(n) ?? null
}

/** Every number with a checkout, smallest first. */
export const CHECKOUT_NUMBERS: readonly number[] = [...TABLE.keys()]

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Days a number stays away before it may come back (Hanna, 29 November). */
export const CHECKOUT_GAP = 30

/** A fixed shuffle of a pool, the same on every device, for ever. */
function shuffled(pool: readonly number[], seed: string): number[] {
  const out = [...pool]
  let h = hash(seed)
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
    const j = h % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000)

/**
 * The number for a day from a pool (Hanna, 29 November): the pool in one fixed shuffled order,
 * one a day, round and round. So every number comes once before any comes back, and the next
 * one is always the one seen longest ago: with a pool smaller than the gap a number simply
 * comes back sooner, never fails. Worked out from the date alone.
 */
export function dailyFromPool(pool: readonly number[], day: string, seed = 'checkout-cycle'): number {
  const order = shuffled(pool, seed)
  const i = ((dayNumber(day) % order.length) + order.length) % order.length
  return order[i]
}

/**
 * The Checkout of the day (D-0119 §5; a puzzle since 29 November): every number with a checkout
 * (2–170) once before any repeats, so none comes back within CHECKOUT_GAP days; the same all day.
 */
export function checkoutOfTheDay(day: string): { score: number; route: string } {
  const tier = WEEK_TIERS[weekdayIndex(day)]
  const week = Math.floor((dayNumber(day) + 3) / 7) // weeks counted from a Monday
  const order = shuffled(tier, `checkout-tier-${weekdayIndex(day)}`)
  const score = order[((week % order.length) + order.length) % order.length]
  return { score, route: TABLE.get(score)! }
}

/** Monday 0 … Sunday 6. */
const weekdayIndex = (day: string) => (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7

/**
 * Easy on Monday, harder towards the weekend (Hanna, 29 November): the numbers smallest first,
 * cut into seven equal piles, Monday's the smallest. Each weekday goes round its own pile in a
 * fixed shuffled order, one a week, so a number comes back only after its whole pile (about 23
 * weeks): never within CHECKOUT_GAP days, and the next one is always the one seen longest ago.
 */
export const WEEK_TIERS: readonly (readonly number[])[] = Array.from({ length: 7 }, (_, i) =>
  CHECKOUT_NUMBERS.slice(Math.round((i * CHECKOUT_NUMBERS.length) / 7), Math.round(((i + 1) * CHECKOUT_NUMBERS.length) / 7)),
)

/** A random number for practice (doesn't count). */
export function practiceCheckout(random = Math.random): { score: number; route: string } {
  const score = CHECKOUT_NUMBERS[Math.floor(random() * CHECKOUT_NUMBERS.length)]
  return { score, route: TABLE.get(score)! }
}
