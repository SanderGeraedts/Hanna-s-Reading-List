/**
 * The podcast treehouse (Hanna, 5 December 2026): every podcast episode she marks as heard one by
 * one (a Heard tap, or +1 on a hand counter) adds the next piece to a treehouse. After
 * PIECES.length pieces a forest animal moves in, the treehouse joins her forest and a new tree
 * starts. Catching up in bulk ("heard everything up to this one") and skipping add nothing; an
 * un-tick of an episode that earned a piece takes that piece back.
 *
 * Saved in the extras entry (D-0107) as one small `treehouse` key, so every device shows the same
 * tree and the server at Sander's home never changes. No imports, so extras.ts stays light.
 */

/** The pieces of a treehouse, in the order they are built. */
export const PIECES = [
  { id: 'platform', label: 'the platform' },
  { id: 'ladder', label: 'the rope ladder' },
  { id: 'rail', label: 'a railing' },
  { id: 'wall-back', label: 'the back wall' },
  { id: 'wall-left', label: 'the left wall' },
  { id: 'wall-right', label: 'the right wall' },
  { id: 'door', label: 'a round door' },
  { id: 'window', label: 'a window' },
  { id: 'roof-left', label: 'the roof' },
  { id: 'roof-right', label: 'more roof' },
  { id: 'chimney', label: 'a little chimney' },
  { id: 'flag', label: 'a flag on top' },
  { id: 'swing', label: 'a rope swing' },
  { id: 'bucket', label: 'a bucket on a pulley' },
  { id: 'lantern', label: 'a lantern' },
  { id: 'birdhouse', label: 'a birdhouse' },
  { id: 'planter', label: 'a flower box' },
  { id: 'sign', label: 'a name sign' },
  { id: 'mushrooms', label: 'mushrooms at the roots' },
  { id: 'lights', label: 'fairy lights' },
] as const

export type PieceId = (typeof PIECES)[number]['id']
export const PIECES_PER_TREEHOUSE = PIECES.length

/** Who moves into a finished treehouse, in turn. */
export const ANIMALS = [
  { emoji: '🦉', name: 'Olive the owl' },
  { emoji: '🐿️', name: 'Hazel the squirrel' },
  { emoji: '🦔', name: 'Bramble the hedgehog' },
  { emoji: '🦊', name: 'Rusty the fox' },
  { emoji: '🐇', name: 'Clover the rabbit' },
  { emoji: '🦡', name: 'Basil the badger' },
  { emoji: '🐭', name: 'Pip the mouse' },
  { emoji: '🐦', name: 'Robin the robin' },
  { emoji: '🦝', name: 'Moss the raccoon' },
  { emoji: '🐸', name: 'Fern the frog' },
  { emoji: '🦌', name: 'Willow the deer' },
  { emoji: '🐻', name: 'Honey the bear' },
] as const

export type Animal = (typeof ANIMALS)[number]
export const animalFor = (index: number): Animal => ANIMALS[((index % ANIMALS.length) + ANIMALS.length) % ANIMALS.length]

/** The saved treehouse. */
export interface Treehouse {
  /** pieces built in all (finished treehouses included) */
  n: number
  /** what earned the latest pieces (an episode key, or a hand counter's podcast id), newest last: an un-tick of one takes its piece back */
  k?: string[]
  /** the day each treehouse was finished (YYYY-MM-DD), oldest first; the oldest go past MAX_FINISHED */
  f?: string[]
}

/** Earned-by marks kept (only these can be taken back by an un-tick). */
export const MAX_EARNED = 20
/** Finish days kept; older treehouses still count, without their day. */
export const MAX_FINISHED = 30
const MAX_PIECES = 100_000

const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
const isMark = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-z]{1,24}$/.test(x)

/** A saved treehouse made safe, or undefined when there is nothing to keep. */
export function cleanTreehouse(raw: unknown): Treehouse | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const n = typeof r.n === 'number' && Number.isInteger(r.n) && r.n > 0 ? Math.min(r.n, MAX_PIECES) : 0
  if (!n) return undefined
  const out: Treehouse = { n }
  if (Array.isArray(r.k)) {
    const k = r.k.filter(isMark).slice(-MAX_EARNED)
    if (k.length) out.k = k
  }
  if (Array.isArray(r.f)) {
    const done = Math.floor(n / PIECES_PER_TREEHOUSE)
    const f = r.f.filter(isDay).slice(-Math.min(MAX_FINISHED, done))
    if (f.length && done > 0) out.f = f
  }
  return out
}

