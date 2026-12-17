import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { GAMES, gamesWaiting, waitingText, waitsIn } from '#/lib/games'
import type { GameId, GamesState } from '#/lib/games'
import type { Holiday } from '#/lib/holidayStore'
import { PaperBoatsGame } from './PaperBoatsGame'
import { SpineSortGame } from './SpineSortGame'
import { TreasureMapGame } from './TreasureMapGame'
import { GardenGame } from './GardenGame'
import { PackingGame } from './PackingGame'
import { BookbindingGame } from './BookbindingGame'
import { BookPostGame } from './BookPostGame'
import { CoverJigsawGame } from './CoverJigsawGame'
import { BattlesGame } from './BattlesGame'

interface Props {
  books: readonly Book[]
  /** her reading days (readingDays, with the kept days) */
  days: ReadonlySet<string>
  games: GamesState
  /** the special editions and postcards kept: 12 each in the extras entry, 30 in the `games` field (T-0171) */
  caps?: { bind: number; post: number }
  /** a change to her games' saved state, made on it as it is now (saved with her shelf) */
  onGamesChange: (change: (now: GamesState) => GamesState) => void
  today: string
  /** the game in the address (?game=), or null for the playroom */
  game: GameId | null
  onOpen: (game: GameId | null) => void
  /** 0 when her sounds are off */
  volume?: number
  onShowBook?: (id: string) => void
  /** Bookbinding's "Use this colour on my shelf": the book's spine colour (updateBook) */
  onSetColour?: (id: string, color: string) => void
  /** her holiday (holiday mode): Packing's suitcase once it is over (T-0182) */
  holiday?: Holiday
  /** the 🥕 Veg patch page and the 🪙 Bookshop, opened from their tiles here (Hanna, 15 Dec 2026) */
  onOpenPage?: (page: 'veg' | 'bookshop') => void
  /** her account, for Bookish Battles' save (T-0228); null signed out */
  accountId?: string | null
}

/** The pages that live in the playroom as tiles of their own (Hanna, 15 Dec 2026). */
const PAGE_TILES = [
  { page: 'bookshop', icon: '🪙', name: 'Bookshop', blurb: 'Your shop, stocked by your reading.' },
  { page: 'veg', icon: '🥕', name: 'Veg patch', blurb: 'Grow vegetables from pages read, and cook them.' },
] as const

/**
 * The 🎲 Games page (Hanna, 5 December 2026): the playroom with a card per game and a dot where
 * something waits, and the game she opened.
 */
export function GamesPage({ books, days, games, caps, onGamesChange, today, game, onOpen, volume = 0, onShowBook, onSetColour, holiday, onOpenPage, accountId = null }: Props) {
  const waiting = useMemo(() => gamesWaiting(books, days, games, today), [books, days, games, today])
  const info = GAMES.find((g) => g.id === game)

  if (info) {
    return (
      <div className="dashboard">
        <div className="games-page">
          <header className="challenges-head games-head">
            <button type="button" className="btn small" onClick={() => onOpen(null)}>
              ← All games
            </button>
            <h1>
              <span aria-hidden>{info.icon}</span> {info.name}
            </h1>
          </header>
          {game === 'garden' && <GardenGame books={books} days={days} garden={games.garden} onChange={(f) => onGamesChange((now) => withKey(now, 'garden', f(now.garden)))} volume={volume} />}
          {game === 'pack' && <PackingGame books={books} pack={games.pack} today={today} onChange={(f) => onGamesChange((now) => withKey(now, 'pack', f(now.pack)))} volume={volume} onShowBook={onShowBook} holiday={holiday} />}
          {game === 'bind' && <BookbindingGame books={books} bind={games.bind} onChange={(f) => onGamesChange((now) => withKey(now, 'bind', f(now.bind)))} onSetColour={onSetColour} volume={volume} max={caps?.bind} />}
          {game === 'map' && <TreasureMapGame days={days} today={today} />}
          {game === 'boats' && <PaperBoatsGame books={books} />}
          {game === 'jigsaw' && <CoverJigsawGame books={books} today={today} volume={volume} onShowBook={onShowBook} />}
          {game === 'sort' && <SpineSortGame books={books} />}
          {game === 'battles' && <BattlesGame books={books} days={days} today={today} accountId={accountId} />}
          {game === 'post' && <BookPostGame books={books} post={games.post} today={today} onChange={(f) => onGamesChange((now) => withKey(now, 'post', f(now.post)))} volume={volume} onShowBook={onShowBook} max={caps?.post} />}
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
                <button type="button" className="games-card" onClick={() => onOpen(g.id)}>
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
                <button type="button" className="games-card" onClick={() => onOpenPage(t.page)}>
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

