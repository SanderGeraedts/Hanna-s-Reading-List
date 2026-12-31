import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Dialog, DialogFoot } from './Dialog'
import { requestBookshop } from './bookshop/bookshopRequest'
import { DEFAULT_TABS, HUBS, MAX_TABS, addNightOnce, addTab, defaultTabs, moveTab, readTabs, removeTab, subOf, subscribeTabs, tabOf, underMore, writeTabs } from '#/lib/pageTabs'
import type { TabId } from '#/lib/pageTabs'

export type View = 'shelf' | 'dashboard' | 'series' | 'stats' | 'challenges' | 'calendar' | 'creatures' | 'garden' | 'village' | 'aquarium' | 'veg' | 'tree' | 'night' | 'darts' | 'albums' | 'games' | 'bracket' | 'popup' | 'lookback' | 'year' | 'books' | 'valley' | 'azplan' | 'nook' | 'passport' | 'authors' | 'about' | 'sweets' | 'macarons' | 'worlds' | 'treats' | 'settings'

export const VIEWS = [
  { view: 'shelf', icon: '📚', label: 'Bookshelf' },
  { view: 'dashboard', icon: '📊', label: 'Dashboard' },
  // every series with its covers (T-0132, D-0100)
  { view: 'series', icon: '🗂️', label: 'Series' },
  // every author on her shelf, most read first, a page each (T-0260): under More, unless she pins it
  { view: 'authors', icon: '✍️', label: 'Authors' },
  { view: 'stats', icon: '📈', label: 'Stats' },
  { view: 'challenges', icon: '🏆', label: 'Challenges' },
  { view: 'calendar', icon: '📅', label: 'Calendar' },
  { view: 'creatures', icon: '🐾', label: 'Creatures' },
  { view: 'garden', icon: '🌱', label: 'Valley garden' },
  // the valley: the village, pond, creatures, garden and Choice tree on one felt page (T-0231, 17 Dec 2026)
  { view: 'valley', icon: '🏞️', label: 'Valley' },
  // her village of cottages, surprise buildings and treehouses on a drawn hillside (T-0173, 9 Dec 2026)
  { view: 'village', icon: '🏡', label: 'Village' },
  // a fish for every finished book, one tank per reading year (T-0177, 9 Dec 2026)
  { view: 'aquarium', icon: '🐠', label: 'Aquarium' },
  // pages read grow surprise vegetables she cooks into felt recipe cards (T-0189, 10 Dec 2026)
  { view: 'veg', icon: '🥕', label: 'Veg patch' },
  // a bonus to choose after every finished book, growing a yearly tree (T-0190, 10 Dec 2026)
  { view: 'tree', icon: '🌳', label: 'Choice tree' },
  // her nights: the sky, the sheep, the night stage and tonight's sleep read (Hanna, 4 Dec 2026)
  { view: 'night', icon: '🌙', label: 'Night' },
  // darts against The Bookworm (T-0150)
  { view: 'darts', icon: '🎯', label: 'Darts' },
  // her twelve albums on one shelf (Hanna, 5 Dec 2026): under More, unless she pins it
  { view: 'albums', icon: '🖼️', label: 'Albums' },
  // the playroom: the walled garden and Packing (Hanna, 5 Dec 2026): under More, unless she pins it
  { view: 'games', icon: '🎲', label: 'Games' },
  // a felt reading corner that fills up with the year's reading (T-0254, 24 Dec 2026): under More, unless she pins it
  { view: 'nook', icon: '🛋️', label: 'Reading nook' },
  // a felt reading passport per year, a stamp per story country (T-0255): under More, unless she pins it
  { view: 'passport', icon: '🛂', label: 'Passport' },
  // a felt sweet jar for every finished book, one shop per year (T-0265): under More, unless she pins it
  { view: 'sweets', icon: '🍭', label: 'Sweet shop' },
  // a crocheted macaron for every finished book on a vintage cake stand, one per year (T-0266): under More, unless she pins it
  { view: 'macarons', icon: '🧁', label: 'Macarons' },
] as const

/**
 * Opening the Bookshop (D-0084, D-0109): it is no page of its own but opens over the dashboard,
 * so this asks for the shop and goes to the dashboard. The 🪙 Bookshop tab or More › Bookshop.
 */
export const openBookshop = (onView: (view: View) => void) => () => {
  requestBookshop()
  onView('dashboard')
}

