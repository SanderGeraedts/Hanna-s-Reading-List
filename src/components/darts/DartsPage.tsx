import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { nickOf, opponentOf } from '#/lib/darts/store'
import { bracketsOn } from '#/lib/darts/predict'
import { decodeWindows } from '#/lib/darts/tournaments'
import type { SeriesCode } from '#/lib/darts/tour'
import { useDarts } from './useDarts'
import { usePredict } from './predict/usePredict'
import { TourYearPage } from './predict/TourYear'
import type { Mode } from './predict/BracketPage'
import { WalkOn, markWalkOnSeen, walkOnSeen } from './WalkOn'
import { DartsMore } from './DartsMore'
import { Tonight, nextTournament } from './Tonight'
import { SeasonTab } from './SeasonTab'
import { PlayersTab } from './PlayersTab'
import { CardsTab, usePackCount } from './CardsTab'
import { PlayerPage } from './PlayerPage'
import { PlayerOpenContext } from './PlayerLink'
import { InDartsPage } from './DartsFrame'
import { PLAYER_KEY, isPlayerEntry, playerEntry } from '#/lib/darts/playerHistory'
import type { OpenPlayer } from './PlayerLink'
import { MORE_EVENT, moreWanted, takeMoreWanted } from './moreRequest'

export { requestDartsMore } from './moreRequest'

export { REAL_DARTS_SCHEDULE } from './Tonight'

/**
 * The 🎯 Darts tab (T-0245 Design, Hanna's grill of 18 Dec 2026): the Tonight card on top, then a
 * row of tabs, 🔮 Bracket · 📊 Season · 👤 Players · 🃏 Cards (T-0261) · ⋯ More, then the chosen tab's cards.
 * The old "The Bookworm" page is ⋯ More now; the bracket page is 🔮 Bracket. The walk-on still
 * plays over the page when a new leg starts, whichever tab is open.
 */

/** The tab Darts was left on, for this visit to the app (the tester, 19 Dec 2026). */
let lastTab: DartsTab | null = null
/** Forget it (tests). */
export const forgetDartsTab = () => {
  lastTab = null
}

const playerIn = (state: unknown): string | null => (isPlayerEntry(state) ? String((state as Record<string, unknown>)[PLAYER_KEY]) : null)

export type DartsTab = 'bracket' | 'season' | 'players' | 'cards' | 'more'

export const DARTS_TABS: readonly { id: DartsTab; icon: string; label: string }[] = [
  { id: 'bracket', icon: '🔮', label: 'Bracket' },
  { id: 'season', icon: '📊', label: 'Season' },
  { id: 'players', icon: '👤', label: 'Players' },
  // 🃏 the trading cards (T-0261)
  { id: 'cards', icon: '🃏', label: 'Cards' },
  { id: 'more', icon: '⋯', label: 'More' },
]

interface Props {
  books: Book[]
  accountId: string | null
  onShowBook?: (id: string) => void
  /** today, for tests; the device's day otherwise */
  today?: string
  /** the tab to open on; else More when a link asked for it, Bracket when a bracket is on, else Season */
  start?: DartsTab
  /** the 🔮 Bracket tab's page (the running bracket, from the route); `mode` 🏁 Results from Tonight */
  renderBracket?: (o: { mode?: Mode }) => ReactNode
  /** a running bracket chosen in the season table */
  onPickBracket?: (id: string) => void
  /** the red dot: something to pick or enter in the bracket (Hanna, 6 and 15 Dec 2026) */
  due?: number
}

