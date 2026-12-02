import { requestBookshop } from './bookshop/BookshopCard'

export type View = 'shelf' | 'dashboard' | 'series' | 'stats' | 'challenges' | 'calendar' | 'creatures' | 'garden' | 'darts' | 'orchestra'

export const VIEWS = [
  { view: 'shelf', icon: '📚', label: 'Bookshelf' },
  { view: 'dashboard', icon: '📊', label: 'Dashboard' },
  // every series with its covers (T-0132, D-0100); on a phone in More
  { view: 'series', icon: '🗂️', label: 'Series' },
  { view: 'stats', icon: '📈', label: 'Stats' },
  { view: 'challenges', icon: '🏆', label: 'Challenges' },
  { view: 'calendar', icon: '📅', label: 'Calendar' },
  { view: 'creatures', icon: '🐾', label: 'Creatures' },
  { view: 'garden', icon: '🌱', label: 'Garden' },
  // darts against The Bookworm (T-0150); on a phone in More
  { view: 'darts', icon: '🎯', label: 'Darts' },
  // the bandstand and her musicians on a stage of their own (Hanna, 2 Dec 2026): after the Bookshop
  { view: 'orchestra', icon: '🎻', label: 'Orchestra' },
] as const

/** The pages after the 🪙 Bookshop button, at the very end of the row (Hanna, 2 Dec 2026). */
export const AFTER_BOOKSHOP: readonly View[] = ['orchestra']

/**
 * Opening the Bookshop (D-0084, D-0109): it is no page of its own but opens over the dashboard,
 * so this asks for the shop and goes to the dashboard. The 🪙 Bookshop tab on a computer and
 * More › Bookshop on a phone both use this.
 */
export const openBookshop = (onView: (view: View) => void) => () => {
  requestBookshop()
  onView('dashboard')
}

/**
 * The pages, always in view as tabs on a computer: one click to switch (hidden on a phone, where
 * the page bar does this). After Darts a 🪙 Bookshop button that opens the shop (T-0141, T-0153):
 * a button, not a page, so never the current one; the 🎻 Orchestra tab comes after it.
 */
export function PageTabs({ view, onView, onBookshop }: { view: View; onView: (view: View) => void; onBookshop: () => void }) {
  const tab = (v: (typeof VIEWS)[number]) => (
    <button
      key={v.view}
      type="button"
      className={v.view === view ? 'page-tab active' : 'page-tab'}
      aria-current={v.view === view ? 'page' : undefined}
      aria-label={v.label}
      title={v.label}
      onClick={() => onView(v.view)}
    >
      <span aria-hidden>{v.icon}</span>
      <span className="page-tab-label">{v.label}</span>
    </button>
  )
  return (
    <nav className="page-tabs" aria-label="Pages">
      {VIEWS.filter((v) => !AFTER_BOOKSHOP.includes(v.view)).map(tab)}
      <button type="button" className="page-tab" aria-label="Bookshop" title="Bookshop" onClick={onBookshop}>
        <span aria-hidden>🪙</span>
        <span className="page-tab-label">Bookshop</span>
      </button>
      {VIEWS.filter((v) => AFTER_BOOKSHOP.includes(v.view)).map(tab)}
    </nav>
  )
}
