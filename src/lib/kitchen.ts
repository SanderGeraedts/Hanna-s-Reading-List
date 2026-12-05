import type { Book } from './library'
import { hash } from './seeded'

/**
 * The kitchen (Hanna, grilled 5 December 2026): our own calm baking game on the 🎲 Games page.
 * Every book she finishes from KITCHEN_FROM unlocks a bake named after it ("Lemon tart for
 * <title>") in its cover colours, and her last STARTER_BAKES finishes before that day unlock one
 * each, so there is something to start with. A bake is five calm steps (ingredients into the bowl,
 * stir, roll or pour, into the oven, decorate as she likes); no fail and no timer. Each bake goes
 * into her recipe book with its book.
 *
 * Saved with her shelf in the extras entry (D-0107) as `bakes`: one short string per bake, in the
 * order she baked them: a 7-character key from the book's id, and for the newest few the
 * decoration ('s' sprinkles at a spot, …), three characters a topping. Merged as a union.
 *
 * Only a type import from the library, so extras.ts can import the cleaner without a cycle.
 */

export const KITCHEN_FROM = '2026-12-05'
/** Her last finishes before KITCHEN_FROM that unlock a bake, to start with. */
export const STARTER_BAKES = 3
/** At most this many toppings on a bake. */
export const MAX_TOPPINGS = 12
/** At most this many bakes remembered (a key each). */
export const MAX_BAKES = 300
/** Only the newest this many keep their decoration in the save (older ones show a simple one). */
export const MAX_DECORATED = 12

export type Shape = 'tart' | 'pie' | 'cake' | 'cupcakes' | 'biscuits' | 'buns' | 'loaf'

export interface Recipe {
  id: string
  name: string
  shape: Shape
  /** four, into the bowl in any order */
  ingredients: readonly string[]
  /** the fruit or spice that tints it */
  tint: string
}

export const RECIPES: readonly Recipe[] = [
  { id: 'lemon-tart', name: 'Lemon tart', shape: 'tart', ingredients: ['flour', 'butter', 'sugar', 'lemon'], tint: '#f7e27a' },
  { id: 'apple-pie', name: 'Apple pie', shape: 'pie', ingredients: ['flour', 'butter', 'apples', 'cinnamon'], tint: '#e3b46f' },
  { id: 'cherry-cupcakes', name: 'Cherry cupcakes', shape: 'cupcakes', ingredients: ['flour', 'eggs', 'sugar', 'cherries'], tint: '#f4b6cf' },
  { id: 'shortbread', name: 'Shortbread', shape: 'biscuits', ingredients: ['flour', 'butter', 'sugar', 'a pinch of salt'], tint: '#f1d9a6' },
  { id: 'carrot-cake', name: 'Carrot cake', shape: 'cake', ingredients: ['flour', 'carrots', 'eggs', 'nutmeg'], tint: '#f2b278' },
  { id: 'cinnamon-buns', name: 'Cinnamon buns', shape: 'buns', ingredients: ['flour', 'milk', 'yeast', 'cinnamon'], tint: '#d9a273' },
  { id: 'blueberry-muffins', name: 'Blueberry muffins', shape: 'cupcakes', ingredients: ['flour', 'milk', 'eggs', 'blueberries'], tint: '#a8b8f0' },
  { id: 'ginger-biscuits', name: 'Ginger biscuits', shape: 'biscuits', ingredients: ['flour', 'butter', 'honey', 'ginger'], tint: '#d7a46a' },
  { id: 'victoria-sponge', name: 'Victoria sponge', shape: 'cake', ingredients: ['flour', 'eggs', 'sugar', 'strawberry jam'], tint: '#f6c9c9' },
  { id: 'banana-bread', name: 'Banana bread', shape: 'loaf', ingredients: ['flour', 'bananas', 'eggs', 'brown sugar'], tint: '#e8c98a' },
  { id: 'plum-tart', name: 'Plum tart', shape: 'tart', ingredients: ['flour', 'butter', 'plums', 'almonds'], tint: '#c8a0d8' },
  { id: 'honey-cake', name: 'Honey cake', shape: 'cake', ingredients: ['flour', 'honey', 'eggs', 'butter'], tint: '#f3cf7a' },
  { id: 'pear-galette', name: 'Pear galette', shape: 'pie', ingredients: ['flour', 'butter', 'pears', 'vanilla'], tint: '#d7e3a0' },
  { id: 'scones', name: 'Scones', shape: 'buns', ingredients: ['flour', 'butter', 'milk', 'raisins'], tint: '#ecd2a4' },
]

