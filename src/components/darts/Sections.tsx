import type { Book } from '#/lib/library'
import type { DartsSet, Game, Leg, Match } from '#/lib/darts/game'
import { MOMENT_LABEL } from '#/lib/darts/moments'
import type { Moment } from '#/lib/darts/moments'
import { checkoutFor } from '#/lib/darts/checkout'
import { averageText } from '#/lib/darts/stats'
import type { DartsStats } from '#/lib/darts/stats'
import { checkoutText } from '#/lib/darts/history'
import type { BestNight, CheckoutRate, HistoryMatch, MonthAverage, TournamentRecord } from '#/lib/darts/history'
import { MatchHistory, MonthBars, TournamentRecords, bestNightDay } from './StatsMore'
import { Cover } from '../common'
import { Bookworm } from './Bookworm'
import { MatchLevel } from './MatchLevel'
import type { MatchLevelNow } from './useDarts'

/** The darts page's cards (T-0150 Design §3.1–§3.5). */

const where = (leg: Leg) => `Match ${leg.match} · Set ${leg.set} · Leg ${leg.number}`
export const legWhere = where

/** where she can check out while on a finish (Hanna, 4 December 2026) */
export const nextChance = (next: { title: string; quarter: number; page: number } | null | undefined) =>
  next ? `On a finish! Check out at page ${next.page} of ${next.title} (${next.quarter}%), or by finishing any book.` : 'On a finish! Check out by finishing any book.'

export function Scoreboard({
  game,
  nick,
  worm,
  caller,
  banter,
  next,
}: {
  game: Game
  nick: string
  worm: string
  caller: string | null
  banter: string
  next?: { title: string; quarter: number; page: number } | null
}) {
  const leg = game.current
  const match = game.matches.at(-1)!
  const set = match.sets.at(-1)!
  const herLeft = leg.herLeft
  const checkingOut = herLeft <= 0
  const herAhead = herLeft < leg.wormLeft
  const wormAhead = leg.wormLeft < herLeft
  const hint = herLeft > 0 && herLeft <= 170 ? checkoutFor(herLeft) : null
  return (
    <section className="dash-card darts-scoreboard-card darts-wide" aria-labelledby="darts-scoreboard-title">
      <h2 id="darts-scoreboard-title" className="visually-hidden">
        Scoreboard
      </h2>
      <div className="darts-board">
        <table className="darts-table">
          <caption className="visually-hidden">{`Scoreboard, match ${leg.match}, set ${leg.set}, leg ${leg.number}`}</caption>
          <thead>
            <tr>
              <td />
              <th scope="col">Sets</th>
              <th scope="col">Legs</th>
              <th scope="col">Left</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className="darts-name">
                <span className={herAhead ? 'darts-lead' : 'darts-lead off'} aria-hidden>
                  ●
                </span>
                <span className="darts-name-text">{nick}</span>
              </th>
              <td>{match.her}</td>
              <td>{set.her}</td>
              <td className={herAhead || checkingOut ? 'darts-left strong' : 'darts-left'}>
                {checkingOut ? <span className="darts-check">Check out!</span> : herLeft}
              </td>
            </tr>
            <tr>
              <th scope="row" className="darts-name">
                <span className={wormAhead ? 'darts-lead' : 'darts-lead off'} aria-hidden>
                  ●
                </span>
                <span className="darts-name-text">{worm}</span>
              </th>
              <td>{match.worm}</td>
              <td>{set.worm}</td>
              <td className={wormAhead ? 'darts-left strong' : 'darts-left'}>{Math.max(0, leg.wormLeft)}</td>
            </tr>
          </tbody>
        </table>
        {hint && <p className="darts-hint small-text">Checkout: {hint}</p>}
        {checkingOut && !leg.winner && <p className="darts-hint small-text">{nextChance(next)}</p>}
        <p className="darts-where small-text">{leg.rematch ? `Rematch · you start on ${leg.startAt}` : where(leg)}</p>
      </div>
      {caller && <p className="darts-caller">{caller}</p>}
      <p className="darts-banter">
        <Bookworm head size={32} />
        <span>{banter}</span>
      </p>
    </section>
  )
}

