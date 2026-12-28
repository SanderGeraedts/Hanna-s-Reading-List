/**
 * Getting around (Hanna, 3 Dec 2026, TODO (4)): which pages are always in view as tabs, and
 * swiping between her three daily pages on a phone.
 *
 * Her tabs are kept only on this device (like the dashboard's arrangement): nothing here is part
 * of the shelf or sent to the server at Sander's home. Blocked storage or a bad value reads as
 * the usual tabs, and nothing here throws.
 */

import { isValleyPart } from './valley'

/** Everything the tabs and More can hold, in the order More lists them. */
export const TAB_IDS = [
  'shelf',
  'dashboard',
  'books',
  'year',
  // 🌍 Worlds and 🍬 Treats (Hanna, 27 Dec 2026): the Valley, Night, Reading nook and Passport,
  // and the Sweet shop and Macarons, each a page with tabs at the top
  'worlds',
  'treats',
  'veg',
  'darts',
  'games',
  'bookshop',
] as const
export type TabId = (typeof TAB_IDS)[number]

/** How many tabs are always in view; the rest go under More. */
export const MAX_TABS = 5

/** The usual tabs (Hanna's menu, 15 Dec 2026; Night went into Worlds on 27 Dec 2026). */
export const DEFAULT_TABS: readonly TabId[] = ['shelf', 'dashboard', 'year', 'darts', 'worlds']

export const isTabId = (x: unknown): x is TabId => typeof x === 'string' && (TAB_IDS as readonly string[]).includes(x)

/**
 * Opened from a tile on the 🎲 Games page instead (Hanna, 15 Dec 2026): never a tab, never under
 * More; a tab she had pinned for one of them is dropped.
 */
export const IN_GAMES: readonly TabId[] = ['veg', 'bookshop']
const inMenus = (id: TabId) => !IN_GAMES.includes(id)

/**
 * Pages folded into another page's tabs at the top (Hanna, 15 Dec 2026): the old page is no entry
 * of its own any more; a tab she had pinned for it becomes the page it went into.
 */
export const FOLDED_INTO: Readonly<Record<string, TabId>> = {
  calendar: 'year',
  challenges: 'year',
  series: 'books',
  stats: 'books',
  albums: 'books',
  // the Village, Aquarium, Creatures, Garden and Choice tree are opened from the valley (T-0231),
  // and the valley is a tab of 🌍 Worlds (Hanna, 27 Dec 2026), like Night, the nook and Passport
  village: 'worlds',
  aquarium: 'worlds',
  creatures: 'worlds',
  garden: 'worlds',
  tree: 'worlds',
  valley: 'worlds',
  night: 'worlds',
  orchestra: 'worlds',
  nook: 'worlds',
  passport: 'worlds',
  // ✍️ Authors is a tab of My books, the Sweet shop and Macarons of 🍬 Treats (Hanna, 27 Dec 2026)
  authors: 'books',
  sweets: 'treats',
  macarons: 'treats',
}
const folded = (t: unknown) => (typeof t === 'string' && Object.hasOwn(FOLDED_INTO, t) ? FOLDED_INTO[t] : t)

/**
 * A stored value made safe: unknown ids and repeats dropped (two tabs folded into the same page
 * become one), at most five; nothing left is the usual tabs.
 */
export function cleanTabs(raw: unknown): TabId[] {
  if (!Array.isArray(raw)) return [...DEFAULT_TABS]
  // a pinned 🧹 Tidy up became 🎲 Games (5 Dec 2026); Tidy up itself was taken out later that day (T-0166)
  const tabs = [...new Set(raw.map((t) => (t === 'tidy' ? 'games' : folded(t))).filter(isTabId).filter(inMenus))].slice(0, MAX_TABS)
  return tabs.length > 0 ? tabs : [...DEFAULT_TABS]
}

/** What goes under More: everything that isn't a tab, in the usual order. */
export const underMore = (tabs: readonly TabId[]): TabId[] => TAB_IDS.filter((id) => inMenus(id) && !tabs.includes(id))

/** Make it a tab, at the end (no change when five are already tabs). */
export const addTab = (tabs: readonly TabId[], id: TabId): TabId[] =>
  tabs.includes(id) || tabs.length >= MAX_TABS || !inMenus(id) ? [...tabs] : [...tabs, id]

/** Put it back under More; the last tab stays, so there is always one. */
export const removeTab = (tabs: readonly TabId[], id: TabId): TabId[] =>
  tabs.length <= 1 ? [...tabs] : tabs.filter((t) => t !== id)