/** A tab's icon and name: a page, or the 🪙 Bookshop (a button that opens the shop, never the current page). */
export function tabInfo(id: TabId): { icon: string; label: string; short: string } {
  if (id === 'bookshop') return { icon: '🪙', label: 'Bookshop', short: 'Bookshop' }
  // Calendar and Challenges as two tabs at the top (Hanna, 15 Dec 2026)
  // Series, Stats and Albums as three tabs at the top (Hanna, 15 Dec 2026)
  if (id === 'books') return { icon: '📖', label: 'My books', short: 'My books' }
  if (id === 'year') return { icon: '🗓️', label: 'My year', short: 'My year' }
  // pages with tabs at the top (Hanna, 27 Dec 2026)
  if (id === 'worlds') return { icon: '🌍', label: 'Worlds', short: 'Worlds' }
  if (id === 'treats') return { icon: '🍬', label: 'Treats', short: 'Treats' }
  const v = VIEWS.find((x) => x.view === id)!
  return { icon: v.icon, label: v.label, short: id === 'shelf' ? 'Shelf' : v.label }
}

/** Her tabs on this device (Hanna, 3 Dec 2026): five always in view, the rest under More. */
export function useMyTabs(): [TabId[], (next: TabId[]) => void] {
  const tabs = useSyncExternalStore(subscribeTabs, readTabs, defaultTabs)
  // 🌙 Night joins her tabs once on this device, when there is room (Hanna, 4 Dec 2026)
  useEffect(() => addNightOnce(), [])
  return [tabs, writeTabs]
}

interface NavProps {
  view: View
  onView: (view: View) => void
  onBookshop: () => void
  /** A red dot on the Darts tab: a prediction bracket has something to fill in (Hanna, 6 and 15 Dec 2026). */
  dartsDue?: number
  /** A gold dot on Worlds: something small to see in one of them (T-0295). Not Darts' red one: nothing waits for her. */
  worldsDot?: boolean
}

/** What the gold dot says. */
const SMALL = ', something small to see'

/** A tab's icon, with the small red dot when something waits. */
function DotIcon({ icon, dot, gold = false }: { icon: string; dot: boolean; gold?: boolean }) {
  return (
    <span aria-hidden className="bracket-tab-icon">
      {icon}
      {dot && <span className="bracket-due-dot" />}
      {gold && <span className="gold-dot" />}
    </span>
  )
}

/**
 * The tabs at the top of a page that holds several (Hanna, 15 Dec 2026): My year, My books and
 * so on. Nothing for any other page. The same look as the tabs in the add-a-book sheet.
 */
export function HubTabs({ view: page, onView, goldAt = null }: { view: string; onView: (view: View) => void; /** the tab with something small to see (T-0295) */ goldAt?: string | null }) {
  // a page of a tab (the Pop-up book in Look back) shows that tab as selected
  const view = subOf(page)
  const hub = HUBS.find((h) => h.subs.some((x) => x.view === view))
  // (Darts has its own tab row inside the page: Bracket / Season / Players / More, T-0245)
  if (!hub) return null
  return (
    <div className={`tabs hub-tabs hub-tabs-${hub.id}`} role="tablist" aria-label={tabInfo(hub.id as TabId).label}>
      {hub.subs.map((x) => (
        <button key={x.view} type="button" role="tab" className={x.view === view ? 'tab active' : 'tab'} aria-selected={x.view === view} onClick={() => onView(x.view as View)}>
          {/* five tabs with their emoji don't fit on a phone: My books shows only the names there (T-0294) */}
          <span className="hub-emoji">
            {x.label.slice(0, x.label.indexOf(' ') + 1)}
            {goldAt === x.view && <span className="gold-dot" />}
          </span>
          {x.label.slice(x.label.indexOf(' ') + 1)}
          {goldAt === x.view && <span className="visually-hidden">{SMALL}</span>}
        </button>
      ))}
    </div>
  )
}

/** Close a little menu on Escape or a press anywhere outside it. */
function useCloseOutside(open: boolean, close: () => void, inside: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const onDown = (e: PointerEvent) => {
      if (inside.current && !inside.current.contains(e.target as Node)) close()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open, close, inside])
}