function Chips({ moments }: { moments: Array<{ kind: Moment }> }) {
  // small icons instead of pills (Hanna, 30 November): the big moments with an icon, tons counted
  const count = (k: Moment) => moments.filter((m) => m.kind === k).length
  const parts = [
    ...(['nine-darter', 'big-fish', 'bullseye', '180'] as const).flatMap((k) => {
      const n = count(k)
      return n ? [`${MOMENT_ICON[k]} ${MOMENT_LABEL[k]}${n > 1 ? ` ×${n}` : ''}`] : []
    }),
    ...(count('ton-forty') ? [plural(count('ton-forty'), 'ton-forty').replace('ton-fortys', 'ton-forties')] : []),
    ...(count('ton') ? [plural(count('ton'), 'ton')] : []),
  ]
  if (!parts.length) return null
  return <span className="darts-moments muted small-text">{parts.join(' · ')}</span>
}

const MOMENT_ICON: Record<'nine-darter' | 'big-fish' | 'bullseye' | '180', string> = {
  'nine-darter': '✨',
  'big-fish': '🐟',
  bullseye: '🎯',
  '180': '🔥',
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

export function ThisMatch({
  match,
  nick,
  worm,
  books,
  today,
  onShowBook,
  level,
}: {
  match: Match
  nick: string
  worm: string
  books: Map<string, Book>
  today: string
  onShowBook?: (id: string) => void
  /** easy, normal or hard (T-0207), for the match being played */
  level?: MatchLevelNow
}) {
  const sets = [...match.sets].reverse()
  return (
    <section className="dash-card" aria-labelledby="darts-match-title">
      <h2 id="darts-match-title">This match</h2>
      {level && level.match === match.number && <MatchLevel now={level} worm={worm} />}
      {sets.map((s) => (
        <SetRows key={s.set} set={s} nick={nick} worm={worm} books={books} today={today} onShowBook={onShowBook} />
      ))}
    </section>
  )
}

function SetRows({
  set,
  nick,
  worm,
  books,
  today,
  onShowBook,
}: {
  set: DartsSet
  nick: string
  worm: string
  books: Map<string, Book>
  today: string
  onShowBook?: (id: string) => void
}) {
  const legs = set.legs.filter((l) => l.start <= today).reverse()
  if (!legs.length) return null
  return (
    <div className="darts-set">
      <h3 className="darts-set-title small-text">
        Set {set.set}
        {set.winner && ` · ${Math.max(set.her, set.worm)}–${Math.min(set.her, set.worm)}`}
        {set.whitewash && ' · Whitewash'}
      </h3>
      <ul className="darts-legs">
        {legs.map((l) => (
          <li key={l.number} className="darts-leg small-text">
            {!l.winner ? (
              <span>
                Leg {l.number} · playing · day {l.days || 1}
              </span>
            ) : (
              <span>
                Leg {l.number} ·{' '}
                {l.winner === 'her' ? (
                  <>
                    <span className="darts-cup her" aria-hidden>
                      🏆
                    </span>{' '}
                    {nick}
                  </>
                ) : (
                  <>
                    <span className="darts-cup worm" aria-hidden>
                      <Bookworm head size={16} />
                    </span>{' '}
                    {worm}
                  </>
                )}{' '}
                · {plural(l.days, 'day')}
                {l.checkout && (
                  <>
                    {' '}
                    · checkout{l.checkout.quarter ? ` at ${l.checkout.quarter}% of` : ''}{' '}
                    {books.has(l.checkout.bookId) && onShowBook ? (
                      <button type="button" className="link-button darts-book-link" onClick={() => onShowBook(l.checkout!.bookId)}>
                        <em>{l.checkout.title}</em>
                      </button>
                    ) : (
                      <em>{l.checkout.title}</em>
                    )}
                  </>
                )}
              </span>
            )}
            <Chips moments={l.moments} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function LuckyDart({ book, onShowBook }: { book: Book | null; onShowBook?: (id: string) => void }) {
  return (
    <section className="dash-card" aria-labelledby="darts-lucky-title">
      <h2 id="darts-lucky-title">Lucky dart</h2>
      {!book ? (
        <p className="muted small-text">No books waiting. The dart's in the board.</p>
      ) : (
        <button type="button" className="darts-lucky" onClick={() => onShowBook?.(book.id)}>
          <span className="darts-lucky-cover">
            <Cover book={book} small />
            <span className="darts-lucky-dart" aria-hidden>
              🎯
            </span>
          </span>
          <span className="darts-lucky-text">
            <strong>{book.title}</strong>
            <span className="muted small-text">{book.authors.join(', ')}</span>
            <span className="small-text">Today's dart landed here.</span>
          </span>
        </button>
      )}
    </section>
  )
}

function Tile({ value, label, sub }: { value: string; label: string; sub?: string }) {
  const zero = value === '0'
  return (
    <li className={zero ? 'darts-tile zero' : 'darts-tile'}>
      <span className="visually-hidden">{`${value}, ${label}${sub ? `, ${sub}` : ''}`}</span>
      <span className="darts-tile-value" aria-hidden>
        {value}
      </span>
      <span className="darts-tile-label small-text" aria-hidden>
        {label}
      </span>
      {sub && (
        <span className="darts-tile-sub small-text muted" aria-hidden>
          {sub}
        </span>
      )}
    </li>
  )
}

/** T-0200's additions to the Stats card: worked out in DartsPage from the season and the 501. */
export interface StatsMore {
  bestNight: BestNight | null
  months: MonthAverage[]
  records: TournamentRecord[]
  checkout: CheckoutRate
  history: HistoryMatch[]
  nick: string
  worm: string
  hasBook: (id: string) => boolean
  onShowBook?: (id: string) => void
}

export function Stats({ stats, more }: { stats: DartsStats; more?: StatsMore }) {
  const m = stats.moments
  const night = more?.bestNight
  return (
    <section className="dash-card" aria-labelledby="darts-stats-title">
      <h2 id="darts-stats-title">Stats</h2>
      <ul className="darts-tiles">
        {/* the darts names with a small plain line under them (Hanna, 30 November) */}
        <Tile value={averageText(stats.average)} label="3-dart average" sub="pages per reading day" />
        <Tile value={averageText(stats.bestLeg)} label="Best leg" sub="best pages per day in a leg" />
        <Tile value={averageText(stats.season)} label={`${stats.seasonYear} average`} sub="pages per reading day this year" />
        <Tile
          value={`${stats.matches.her}–${stats.matches.worm}`}
          label="Head to head"
          sub={`sets ${stats.sets.her}–${stats.sets.worm} · legs ${stats.legs.her}–${stats.legs.worm}`}
        />
        <Tile value={String(stats.bestRun)} label="Best run" />
        <Tile value={stats.biggestCheckout ? String(stats.biggestCheckout.score) : '–'} label="Biggest checkout" sub={stats.biggestCheckout?.title} />
        <Tile value={stats.biggestBook ? String(stats.biggestBook.pages) : '–'} label="Biggest winning book" sub={stats.biggestBook?.title} />
        <Tile value={String(m['180'])} label="180s" />
        <Tile value={String(m['ton-forty'])} label="Ton-forties" />
        <Tile value={String(m.ton)} label="Tons" />
        <Tile value={String(m['nine-darter'])} label="Nine-darters" />
        <Tile value={String(m['big-fish'])} label="Big fish" />
        <Tile value={String(m.bullseye)} label="Bullseye finishes" />
        <Tile value={String(m.whitewash)} label="Whitewashes" />
        {more && (
          <>
            <Tile
              value={night ? String(night.score) : '–'}
              label="Best darts night"
              sub={night ? `${bestNightDay(night.day)}${night.books.length ? ` · ${night.books.map((b) => b.title).join(', ')}` : ''}` : 'game score on a darts night'}
            />
            <Tile
              value={checkoutText(more.checkout)}
              label="Checkout %"
              sub={more.checkout.of ? `${more.checkout.won} of ${more.checkout.of} legs on a finish` : 'legs checked out once on a finish'}
            />
          </>
        )}
      </ul>
      {more && (
        <>
          <MonthBars months={more.months} />
          <TournamentRecords records={more.records} />
          <MatchHistory matches={more.history} nick={more.nick} worm={more.worm} hasBook={more.hasBook} onShowBook={more.onShowBook} />
        </>
      )}
    </section>
  )
}

function Cup({ worm }: { worm?: boolean }) {
  return (
    <svg className={worm ? 'darts-trophy-cup worm' : 'darts-trophy-cup'} width="36" height="40" viewBox="0 0 36 40" aria-hidden>
      <path d="M8 4 H28 V12 C28 20 23 24 18 24 C13 24 8 20 8 12 Z" fill="currentColor" />
      <path d="M8 7 C2 7 2 15 9 16 M28 7 C34 7 34 15 27 16" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <rect x="16" y="24" width="4" height="7" fill="currentColor" />
      <rect x="10" y="31" width="16" height="5" rx="1.5" fill="currentColor" />
      {worm && (
        <g fill="none" stroke="#3a2346" strokeWidth="1.6">
          <circle cx="14" cy="12" r="3.2" />
          <circle cx="22" cy="12" r="3.2" />
          <path d="M17.2 12 H18.8" />
        </g>
      )}
    </svg>
  )
}

export function Trophies({
  matches,
  nick,
  worm,
  books,
  onShowBook,
}: {
  matches: Match[]
  nick: string
  worm: string
  books: Map<string, Book>
  onShowBook?: (id: string) => void
}) {
  const hers = matches.filter((m) => m.winner === 'her')
  const its = matches.filter((m) => m.winner === 'worm')
  const score = (m: Match) => `${Math.max(m.her, m.worm)}–${Math.min(m.her, m.worm)}`
  return (
    <section className="dash-card" aria-labelledby="darts-trophies-title">
      <h2 id="darts-trophies-title">Trophies</h2>
      <div className="darts-shelves">
        <div className="darts-shelf">
          <h3 className="small-text darts-shelf-title">{nick}'s trophies</h3>
          {!hers.length ? (
            <p className="muted small-text">No trophies yet. Three sets wins one.</p>
          ) : (
            <ul className="darts-trophies">
              {hers.map((m) => {
                const b = m.bookOfMatch ? books.get(m.bookOfMatch.bookId) : undefined
                return (
                  <li key={m.number} className="darts-trophy">
                    <span className="visually-hidden">{`Match ${m.number}, won ${score(m)}${b ? `, book of the match ${b.title}` : ''}`}</span>
                    <Cup />
                    <span className="small-text" aria-hidden>
                      Match {m.number}
                    </span>
                    {b && (
                      <button type="button" className="darts-motm" onClick={() => onShowBook?.(b.id)} aria-label={`Book of the match: ${b.title}. Open the book`}>
                        <Cover book={b} small />
                        <span className="small-text muted">
                          Book of the match: <em>{b.title}</em>
                        </span>
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <div className="darts-shelf">
          <h3 className="small-text darts-shelf-title">{worm}'s trophies</h3>
          {!its.length ? (
            <p className="muted small-text">None yet. Keep it that way!</p>
          ) : (
            <ul className="darts-trophies">
              {its.map((m) => (
                <li key={m.number} className="darts-trophy">
                  <span className="visually-hidden">{`Match ${m.number}, won ${score(m)}`}</span>
                  <Cup worm />
                  <span className="small-text" aria-hidden>
                    Match {m.number}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