/** Move a tab one place earlier (-1) or later (+1). */
export function moveTab(tabs: readonly TabId[], id: TabId, by: -1 | 1): TabId[] {
  const i = tabs.indexOf(id)
  const j = i + by
  if (i < 0 || j < 0 || j >= tabs.length) return [...tabs]
  const next = [...tabs]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

export const TABS_KEY = 'hannas-reading-list:page-tabs'

let cache: { text: string | null; value: TabId[] } | null = null

/** This device's tabs (the same array while nothing changes, for React). */
export function readTabs(): TabId[] {
  let text: string | null = null
  try {
    text = globalThis.localStorage?.getItem(TABS_KEY) ?? null
  } catch {
    text = null
  }
  if (cache && cache.text === text) return cache.value
  let value: TabId[]
  try {
    value = cleanTabs(text ? JSON.parse(text) : null)
  } catch {
    value = [...DEFAULT_TABS]
  }
  cache = { text, value }
  return value
}

/** The usual tabs, the same array every time (for the server's render). */
const DEFAULT_SNAPSHOT: TabId[] = [...DEFAULT_TABS]
export const defaultTabs = () => DEFAULT_SNAPSHOT

const listeners = new Set<() => void>()

/** Be told when the tabs change (here, or in another browser tab); returns the unsubscribe. */
export function subscribeTabs(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === TABS_KEY || e.key === null) listener()
  }
  globalThis.addEventListener?.('storage', onStorage)
  return () => {
    listeners.delete(listener)
    globalThis.removeEventListener?.('storage', onStorage)
  }
}

/** Keep her tabs on this device. True when they were stored. */
export function writeTabs(next: readonly TabId[]): boolean {
  let stored = false
  try {
    globalThis.localStorage?.setItem(TABS_KEY, JSON.stringify(cleanTabs(next)))
    stored = true
  } catch {
    // blocked storage: the change simply isn't kept
  }
  for (const l of listeners) l()
  return stored
}

/* ---- swiping on a phone ------------------------------------------------------------------ */

/** The only pages a swipe moves between, left to right (Hanna: her three daily pages). */
export const SWIPE_PAGES = ['dashboard', 'shelf', 'darts'] as const
export type SwipePage = (typeof SWIPE_PAGES)[number]

/**
 * Where a swipe goes: the finger moving left (`dx` < 0) brings the next page in from the right,
 * moving right the one before. Nothing from another page, or past either end.
 */
export function swipeTarget(view: string, dx: number): SwipePage | null {
  const i = (SWIPE_PAGES as readonly string[]).indexOf(view)
  if (i < 0 || dx === 0) return null
  const j = dx < 0 ? i + 1 : i - 1
  return j >= 0 && j < SWIPE_PAGES.length ? SWIPE_PAGES[j] : null
}

/** A clear swipe: far enough, mostly sideways (at least twice as wide as tall) and quick. */
export const SWIPE_MIN_PX = 70
export const SWIPE_MAX_MS = 700
export function isClearSwipe(dx: number, dy: number, ms: number): boolean {
  return Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) >= 2 * Math.abs(dy) && ms >= 0 && ms <= SWIPE_MAX_MS
}

/** The strip along each side of the screen where a swipe may start even over the 3D shelf. */
export const EDGE_PX = 28

/** Things a swipe never starts on: they have their own drag, scroll, typing or text. */
const OWN_GESTURE =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="slider"], [role="dialog"], dialog, [aria-modal="true"], [draggable="true"], .no-swipe, .bottom-bar, .bottom-more'

/** A drawing surface (the 3D shelf, the room, a creature) has its own drag and pinch. */
const CANVAS = 'canvas'

/**
 * Whether an element handles touches itself: it scrolls sideways, or it takes every touch for its
 * own drag (`touch-action: none`, like the star ratings and Arrange's handles).
 */
function ownTouches(el: Element): boolean {
  const style = globalThis.getComputedStyle?.(el)
  if (style?.touchAction === 'none') return true
  if (el.scrollWidth <= el.clientWidth + 1) return false
  const x = style?.overflowX ?? ''
  return x === 'auto' || x === 'scroll'
}

/**
 * Whether a swipe that starts on `target` at `x` may change the page: never on something with
 * its own gesture or inside a sideways scroller; on a canvas only from an edge strip.
 */
export function swipeMayStart(target: Element | null, x: number, width: number): boolean {
  if (!target) return true
  if (target.closest(OWN_GESTURE)) return false
  const nearEdge = x <= EDGE_PX || x >= width - EDGE_PX
  if (target.closest(CANVAS) && !nearEdge) return false
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    if (ownTouches(el)) return false
  }
  return true
}

/* ---- 🌙 Night joins her tabs once (Hanna, 4 Dec 2026) ------------------------------------------ */

export const NIGHT_TAB_KEY = 'hannas-reading-list:night-tab-added'

/**
 * The 🌙 Night page joins her tabs once on each device, at the end, when there is room (she can
 * still move it or put it under More, and it doesn't come back). With five tabs already it takes
 * Challenges' place (Hanna, 4 Dec 2026: Challenges moves under More, Night goes last); without
 * Challenges among the five it waits under More. Kept on this device only, like the tabs.
 */
