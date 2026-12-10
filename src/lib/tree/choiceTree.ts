import type { Book } from '../library'
import { sleepReadIds } from '../sleepSeries'
import { allFinishes } from '../stats'
import { shelfBooks } from '../wishlist'
import { BRANCH_LETTERS, PICKS_PER_YEAR, STEPS, cleanTree, isBranch, isFolded, picksOf } from './store'
import type { BranchLetter, Tree } from './store'

/**
 * The 🌳 Choice tree (Hanna, 10 December 2026, T-0190): after each finished book (not a sleep
 * read) she picks one of two bonuses, each the next step on its branch. Four branches of five
 * growing steps; the fifth gives the branch's crown keepsake, and when all four have their crown
 * the tree blooms and asks nothing more that year. A new tree grows each 1 January: finishes count
 * in their own year.
 *
 * Only the picks are saved (store.ts); every bonus here is worked out from them, so the garden
 * path, the cookies, the village and the Veg patch read them and every device agrees.
 */

export type BranchId = 'path' | 'cookies' | 'village' | 'veg'

export interface StepInfo {
  /** "An extra stone" */
  name: string
  emoji: string
  /** what it gives, in a few words: "+15 🍪" */
  gives: string
}

export interface BranchInfo {
  letter: BranchLetter
  id: BranchId
  name: string
  emoji: string
  /** the felt colour of the branch on the page */
  colour: string
  steps: readonly [StepInfo, StepInfo, StepInfo, StepInfo, StepInfo]
  /** the crown keepsake of the fifth step */
  crown: string
}

// ---- the numbers (the developer's to choose, each step clearly bigger than the last) ------------

/** Cookies & creatures: cookies for steps 1, 2, 3 and 5 (step 4 is an egg). */
export const TREE_COOKIES = [15, 25, 40, 0, 100] as const
/** Village: shop pieces for each step (on top of its keepsake). */
export const TREE_SHOP_PIECES = [1, 2, 3, 4, 5] as const
/** Veg patch, step 1: pages of growth for every bed. */
export const TREE_VEG_PAGES = 50
/** Veg patch, step 2: added to the chance a surprise seed is a rare one. */
export const TREE_VEG_RARE = 0.1
/** Veg patch, step 4: this many of each starter vegetable straight into the pantry. */
export const TREE_VEG_HARVEST = 3

export const BRANCHES: readonly BranchInfo[] = [
  {
    letter: 'p',
    id: 'path',
    name: 'Garden path',
    emoji: '🪨',
    colour: '#c9b8e8',
    steps: [
      { name: 'An extra stone', emoji: '🪨', gives: 'a pebble by the stone' },
      { name: 'A lantern', emoji: '🏮', gives: 'a lantern by the stone' },
      { name: 'A bench', emoji: '🪑', gives: 'a bench by the stone' },
      { name: 'A little bridge', emoji: '🌉', gives: 'a little bridge on the path' },
      { name: 'A fountain', emoji: '⛲', gives: 'a fountain by the path' },
    ],
    crown: 'the garden path crown',
  },
  {
    letter: 'c',
    id: 'cookies',
    name: 'Cookies & creatures',
    emoji: '🍪',
    colour: '#f3c98b',
    steps: [
      { name: 'Extra cookies', emoji: '🍪', gives: `+${TREE_COOKIES[0]} 🍪` },
      { name: 'A cookie day', emoji: '🥠', gives: `+${TREE_COOKIES[1]} 🍪` },
      { name: 'More cookies', emoji: '🫙', gives: `+${TREE_COOKIES[2]} 🍪` },
      { name: 'A rare egg chance', emoji: '🥚', gives: 'an egg, rare one time in two' },
      { name: 'A special creature treat', emoji: '🎂', gives: `+${TREE_COOKIES[4]} 🍪 to spoil them` },
    ],
    crown: 'the cookie crown',
  },
  {
    letter: 'v',
    id: 'village',
    name: 'Village',
    emoji: '🏡',
    colour: '#f2a7b8',
    steps: [
      { name: 'An extra shop piece', emoji: '🧱', gives: `+${TREE_SHOP_PIECES[0]} shop piece` },
      { name: 'Festival bunting', emoji: '🎏', gives: `bunting and +${TREE_SHOP_PIECES[1]} shop pieces` },
      { name: 'A villager visit', emoji: '🦔', gives: `a visitor and +${TREE_SHOP_PIECES[2]} shop pieces` },
      { name: 'A village-square well', emoji: '⛲', gives: `a well and +${TREE_SHOP_PIECES[3]} shop pieces` },
      { name: 'A statue', emoji: '🗿', gives: `a statue and +${TREE_SHOP_PIECES[4]} shop pieces` },
    ],
    crown: 'the village crown',
  },
  {
    letter: 'g',
    id: 'veg',
    name: 'Veg patch',
    emoji: '🥕',
    colour: '#a7d8b0',
    steps: [
      { name: 'Faster growing', emoji: '🌱', gives: `+${TREE_VEG_PAGES} pages of growth` },
      { name: 'A rare-seed chance', emoji: '✨', gives: 'rare seeds a bit more often' },
      { name: 'A bonus seed kind', emoji: '🌰', gives: 'a new kind in your seed box' },
      { name: 'A giant harvest', emoji: '🧺', gives: `${TREE_VEG_HARVEST} of each starter vegetable` },
      { name: 'A bonus bed', emoji: '🪴', gives: 'one more bed' },
    ],
    crown: 'the veg patch crown',
  },
]