export function DartsPage({ books, accountId, onShowBook, today, start, renderBracket, onPickBracket, due = 0 }: Props) {
  const state = useDarts(accountId, books, today)
  const nick = nickOf(state.darts)
  const worm = opponentOf(state.darts)
  const [p] = usePredict()
  const pack = usePackCount(accountId, state.today, p)
  const windows = useMemo(() => decodeWindows(state.darts.t), [state.darts.t])
  const heading = useRef<HTMLHeadingElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const [scrollTo, setScrollTo] = useState<string | null>(null)
  const [tab, setTab] = useState<DartsTab>(() => {
    if (start) return start
    // only looked at here; taken once the page is on screen (below)
    if (moreWanted()) return 'more'
    // back on Darts: the tab she left it on (the tester, 19 Dec 2026)
    if (lastTab) return lastTab
    return bracketsOn(p, windows, state.today).length ? 'bracket' : 'season'
  })
  // 🏁 Results from Tonight: the bracket opens afresh in that mode
  const [bracketOpen, setBracketOpen] = useState<{ mode?: Mode; n: number }>({ n: 0 })
  // a series' year view opened from its link under Season (T-0218); Back returns here
  const [tourYear, setTourYear] = useState<SeriesCode | null>(null)
  // a player's page (T-0246): in place of the tabs; Back returns to the tab, the spot and the name tapped
  useEffect(() => {
    lastTab = tab
  }, [tab])
  // a player's page; back on Darts through the browser's back onto that page's entry: open again
  const [player, setPlayer] = useState<string | null>(() => playerIn(typeof window === 'undefined' ? null : window.history.state))
  const from = useRef<{ el: HTMLElement | null; y: number } | null>(player === null ? null : { el: null, y: 0 })
  const restore = useRef<{ el: HTMLElement | null; y: number } | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  // opening a page (T-0246 review): "← Back" just below the app's header, wherever she tapped
  useLayoutEffect(() => {
    if (player === null) return
    const box = scroller.current
    const page = box?.querySelector<HTMLElement>('.player-page')
    if (!box || !page) return
    const pad = parseFloat(getComputedStyle(box).scrollPaddingTop) || 0
    box.scrollTop = Math.max(0, box.scrollTop + page.getBoundingClientRect().top - box.getBoundingClientRect().top - pad)
  }, [player])
  const openPlayer = useCallback<OpenPlayer>((name, el) => {
    const n = name.trim()
    if (!n) return
    const h = window.history
    // (not in a state updater: those run twice in development)
    if (from.current === null) {
      // the page's own scroller (`.dashboard`), not the window: that never scrolls here
      from.current = { el, y: scroller.current?.scrollTop ?? 0 }
      // the browser's back closes the page again: an entry of its own, the same address
      h.pushState?.(playerEntry(h.state, n), '')
    } else h.replaceState?.(playerEntry(h.state, n), '')
    setPlayer(n)
  }, [])
  const closePlayer = useCallback(() => {
    restore.current = from.current
    from.current = null
    setPlayer(null)
  }, [])
  useEffect(() => {
    const on = () => {
      if (!isPlayerEntry(window.history.state)) closePlayer()
    }
    window.addEventListener('popstate', on)
    return () => window.removeEventListener('popstate', on)
  }, [closePlayer])
  useEffect(() => {
    if (player !== null || !restore.current) return
    const { el, y } = restore.current
    restore.current = null
    if (scroller.current) scroller.current.scrollTop = y
    if (el?.isConnected) el.focus({ preventScroll: true })
  }, [player])
  const back = () => {
    if (isPlayerEntry(window.history.state)) window.history.back()
    else closePlayer()
  }

  // a link to the old Bookworm page: its card, then while Darts is open already
  useEffect(() => {
    const first = takeMoreWanted()
    if (first) setScrollTo(first)
    const on = () => {
      const w = takeMoreWanted()
      if (w === null) return
      setTab('more')
      if (w) setScrollTo(w)
    }
    window.addEventListener(MORE_EVENT, on)
    return () => window.removeEventListener(MORE_EVENT, on)
  }, [])
  useEffect(() => {
    if (!scrollTo) return
    let tries = 0
    const find = () => {
      const h = document.getElementById(scrollTo)
      if (h) {
        h.scrollIntoView?.({ block: 'start' })
        h.focus?.({ preventScroll: true })
        setScrollTo(null)
      } else if (tries++ < 20) t = window.setTimeout(find, 100)
    }
    let t = window.setTimeout(find, 0)
    return () => window.clearTimeout(t)
  }, [scrollTo, tab])

  // the walk-on once per new leg on this device; `gone` keeps it gone once it went
  const [gone, setGone] = useState<string | null>(null)
  const leg = state.game?.current
  const walkOn = !!leg && leg.start <= state.today && gone !== leg.start + leg.number && !walkOnSeen(leg)
  const endWalkOn = () => {
    if (!leg) return
    markWalkOnSeen(leg)
    setGone(leg.start + leg.number)
    requestAnimationFrame(() => heading.current?.focus())
  }

  // the tab row stays at the top while she scrolls (Hanna, 23 Dec 2026: deep in the Worlds bracket on
  // her phone there was no way to Season, Players or More); the bracket's own bar sticks just below it
  useEffect(() => {
    const el = row.current
    const page = scroller.current
    if (!el || !page || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => page.style.setProperty('--darts-tabs-h', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => ro.disconnect()
  }, [tourYear])

  const choose = (next: DartsTab, focus = false) => {
    setTab(next)
    // keep the place at the tab row, not the top, when she was further down
    const el = row.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView?.({ block: 'start' })
    if (focus) requestAnimationFrame(() => document.getElementById(`darts-tab-${next}`)?.focus())
  }
  const openBracket = (mode?: Mode) => {
    setBracketOpen((o) => ({ mode, n: o.n + 1 }))
    choose('bracket')
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = DARTS_TABS.findIndex((x) => x.id === tab)
    const to = e.key === 'ArrowRight' ? (at + 1) % DARTS_TABS.length : e.key === 'ArrowLeft' ? (at + DARTS_TABS.length - 1) % DARTS_TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? DARTS_TABS.length - 1 : -1
    if (to < 0) return
    e.preventDefault()
    choose(DARTS_TABS[to].id, true)
  }

  if (tourYear) return <TourYearPage code={tourYear} today={state.today} onBack={() => setTourYear(null)} />
  const next = nextTournament(windows, state.today)
  return (
    <PlayerOpenContext.Provider value={openPlayer}>
    <div className="dashboard" ref={scroller}>
      <div className="darts-page">
        <header className="challenges-head">
          <h1 ref={heading} tabIndex={-1}>
            🎯 Darts
          </h1>
        </header>
        <Tonight nick={nick} today={state.today} calendar={state.darts.t} onBracket={openBracket} />
        {player !== null && <PlayerPage name={player} onBack={back} />}
        <div hidden={player !== null} className="darts-tabs-wrap">
        <div className="darts-tabs" role="tablist" aria-label="Darts" ref={row} onKeyDown={onKey}>
          {DARTS_TABS.map((x) => (
            <button
              key={x.id}
              id={`darts-tab-${x.id}`}
              type="button"
              role="tab"
              className={x.id === tab ? 'darts-tab on' : 'darts-tab'}
              aria-selected={x.id === tab}
              aria-controls="darts-tabpanel"
              tabIndex={x.id === tab ? 0 : -1}
              aria-label={x.id === 'cards' && pack > 0 ? `Cards, ${pack} new ${pack === 1 ? 'card' : 'cards'} to open` : undefined}
              onClick={() => choose(x.id)}
            >
              <span aria-hidden className="bracket-tab-icon">
                {x.icon}
                {x.id === 'bracket' && due > 0 && <span className="bracket-due-dot" />}
                {x.id === 'cards' && pack > 0 && <span className="tcards-badge">{pack > 9 ? '9+' : pack}</span>}
              </span>
              <span className="darts-tab-word">{x.label}</span>
              {x.id === 'bracket' && due > 0 && <span className="visually-hidden">: something to fill in</span>}
            </button>
          ))}
        </div>
        <div className="darts-tabpanel" role="tabpanel" id="darts-tabpanel" aria-labelledby={`darts-tab-${tab}`}>
          <InDartsPage.Provider value={true}>
          {tab === 'bracket' &&
            (renderBracket ? (
              <div key={bracketOpen.n}>{renderBracket({ mode: bracketOpen.mode })}</div>
            ) : (
              <NoBracket next={next} />
            ))}
          {tab === 'season' && <SeasonTab nick={nick} today={state.today} onOpenBracket={(id) => (onPickBracket?.(id), choose('bracket'))} onTourYear={setTourYear} />}
          {tab === 'players' && <PlayersTab />}
          {tab === 'cards' && <CardsTab accountId={accountId} today={state.today} />}
          {tab === 'more' && <DartsMore books={books} state={state} nick={nick} worm={worm} onShowBook={onShowBook} />}
          </InDartsPage.Provider>
        </div>
        </div>
      </div>
      {walkOn && leg && <WalkOn leg={leg} nick={nick} worm={worm} onDone={endWalkOn} />}
    </div>
    </PlayerOpenContext.Provider>
  )
}

/** The 🔮 Bracket tab while no bracket is on. */
export function NoBracket({ next }: { next: string | null }) {
  return (
    <section className="dash-card" aria-labelledby="darts-nobracket-title">
      <h2 id="darts-nobracket-title" className="visually-hidden">
        Bracket
      </h2>
      <p>{next ? `No bracket is on right now. The next one: ${next}.` : 'No bracket is on right now.'}</p>
    </section>
  )
}