export function addNightOnce(): void {
  try {
    if (globalThis.localStorage?.getItem(NIGHT_TAB_KEY)) return
    globalThis.localStorage?.setItem(NIGHT_TAB_KEY, '1')
  } catch {
    return
  }
  const tabs = readTabs()
  // Night is a tab of 🌍 Worlds now (27 Dec 2026)
  if (tabs.includes('worlds')) return
  if (tabs.length < MAX_TABS) writeTabs([...tabs, 'worlds'])
}

/* ---- pages with tabs at the top (Hanna, 15 Dec 2026) ----------------------------------------- */

/** A page with a row of tabs at the top: the menu entry it sits under, and its tabs (each a view). */
export interface Hub {
  id: string
  subs: readonly { view: string; label: string }[]
  /** reopens on the tab she used last (this device only) */
  remember: boolean
}

export const HUBS: readonly Hub[] = [
  {
    id: 'year',
    remember: true,
    subs: [
      { view: 'calendar', label: '📅 Calendar' },
      { view: 'challenges', label: '🏆 Challenges' },
      // 🎞️ Look back (Hanna, 28 Dec 2026, T-0273): the year so far, stories, wrap-ups, the Pop-up book
      { view: 'lookback', label: '🎞️ Look back' },
    ],
  },
  {
    id: 'books',
    remember: false,
    subs: [
      { view: 'series', label: '🗂️ Series' },
      { view: 'stats', label: '📈 Stats' },
      { view: 'albums', label: '📚 Albums' },
      // ✍️ Authors (T-0260; a tab here since Hanna, 27 Dec 2026)
      { view: 'authors', label: '✍️ Authors' },
    ],
  },
  // 🌍 Worlds (Hanna, 27 Dec 2026): reopens on the world she visited last
  {
    id: 'worlds',
    remember: true,
    subs: [
      { view: 'valley', label: '🏞️ Valley' },
      { view: 'night', label: '🌙 Night' },
      { view: 'nook', label: '🛋️ Reading nook' },
      { view: 'passport', label: '🛂 Passport' },
    ],
  },
  // 🍬 Treats (Hanna, 27 Dec 2026)
  {
    id: 'treats',
    remember: true,
    subs: [
      { view: 'sweets', label: '🍭 Sweet shop' },
      { view: 'macarons', label: '🧁 Macarons' },
    ],
  },
  // playing The Bookworm and the prediction bracket (T-0235)
  {
    id: 'darts',
    remember: false,
    subs: [
      { view: 'darts', label: '🎯 The Bookworm' },
      { view: 'bracket', label: '🔮 Bracket' },
    ],
  },
]

/**
 * Pages opened from a tab, which show that tab as selected while they are open: the Pop-up book is
 * a page of 🎞️ Look back (T-0273; a tab of My books before), so old `?view=popup` links land there.
 */
export const PAGE_OF_TAB: Readonly<Record<string, string>> = { popup: 'lookback' }

/** The tab of a page with tabs at the top that a view shows as selected: itself, or the tab it is a page of. */
export const subOf = (view: string): string => (Object.hasOwn(PAGE_OF_TAB, view) ? PAGE_OF_TAB[view] : view)

/** The menu entry a view sits under: itself, or the page it is a tab of. */
export function tabOf(view: string): string {
  // a part of the valley sits under 🌍 Worlds, like the valley itself
  if (isValleyPart(view)) return 'worlds'
  // the title A–Z plan (T-0248) is a page of Challenges, under My year
  if (view === 'azplan') return 'year'
  const sub = subOf(view)
  return HUBS.find((h) => h.subs.some((s) => s.view === sub))?.id ?? view
}

export const HUB_KEY = 'hannas-reading-list:hub-last'

function readLast(): Record<string, string> {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(HUB_KEY) ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

/** Where a click on a page's menu entry goes: its tab she used last, else its first. */
export function openHub(view: string): string {
  const hub = HUBS.find((h) => h.id === view)
  if (!hub) return view
  const last = readLast()[hub.id]
  return hub.remember && hub.subs.some((s) => s.view === last) ? last : hub.subs[0].view
}

/** Keep the tab she is on, so the page reopens on it. Never throws. */
export function rememberSub(page: string): void {
  const view = subOf(page)
  const hub = HUBS.find((h) => h.remember && h.subs.some((s) => s.view === view))
  if (!hub) return
  try {
    const last = readLast()
    if (last[hub.id] === view) return
    globalThis.localStorage?.setItem(HUB_KEY, JSON.stringify({ ...last, [hub.id]: view }))
  } catch {
    // blocked storage: it simply isn't kept
  }
}