export const branchOf = (letter: BranchLetter): BranchInfo => BRANCHES.find((b) => b.letter === letter)!
export const branchById = (id: BranchId): BranchInfo => BRANCHES.find((b) => b.id === id)!

// ---- finishes -------------------------------------------------------------------------------------

/** A finish that earns a choice: a book of her shelf (not a wish), not a sleep read, with its day. */
export interface TreeFinish {
  book: Book
  /** yyyy-mm-dd */
  day: string
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Every finish of every year that earns a choice, up to `today`, oldest first: by day, then by when
 * the book was added, then id, so the n-th pick belongs to the same finish on every device. A re-read's
 * finish counts again; a sleep read and a wish never.
 */
export function treeFinishes(books: readonly Book[], today: string): Map<number, TreeFinish[]> {
  const shelf = shelfBooks(books as Book[])
  const sleep = sleepReadIds(shelf)
  const list: TreeFinish[] = []
  for (const f of allFinishes(shelf)) {
    if (!f.day || !DAY_RE.test(f.day) || f.day > today || sleep.has(f.book.id)) continue
    list.push({ book: f.book, day: f.day })
  }
  list.sort((a, b) => a.day.localeCompare(b.day) || a.book.addedAt - b.book.addedAt || a.book.id.localeCompare(b.book.id))
  const out = new Map<number, TreeFinish[]>()
  for (const f of list) {
    const y = Number(f.day.slice(0, 4))
    out.set(y, [...(out.get(y) ?? []), f])
  }
  return out
}

// ---- the offer ----------------------------------------------------------------------------------

/** Steps per branch in a string of picks. */
export function stepCounts(picks: string): Record<BranchLetter, number> {
  const out = { p: 0, c: 0, v: 0, g: 0 }
  for (const ch of picks) if (isBranch(ch)) out[ch]++
  return out
}

/**
 * The two branches offered for the next pick: the branches still growing, taken in turn (the n-th
 * pick starts at the n-th of them), so the offer rotates and every device shows the same two. A
 * finished branch is never offered; with one branch left, only that one; with none, nothing.
 */
export function offerAt(picks: string): BranchLetter[] {
  const steps = stepCounts(picks)
  const open = BRANCH_LETTERS.filter((l) => steps[l] < STEPS)
  if (open.length <= 1) return [...open]
  const i = picks.length % open.length
  return [open[i], open[(i + 1) % open.length]]
}

// ---- a year's tree ------------------------------------------------------------------------------

export interface TreePick {
  /** 0 for the first pick of the year */
  index: number
  branch: BranchLetter
  /** 1 … 5 */
  step: number
  /** the finish it was picked for (none when that book has gone since) */
  finish?: TreeFinish
}

export interface YearTree {
  year: number
  picks: TreePick[]
  /** steps per branch */
  steps: Record<BranchLetter, number>
  /** the branches with all five steps: their crown keepsakes */
  crowns: BranchLetter[]
  /** all four crowns: the tree is in bloom and asks nothing more this year */
  bloomed: boolean
  /** finishes of that year that earn a choice */
  finishes: TreeFinish[]
  /** choices still waiting (this year, and last year's in January) */
  waiting: number
  /** the next choice's two branches, when one is waiting */
  offer: BranchLetter[]
  /** the finish the next choice is for, when one is waiting */
  next?: TreeFinish
}

const yearOfDay = (today: string) => Number(today.slice(0, 4))

/** Waiting choices can be picked for this year, and in January for last year too (a book finished on New Year's Eve). */
export const canStillPick = (year: number, today: string) => year === yearOfDay(today) || (year === yearOfDay(today) - 1 && today.slice(5, 7) === '01')

/** One year's tree, from her picks and her books. */
export function yearTree(tree: Tree | undefined, books: readonly Book[], year: number, today: string, finishes = treeFinishes(books, today)): YearTree {
  const clean = cleanTree(tree, yearOfDay(today))
  const value = clean?.[String(year)]
  const letters = picksOf(value)
  const done = finishes.get(year) ?? []
  const seen = { p: 0, c: 0, v: 0, g: 0 }
  const picks: TreePick[] = [...letters].map((ch, index) => {
    const branch = ch as BranchLetter
    seen[branch]++
    return { index, branch, step: seen[branch], ...(done[index] && { finish: done[index] }) }
  })
  const steps = stepCounts(letters)
  const crowns = BRANCH_LETTERS.filter((l) => steps[l] >= STEPS)
  const bloomed = crowns.length === BRANCH_LETTERS.length
  const open = !bloomed && !isFolded(value) && canStillPick(year, today)
  const waiting = open ? Math.max(0, Math.min(done.length, PICKS_PER_YEAR) - letters.length) : 0
  return {
    year,
    picks,
    steps,
    crowns,
    bloomed,
    finishes: done,
    waiting,
    offer: waiting > 0 ? offerAt(letters) : [],
    ...(waiting > 0 && done[letters.length] && { next: done[letters.length] }),
  }
}

/** Every year that has a tree to show: this year, the years with picks, and last year while its choices still wait; newest first. */
export function treeYears(tree: Tree | undefined, books: readonly Book[], today: string, finishes = treeFinishes(books, today)): number[] {
  const now = yearOfDay(today)
  const waitingLastYear = yearTree(tree, books, now - 1, today, finishes).waiting > 0
  const years = new Set<number>([now, ...(waitingLastYear ? [now - 1] : []), ...Object.keys(cleanTree(tree, now) ?? {}).map(Number)])
  return [...years].filter((y) => y <= now).sort((a, b) => b - a)
}

/** The year trees with a choice waiting (this year, and last year's in January), oldest first. */
export function waitingTrees(tree: Tree | undefined, books: readonly Book[], today: string): YearTree[] {
  const finishes = treeFinishes(books, today)
  const now = yearOfDay(today)
  return [now - 1, now].map((y) => yearTree(tree, books, y, today, finishes)).filter((t) => t.waiting > 0)
}

/**
 * The tree whose waiting choice a finish card offers (the card's "Choose your bonus"): the year of
 * one of this book's finishes that is still waiting for its pick. The pick goes to that year's
 * oldest waiting choice. Null when nothing of this book waits.
 */
export function treeForBook(tree: Tree | undefined, books: readonly Book[], bookId: string, today: string): YearTree | null {
  for (const t of waitingTrees(tree, books, today)) if (t.finishes.slice(t.picks.length).some((f) => f.book.id === bookId)) return t
  return null
}

/**
 * Her pick for the next waiting choice of `year`: added only when a choice is waiting there and the
 * branch is one of the two offered, so a second tap or a stale screen never picks twice.
 */
export function pickBranch(tree: Tree | undefined, books: readonly Book[], year: number, branch: BranchLetter, today: string): Tree | undefined {
  const t = yearTree(tree, books, year, today)
  if (t.waiting <= 0 || !t.offer.includes(branch)) return tree
  const key = String(year)
  return cleanTree({ ...(tree ?? {}), [key]: picksOf(tree?.[key]) + branch }, yearOfDay(today))
}

/** "Garden path: A lantern" */
export const pickWords = (branch: BranchLetter, step: number) => `${branchOf(branch).name}: ${branchOf(branch).steps[step - 1].name}`

// ---- the bonuses --------------------------------------------------------------------------------

/** One step she was given, with the day it counts from (its finish's day, or the year's end / today). */
export interface TreeGift {
  year: number
  branch: BranchLetter
  step: number
  day: string
  finish?: TreeFinish
}

/** Every step of every year's tree, oldest first. */
export function treeGifts(tree: Tree | undefined, books: readonly Book[], today: string): TreeGift[] {
  const clean = cleanTree(tree, yearOfDay(today))
  if (!clean) return []
  const finishes = treeFinishes(books, today)
  const out: TreeGift[] = []
  for (const year of Object.keys(clean).map(Number).sort((a, b) => a - b)) {
    if (year > yearOfDay(today)) continue
    const fallback = `${year}-12-31` < today ? `${year}-12-31` : today
    for (const p of yearTree(clean, books, year, today, finishes).picks)
      out.push({ year, branch: p.branch, step: p.step, day: p.finish?.day ?? fallback, ...(p.finish && { finish: p.finish }) })
  }
  return out
}

const giftsOf = (gifts: readonly TreeGift[], branch: BranchLetter) => gifts.filter((g) => g.branch === branch)

/** Garden path: the steps standing by each finish day's stone (only picks with their finish). */
export function pathGifts(gifts: readonly TreeGift[]): Map<string, number[]> {
  const out = new Map<string, number[]>()
  for (const g of giftsOf(gifts, 'p')) if (g.finish) out.set(g.day, [...(out.get(g.day) ?? []), g.step])
  return out
}

/** Cookies & creatures: the cookies her picks gave, up to `today` (worked out, never stored, D-0033). */
export const treeCookies = (gifts: readonly TreeGift[], today: string): number =>
  giftsOf(gifts, 'c')
    .filter((g) => g.day <= today)
    .reduce((n, g) => n + TREE_COOKIES[g.step - 1], 0)

/** The id of a year's Choice tree egg (step 4 of Cookies & creatures). */
export const treeEggId = (year: number) => `m:tree-${year}`
/** Its tier from its id alone: rare one time in two, else uncommon (D-0033 §7: the same on every device). */
export const treeEggRare = (hash: number) => hash % 2 === 0

/** Cookies & creatures, step 4: the egg of each year that has it, with the day it came. */
export const treeEggGifts = (gifts: readonly TreeGift[]): Array<{ id: string; day: string }> =>
  giftsOf(gifts, 'c')
    .filter((g) => g.step === 4)
    .map((g) => ({ id: treeEggId(g.year), day: g.day }))

/** Village: extra shop pieces, each on its pick's day (in that year's street). */
export const villageGifts = (gifts: readonly TreeGift[]): Array<{ day: string; pieces: number; book?: Book }> =>
  giftsOf(gifts, 'v').map((g) => ({ day: g.day, pieces: TREE_SHOP_PIECES[g.step - 1], ...(g.finish && { book: g.finish.book }) }))

/** Village: the keepsakes of a year (steps 2 to 5). */
export const villageKeepsakes = (gifts: readonly TreeGift[], year: number): StepInfo[] =>
  giftsOf(gifts, 'v')
    .filter((g) => g.year === year && g.step >= 2)
    .map((g) => branchOf('v').steps[g.step - 1])

/** What the Veg patch gets from the tree (veg/patch.ts reads it). */
export interface VegBonus {
  /** pages of growth added for every bed */
  pages: number
  /** added to the chance of a rare surprise seed */
  rare: number
  /** extra kinds in the seed box */
  kinds: number
  /** of each starter vegetable, straight into the pantry */
  harvest: number
  /** extra beds (never past the last bed) */
  beds: number
}

export const NO_VEG_BONUS: VegBonus = { pages: 0, rare: 0, kinds: 0, harvest: 0, beds: 0 }

/** Veg patch: every year's steps together. */
export function vegBonus(gifts: readonly TreeGift[]): VegBonus {
  const out = { ...NO_VEG_BONUS }
  for (const g of giftsOf(gifts, 'g')) {
    if (g.step === 1) out.pages += TREE_VEG_PAGES
    else if (g.step === 2) out.rare += TREE_VEG_RARE
    else if (g.step === 3) out.kinds += 1
    else if (g.step === 4) out.harvest += TREE_VEG_HARVEST
    else out.beds += 1
  }
  out.rare = Math.min(0.5, Math.round(out.rare * 100) / 100)
  return out
}