/** What More holds: the pages that aren't tabs, the Bookshop in its place, ✏️ Pick my tabs and ⚙️ Settings (T-0274). */
function MoreMenu({ view, tabs, worldsDot, className, go, onBookshop, onPick }: { view: View; tabs: TabId[]; worldsDot: boolean; className: string; go: (to: View) => void; onBookshop: () => void; onPick: () => void }) {
  return (
    <div className={className} role="menu" aria-label="More pages">
      {underMore(tabs).map((id) => {
        const t = tabInfo(id)
        return (
          <button
            key={id}
            type="button"
            role="menuitem"
            aria-current={id === tabOf(view) ? 'page' : undefined}
            onClick={() => (id === 'bookshop' ? onBookshop() : go(id))}
          >
            <DotIcon icon={t.icon} dot={false} gold={id === 'worlds' && worldsDot} /> {t.label}
            {id === 'worlds' && worldsDot && <span className="visually-hidden">{SMALL}</span>}
          </button>
        )
      })}
      <button type="button" role="menuitem" className="pick-tabs-item" onClick={onPick}>
        <span aria-hidden>✏️</span> Pick my tabs
      </button>
      <button type="button" role="menuitem" aria-current={view === 'settings' ? 'page' : undefined} onClick={() => go('settings')}>
        <span aria-hidden>⚙️</span> Settings
      </button>
    </div>
  )
}

/** The More button in view, at the top or in the phone's bar: the menu it opened from is gone. */
const moreButton = () => [...document.querySelectorAll<HTMLElement>('nav[aria-label="Pages"] [aria-haspopup="menu"]')].find((b) => b.offsetParent) ?? null

/** The More button, its menu and the Pick my tabs sheet, shared by the tabs at the top and the phone's bar. */
function useMore(view: View, tabs: TabId[], onView: (view: View) => void, onBookshop: () => void, className: string, worldsDot: boolean) {
  const [open, setOpen] = useState(false)
  const [picking, setPicking] = useState(false)
  const close = () => setOpen(false)
  const menu = open ? (
    <MoreMenu
      view={view}
      tabs={tabs}
      worldsDot={worldsDot}
      className={className}
      go={(to) => {
        setOpen(false)
        onView(to)
      }}
      onBookshop={() => {
        setOpen(false)
        onBookshop()
      }}
      onPick={() => {
        setOpen(false)
        setPicking(true)
      }}
    />
  ) : null
  const sheet = picking ? <PickTabs onClose={() => setPicking(false)} returnFocus={moreButton} /> : null
  const inMore = !tabs.includes(tabOf(view) as TabId)
  return { open, setOpen, close, menu, sheet, inMore }
}

/**
 * The pages at the top on a computer (hidden on a phone, where the page bar does this): her five
 * tabs, one click each, and ⋯ More for the rest (Hanna, 3 Dec 2026).
 */
export function PageTabs({ view, onView, onBookshop, dartsDue = 0, worldsDot = false }: NavProps) {
  const [tabs] = useMyTabs()
  const wrap = useRef<HTMLDivElement>(null)
  const more = useMore(view, tabs, onView, onBookshop, 'page-more', worldsDot)
  useCloseOutside(more.open, more.close, wrap)
  return (
    <nav className="page-tabs" aria-label="Pages">
      {tabs.map((id) => {
        const t = tabInfo(id)
        const current = id === tabOf(view)
        const dot = id === 'darts' && dartsDue > 0
        const gold = id === 'worlds' && worldsDot
        return (
          <button
            key={id}
            type="button"
            className={current ? 'page-tab active' : 'page-tab'}
            aria-current={current ? 'page' : undefined}
            aria-label={dot ? `${t.label}: something to fill in` : gold ? t.label + SMALL : t.label}
            title={t.label}
            onClick={() => (id === 'bookshop' ? onBookshop() : onView(id))}
          >
            <DotIcon icon={t.icon} dot={dot} gold={gold} />
            <span className="page-tab-label">{t.label}</span>
          </button>
        )
      })}
      <div className="page-more-wrap" ref={wrap}>
        <button
          type="button"
          className={more.inMore || more.open ? 'page-tab active' : 'page-tab'}
          aria-label="More pages"
          title="More pages"
          aria-expanded={more.open}
          aria-haspopup="menu"
          onClick={() => more.setOpen((o) => !o)}
        >
          <span aria-hidden>⋯</span>
          <span className="page-tab-label">More</span>
        </button>
        {more.menu}
      </div>
      {more.sheet}
    </nav>
  )
}

/**
 * The phone's page bar (T-0121): her five tabs in reach of her thumb, and More for the rest. On a
 * computer the tabs at the top do this; this bar is only shown on a phone.
 */