export type StepKind = 'bowl' | 'stir' | 'roll' | 'pour' | 'oven' | 'decorate'

/** The five steps: cakes, cupcakes and loaves are poured into their tin, the rest rolled out. */
export const stepsFor = (r: Recipe): StepKind[] => ['bowl', 'stir', r.shape === 'cake' || r.shape === 'cupcakes' || r.shape === 'loaf' ? 'pour' : 'roll', 'oven', 'decorate']

/** A book's key in the save: seven characters from its id. */
export const bakeKey = (bookId: string) => hash(`bake:${bookId}`).toString(36).padStart(7, '0').slice(-7)

/** The bake for a book: always the same recipe for the same book. */
export const recipeFor = (bookId: string): Recipe => RECIPES[hash(`recipe:${bookId}`) % RECIPES.length]

export const bakeName = (book: Pick<Book, 'id' | 'title'>) => `${recipeFor(book.id).name} for ${book.title}`

/** The bake's two colours: the book's cover colour and its accent (or the recipe's tint). */
export const bakeColours = (book: Pick<Book, 'id' | 'color' | 'accent'>) => ({ main: book.color, second: book.accent ?? recipeFor(book.id).tint })

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

export interface Unlocked<B> {
  book: B
  /** the finish that unlocked it */
  day: string
}

/**
 * The bakes she has unlocked, oldest first: one per book finished from KITCHEN_FROM, plus her last
 * STARTER_BAKES books finished before it (each book once).
 */
export function unlockedBakes<B extends Pick<Book, 'id' | 'finished'>>(books: readonly B[], from = KITCHEN_FROM): Unlocked<B>[] {
  const out: Unlocked<B>[] = []
  const before: Unlocked<B>[] = []
  for (const b of books) {
    const days = (b.finished ?? []).filter((d) => DAY_RE.test(d)).sort()
    const after = days.find((d) => d >= from)
    if (after) out.push({ book: b, day: after })
    else if (days.length) before.push({ book: b, day: days[days.length - 1] })
  }
  before.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : a.book.id < b.book.id ? -1 : 1))
  return [...before.slice(0, STARTER_BAKES), ...out].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.book.id < b.book.id ? -1 : 1))
}

/* ---- toppings ---------------------------------------------------------------------------------- */

export type ToppingKind = 's' | 'b' | 'i' | 'l' | 'h' | 'c'

export const TOPPINGS: readonly { kind: ToppingKind; name: string; colour: string }[] = [
  { kind: 's', name: 'sprinkles', colour: '#f49ac1' },
  { kind: 'b', name: 'a berry', colour: '#d6455d' },
  { kind: 'i', name: 'icing', colour: '#fffaf0' },
  { kind: 'l', name: 'a mint leaf', colour: '#6fbf8e' },
  { kind: 'h', name: 'a sugar heart', colour: '#f7a8b8' },
  { kind: 'c', name: 'a chocolate curl', colour: '#7a4a32' },
]

export interface Topping {
  kind: ToppingKind
  /** spot on the bake, 0–63 across and down */
  x: number
  y: number
}

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
const isKind = (x: string): x is ToppingKind => TOPPINGS.some((t) => t.kind === x)
const at = (n: number) => ALPHABET[Math.max(0, Math.min(63, Math.round(n)))]

export const decoString = (toppings: readonly Topping[]) =>
  toppings
    .slice(0, MAX_TOPPINGS)
    .map((t) => `${t.kind}${at(t.x)}${at(t.y)}`)
    .join('')

export function readDeco(s: string | undefined): Topping[] {
  const out: Topping[] = []
  if (!s) return out
  for (let i = 0; i + 3 <= s.length && out.length < MAX_TOPPINGS; i += 3) {
    const k = s[i]
    const x = ALPHABET.indexOf(s[i + 1])
    const y = ALPHABET.indexOf(s[i + 2])
    if (isKind(k) && x >= 0 && y >= 0) out.push({ kind: k, x, y })
  }
  return out
}

/** A simple decoration for a bake whose own one isn't kept any more: a ring of berries. */
export function simpleDeco(bookId: string): Topping[] {
  const k = TOPPINGS[hash(`deco:${bookId}`) % TOPPINGS.length].kind
  return Array.from({ length: 5 }, (_, i) => ({ kind: k, x: Math.round(32 + Math.cos((i / 5) * 2 * Math.PI) * 14), y: Math.round(30 + Math.sin((i / 5) * 2 * Math.PI) * 10) }))
}