/** What a podcast change earned: a piece for `add` (and `min` minutes of listening), a piece back for `take` (when it earned one). */
export type Earn = { add: string; min?: number } | { take: string }

/** The treehouse after one earn; `today` is the local day a treehouse finished on. */
export function earnPiece(t: Treehouse | undefined, earn: Earn, today: string): Treehouse | undefined {
  const n = t?.n ?? 0
  const k = [...(t?.k ?? [])]
  const f = [...(t?.f ?? [])]
  if ('add' in earn) {
    if (!isMark(earn.add)) return t
    const next = n + 1
    k.push(earn.add)
    if (next % PIECES_PER_TREEHOUSE === 0) f.push(today)
    return cleanTreehouse({ n: next, k: k.slice(-MAX_EARNED), f: f.slice(-MAX_FINISHED) })
  }
  const at = k.lastIndexOf(earn.take)
  if (at < 0 || n <= 0) return t
  k.splice(at, 1)
  // taking back the piece that finished a treehouse un-finishes it
  if (n % PIECES_PER_TREEHOUSE === 0 && f.length) f.pop()
  return cleanTreehouse({ n: n - 1, k, f })
}

export interface FinishedTreehouse {
  index: number
  /** the day it was finished, while still kept */
  day?: string
  animal: Animal
}

export interface Forest {
  /** pieces on the tree being built now (0 to PIECES.length - 1) */
  pieces: number
  /** index of the tree being built now */
  index: number
  done: FinishedTreehouse[]
  total: number
}

export function forestOf(t: Treehouse | undefined): Forest {
  const total = t?.n ?? 0
  const count = Math.floor(total / PIECES_PER_TREEHOUSE)
  const days = t?.f ?? []
  const done: FinishedTreehouse[] = Array.from({ length: count }, (_, index) => ({
    index,
    day: days[days.length - (count - index)],
    animal: animalFor(index),
  }))
  return { pieces: total % PIECES_PER_TREEHOUSE, index: count, done, total }
}

/** The next piece to build on the current tree. */
export const nextPiece = (pieces: number) => PIECES[Math.min(pieces, PIECES.length - 1)]

/** "A bare tree", "3 of 20 pieces", for the line under the drawing. */
export function treeLine(f: Pick<Forest, 'pieces' | 'index'>): string {
  const which = f.index > 0 ? `Treehouse ${f.index + 1}` : 'Your treehouse'
  if (f.pieces === 0) return f.index > 0 ? `${which}: a new tree, waiting for its first plank` : 'A bare tree, waiting for its first plank'
  return `${which}: ${f.pieces} of ${PIECES_PER_TREEHOUSE} pieces`
}

// ---- the one-time pop-in --------------------------------------------------------------------------

export interface TreePop {
  /** the piece (0-based) that pops in on the current tree */
  piece?: number
  /** a treehouse was finished since last time: its animal says hello */
  movedIn: boolean
  seen: number
}

/** What changed since this device last saw the tree (`prev`: total pieces then); the first time nothing plays. */
export function treePop(prev: number | undefined, now: Forest): TreePop {
  const seen = now.total
  if (prev === undefined || now.total <= prev) return { movedIn: false, seen }
  if (now.done.length > Math.floor(prev / PIECES_PER_TREEHOUSE)) return { movedIn: true, seen }
  return { piece: now.pieces - 1, movedIn: false, seen }
}

const SEEN_KEY = 'treehouse.seen'

export function readTreeSeen(): number | undefined {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    if (raw === null) return undefined
    const n = Number(raw)
    return Number.isInteger(n) && n >= 0 ? n : undefined
  } catch {
    return undefined
  }
}

export function writeTreeSeen(total: number) {
  try {
    localStorage.setItem(SEEN_KEY, String(total))
  } catch {
    /* storage blocked: it holds for this visit */
  }
}