export function BottomBar({ view, onView, onBookshop, dartsDue = 0, worldsDot = false }: NavProps) {
  const [tabs] = useMyTabs()
  const more = useMore(view, tabs, onView, onBookshop, 'bottom-more', worldsDot)
  return (
    <>
      {more.open && <div className="bottom-more-backdrop" onClick={more.close} />}
      <nav className="bottom-bar" aria-label="Pages">
        {more.menu}
        {tabs.map((id) => {
          const t = tabInfo(id)
          const current = id === tabOf(view)
          const dot = id === 'darts' && dartsDue > 0
          const gold = id === 'worlds' && worldsDot
          return (
            <button
              key={id}
              type="button"
              className={current ? 'bottom-tab active' : 'bottom-tab'}
              aria-current={current ? 'page' : undefined}
              aria-label={dot ? `${t.short}: something to fill in` : gold ? t.short + SMALL : undefined}
              onClick={() => {
                more.close()
                if (id === 'bookshop') onBookshop()
                else onView(id)
              }}
            >
              <DotIcon icon={t.icon} dot={dot} gold={gold} />
              <span className="bottom-tab-label">{t.short}</span>
            </button>
          )
        })}
        <button
          type="button"
          className={more.inMore || more.open ? 'bottom-tab active' : 'bottom-tab'}
          aria-expanded={more.open}
          aria-haspopup="menu"
          onClick={() => more.setOpen((m) => !m)}
        >
          <span aria-hidden>⋯</span>
          <span className="bottom-tab-label">More</span>
        </button>
      </nav>
      {more.sheet}
    </>
  )
}

/**
 * ✏️ Pick my tabs (Hanna, 3 Dec 2026): which pages are always in view as tabs (up to five, in her
 * order), the same on the phone and the computer; the rest wait under More. Kept on this device.
 */
export function PickTabs({ onClose, returnFocus }: { onClose: () => void; returnFocus?: () => HTMLElement | null }) {
  const [tabs, setTabs] = useMyTabs()
  const full = tabs.length >= MAX_TABS
  const same = tabs.length === DEFAULT_TABS.length && tabs.every((t, i) => t === DEFAULT_TABS[i])
  return (
    <Dialog title="Pick my tabs" onClose={onClose} returnFocus={returnFocus}>
      <p className="small-text muted">Up to {MAX_TABS} pages always in view, on your phone and your computer. The rest wait under More.</p>
      <h3 className="pick-tabs-h">Your tabs</h3>
      <ol className="pick-tabs-list">
        {tabs.map((id, i) => {
          const t = tabInfo(id)
          return (
            <li key={id}>
              <span className="pick-tabs-name">
                <span aria-hidden>{t.icon}</span> {t.label}
              </span>
              <button type="button" className="btn small icon" aria-label={`Move ${t.label} earlier`} disabled={i === 0} onClick={() => setTabs(moveTab(tabs, id, -1))}>
                ◀
              </button>
              <button type="button" className="btn small icon" aria-label={`Move ${t.label} later`} disabled={i === tabs.length - 1} onClick={() => setTabs(moveTab(tabs, id, 1))}>
                ▶
              </button>
              <button type="button" className="btn small" aria-label={`Put ${t.label} under More`} disabled={tabs.length <= 1} onClick={() => setTabs(removeTab(tabs, id))}>
                To More
              </button>
            </li>
          )
        })}
      </ol>
      <h3 className="pick-tabs-h">Under More</h3>
      {full && <p className="small-text muted">Five tabs: put one under More to make room.</p>}
      <ul className="pick-tabs-list">
        {underMore(tabs).map((id) => {
          const t = tabInfo(id)
          return (
            <li key={id}>
              <span className="pick-tabs-name">
                <span aria-hidden>{t.icon}</span> {t.label}
              </span>
              <button type="button" className="btn small" aria-label={`Make ${t.label} a tab`} disabled={full} onClick={() => setTabs(addTab(tabs, id))}>
                Make a tab
              </button>
            </li>
          )
        })}
      </ul>
      <DialogFoot>
        <button type="button" className="btn" disabled={same} onClick={() => setTabs([...DEFAULT_TABS])}>
          Back to the usual tabs
        </button>
        <button type="button" className="btn primary" onClick={onClose}>
          Done
        </button>
      </DialogFoot>
    </Dialog>
  )
}