/* ---- saved with her shelf (the extras entry, D-0107) --------------------------------------- */

const ENTRY_RE = /^[0-9a-z]{7}(:([sbilhc][0-9A-Za-z_-]{2}){1,12})?$/
const keyOf = (entry: string) => entry.slice(0, 7)
const decoOf = (entry: string) => entry.slice(8)

/** A saved `bakes` made safe: valid entries, each book once, the newest MAX_BAKES, decorations on the newest few. */
export function cleanBakes(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const seen = new Set<string>()
  const list: string[] = []
  for (const e of raw) {
    if (typeof e !== 'string' || !ENTRY_RE.test(e) || seen.has(keyOf(e))) continue
    seen.add(keyOf(e))
    list.push(e)
  }
  const kept = list.slice(-MAX_BAKES).map((e, i, all) => (i < all.length - MAX_DECORATED ? keyOf(e) : e))
  return kept.length ? kept : undefined
}

/** Phone and computer: a bake on either counts; the first copy's order, a decoration where one has it. */
export function mergeBakes(a: readonly string[] | undefined, b: readonly string[] | undefined): string[] | undefined {
  const x = cleanBakes(a) ?? []
  const y = cleanBakes(b) ?? []
  const byKey = new Map<string, string>()
  for (const e of [...x, ...y]) {
    const k = keyOf(e)
    const had = byKey.get(k)
    if (had === undefined || (!decoOf(had) && decoOf(e))) byKey.set(k, e)
  }
  const order = [...new Set([...x, ...y].map(keyOf))]
  return cleanBakes(order.map((k) => byKey.get(k)!))
}

/** What to save back after loading: the merge, when it holds a bake the server's copy lacks. */
export function bakesToSaveBack(server: readonly string[] | undefined, here: readonly string[] | undefined): string[] | undefined {
  const merged = mergeBakes(server, here)
  return (merged?.length ?? 0) === (cleanBakes(server)?.length ?? 0) ? undefined : merged
}

export const isBaked = (bakes: readonly string[] | undefined, bookId: string) => !!bakes?.some((e) => keyOf(e) === bakeKey(bookId))

/** Add a finished bake (with its decoration); unchanged when the book is baked already. */
export function addBake(bakes: readonly string[] | undefined, bookId: string, toppings: readonly Topping[]): string[] | undefined {
  if (isBaked(bakes, bookId)) return cleanBakes(bakes)
  const deco = decoString(toppings)
  return cleanBakes([...(bakes ?? []), deco ? `${bakeKey(bookId)}:${deco}` : bakeKey(bookId)])
}

/** Bakes she can make now: unlocked and not baked yet, oldest first. */
export const bakesToMake = <B extends Pick<Book, 'id' | 'finished'>>(books: readonly B[], bakes: readonly string[] | undefined) =>
  unlockedBakes(books).filter((u) => !isBaked(bakes, u.book.id))

export interface DoneBake<B> {
  book: B
  recipe: Recipe
  name: string
  colours: { main: string; second: string }
  toppings: Topping[]
}

/** Her recipe book: every bake whose book is still on her shelf, newest first. */
export function recipeBook<B extends Pick<Book, 'id' | 'title' | 'color' | 'accent'>>(bakes: readonly string[] | undefined, books: readonly B[]): DoneBake<B>[] {
  const byKey = new Map(books.map((b) => [bakeKey(b.id), b]))
  const out: DoneBake<B>[] = []
  for (const e of [...(bakes ?? [])].reverse()) {
    const book = byKey.get(keyOf(e))
    if (!book) continue
    const deco = decoOf(e)
    out.push({ book, recipe: recipeFor(book.id), name: bakeName(book), colours: bakeColours(book), toppings: deco ? readDeco(deco) : simpleDeco(book.id) })
  }
  return out
}

/**
 * Her newest bake, or null: for the village bakery's window (Hazel the hedgehog shows it), when
 * the village has a bakery. Not wired here; the village asks for it.
 */
export function latestBake<B extends Pick<Book, 'id' | 'title' | 'color' | 'accent'>>(bakes: readonly string[] | undefined, books: readonly B[]): DoneBake<B> | null {
  return recipeBook(bakes, books)[0] ?? null
}
