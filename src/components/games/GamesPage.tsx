import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { GAMES, gamesWaiting, waitingText, waitsIn } from '#/lib/games'
import type { GameId, GamesState } from '#/lib/games'
import type { Holiday } from '#/lib/holidayStore'
import { ACCENT_OF, GAME_ACCENT } from '#/lib/look'
import { GardenGame } from './GardenGame'
import { PackingGame } from './PackingGame'
import { openedIn } from './useWalledGarden'
import type { WalledPlay } from './useWalledGarden'

interface Props {
  books: readonly Book[]
  /** her reading days (readingDays, with the kept days) */
  days: ReadonlySet<string>
  games: GamesState
  /** a change to her games' saved state, made on it as it is now (saved with her shelf) */
  onGamesChange: (change: (now: GamesState) => GamesState) => void
  /** the walled garden with areas (T-0301); without it the garden is as it was before them */
  walled?: WalledPlay
  today: string
  /** the game in the address (?game=), or null for the playroom */
  game: GameId | null
  onOpen: (game: GameId | null) => void
  /** 0 when her sounds are off */
  volume?: number
  onShowBook?: (id: string) => void
  /** her holiday (holiday mode): Packing's suitcase once it is over (T-0182) */
  holiday?: Holiday
  /** the 🥕 Veg patch page and the 🪙 Bookshop, opened from their tiles here (Hanna, 15 Dec 2026) */
  onOpenPage?: (page: 'veg' | 'bookshop') => void
}

/** The pages that live in the playroom as tiles of their own (Hanna, 15 Dec 2026). */
const PAGE_TILES = [
  { page: 'bookshop', tint: GAME_ACCENT.bookshop, icon: '🪙', name: 'Bookshop', blurb: 'Your shop, stocked by your reading.' },
  { page: 'veg', tint: ACCENT_OF.veg, icon: '🥕', name: 'Veg patch', blurb: 'Grow vegetables from pages read, and cook them.' },
] as const

/**
 * The 🎲 Games page (Hanna, 5 December 2026): the playroom with a card per game and a dot where
 * something waits, and the game she opened.
 */
export function GamesPage({ books, days, games, onGamesChange, walled, today, game, onOpen, volume = 0, onShowBook, holiday, onOpenPage }: Props) {
  const opened = walled && openedIn(walled)
  const waiting = useMemo(() => gamesWaiting(books, days, { ...games, opened }, today), [books, days, games, opened, today])
  const info = GAMES.find((g) => g.id === game)

  if (info) {
    const head = (
      <>
        <button type="button" className="btn page-back" onClick={() => onOpen(null)}>
          ← All games
        </button>
        <header className="challenges-head">
          <h1>
            <span aria-hidden>{info.icon}</span> {info.name}
          </h1>
        </header>
      </>
    )
    return (
      <div className="dashboard">
        <div className="games-page">
          {game === 'garden' && head}
          {game === 'garden' && <GardenGame books={books} days={days} garden={games.garden} walled={walled} onChange={(f) => onGamesChange((now) => withKey(now, 'garden', f(now.garden)))} volume={volume} />}
          {game === 'pack' && <PackingGame head={head} books={books} pack={games.pack} today={today} onChange={(f) => onGamesChange((now) => withKey(now, 'pack', f(now.pack)))} volume={volume} onShowBook={onShowBook} holiday={holiday} />}
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard">
      <div className="games-page">
        <header className="challenges-head">
          <h1>🎲 Games</h1>
        </header>
        <ul className="games-cards">
          {GAMES.map((g) => {
            const dot = waitsIn(waiting, g.id)
            const text = waitingText(waiting, g.id)
            return (
              <li key={g.id}>
                <button type="button" className="games-card" data-tint={GAME_ACCENT[g.id]} onClick={() => onOpen(g.id)}>
                  <span className="games-card-icon" aria-hidden>
                    {g.icon}
                  </span>
                  <span className="games-card-text">
                    <strong>
                      {g.name}
                      {dot && (
                        <span className="games-dot" role="img" aria-label="something waits">
                          {' '}
                        </span>
                      )}
                    </strong>
                    <span className="small-text muted">{g.blurb}</span>
                    {text && <span className="small-text games-waits">{text}</span>}
                  </span>
                </button>
              </li>
            )
          })}
          {onOpenPage &&
            PAGE_TILES.map((t) => (
              <li key={t.page}>
                <button type="button" className="games-card" data-tint={t.tint} onClick={() => onOpenPage(t.page)}>
                  <span className="games-card-icon" aria-hidden>
                    {t.icon}
                  </span>
                  <span className="games-card-text">
                    <strong>{t.name}</strong>
                    <span className="small-text muted">{t.blurb}</span>
                  </span>
                </button>
              </li>
            ))}
        </ul>
      </div>
    </div>
  )
}

function withKey<K extends keyof GamesState>(now: GamesState, key: K, value: GamesState[K] | undefined): GamesState {
  const next = { ...now }
  if (value === undefined) delete next[key]
  else next[key] = value
  return next
}

