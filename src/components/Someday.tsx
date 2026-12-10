import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { somedayChoices } from '#/lib/readNext'
import { keepOnPilePatch, letGoPatch, monthBalance, balanceLine, onPileSince, pileFill, pileMeterText, scaleTilt, stillOnPile, stillWantIt, toSomedayPatch, totalBalance } from '#/lib/someday'
import type { PileBalance as Balance } from '#/lib/someday'
import { noteLetGo } from '#/lib/somedayDreams'
import { MINI_SIZE, miniTournamentDue, readMiniAnswer, writeMiniAnswer } from '#/lib/miniTournament'
import { PileTournament } from './PileTournament'
import { usePileJoin } from './PileSwap'
import { Cover } from './common'

type Update = (id: string, patch: Partial<Book>) => void

/** How long ago a day was, in plain words: "3 weeks ago", "2 months ago". */
function agoText(day: string, today: string): string {
  const days = Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${day}T12:00:00Z`)) / 86_400_000)
  if (days >= 60) return `${Math.floor(days / 30)} months ago`
  if (days >= 14) return `${Math.floor(days / 7)} weeks ago`
  return days === 1 ? 'yesterday' : `${days} days ago`
}

/** "a year", "14 months", "2 years" */
function waitedFor(day: string, today: string): string {
  const months = Math.floor((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${day}T12:00:00Z`)) / 86_400_000 / 30.44)
  if (months < 13) return 'a year'
  if (months < 24) return `${months} months`
  return `${Math.floor(months / 12)} years`
}

/**
 * The Someday shelf in Waiting for you (D-0133): "Still want it?" for Storytel saves that have
 * waited 2 weeks, and the mini tournament after a finish. `node` is undefined when nothing waits,
 * so the dashboard knows whether Waiting for you has anything.
 */
export function useSomedayWaiting(books: Book[], onUpdate: Update, onShowBook: (id: string) => void, today = localDay()) {
  const [answered, setAnswered] = useState<string | null>(readMiniAnswer)
  const asks = useMemo(() => stillWantIt(books, today).slice(0, 3), [books, today])
  // a year on the pile (Hanna, 3 December 2026): stay on the pile, or back to Someday?
  const long = useMemo(() => stillOnPile(books, today).slice(0, 3), [books, today])
  const due = useMemo(() => miniTournamentDue(books, answered, today), [books, answered, today])
  const fill = useMemo(() => pileFill(books), [books])
  // joining the pile minds the cap: when it is full she picks a book to make room (D-0138)
  const pile = usePileJoin(books, onUpdate, today)
  /** the tournament being played: its books, and whether the pile had room, are fixed when it starts */
  const [playing, setPlaying] = useState<{ key: string; choices: Book[]; room: boolean } | null>(null)

  const answer = (key: string) => {
    writeMiniAnswer(key)
    setAnswered(key)
  }

  const node =
    asks.length > 0 || long.length > 0 || due || playing || pile.node ? (
      <>
        {long.length > 0 && (
          <ul className="waiting-list still-on-pile">
            {long.map((b) => (
              <li key={b.id}>
                <button className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onShowBook(b.id)}>
                  <Cover book={b} small />
                </button>
                <div className="waiting-info">
                  <p className="waiting-title">
                    <strong>Still on your pile?</strong> {b.title}
                    {b.authors.length > 0 && <span className="muted small-text"> · {b.authors.join(', ')}</span>}
                  </p>
                  <p className="muted small-text">It has waited on your pile for {waitedFor(onPileSince(b), today)}.</p>
                  <div className="chips">
                    <button type="button" className="btn small primary tall" aria-label={`Keep ${b.title} on my pile`} onClick={() => onUpdate(b.id, keepOnPilePatch(today))}>
                      Keep it on my pile
                    </button>
                    <button type="button" className="btn small tall" aria-label={`Move ${b.title} back to Someday`} onClick={() => onUpdate(b.id, toSomedayPatch(today))}>
                      Back to Someday
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {asks.length > 0 && (
          <ul className="waiting-list still-want">
            {asks.map((b) => (
              <li key={b.id}>
                <button className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onShowBook(b.id)}>
                  <Cover book={b} small />
                </button>
                <div className="waiting-info">
                  <p className="waiting-title">
                    <strong>Still want it?</strong> {b.title}
                    {b.authors.length > 0 && <span className="muted small-text"> · {b.authors.join(', ')}</span>}
                  </p>
                  <p className="muted small-text">
                    You saved it on Storytel {agoText(b.someday!.since, today)}. It’s waiting on Someday.
                  </p>
                  <div className="chips">
                    <button type="button" className="btn small primary tall" aria-label={`Yes, put ${b.title} on my pile`} onClick={() => pile.join(b)}>
                      Yes, to my pile
                    </button>
                    <button type="button" className="btn small tall" aria-label={`No, let ${b.title} go`} onClick={() => {
                        noteLetGo(b.id, today)
                        onUpdate(b.id, letGoPatch(b, today))
                      }}
                    >
                      No, let it go
                    </button>
                  </div>
                  {!fill.room && <p className="muted small-text">Your pile is full ({pileMeterText(fill)}): Yes asks which book makes room.</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
        {due && (
          <ul className="waiting-list someday-mini">
            <li>
              <span className="new-record-medal" aria-hidden>
                🏆
              </span>
              <div className="waiting-info">
                <p className="waiting-title">
                  You finished <strong>{due.book.title}</strong>! Pick a book from Someday for your pile?
                </p>
                <p className="muted small-text">A mini tournament of {MINI_SIZE} · free · {pileMeterText(fill)}</p>
                <div className="chips">
                  <button
                    type="button"
                    className="btn small primary tall"
                    onClick={() => setPlaying({ key: due.key, choices: somedayChoices(books, today), room: fill.room })}
                  >
                    Play
                  </button>
                  <button type="button" className="btn small tall" aria-label="Not now: the Someday tournament" onClick={() => answer(due.key)}>
                    Not now
                  </button>
                </div>
              </div>
            </li>
          </ul>
        )}
        {playing && (
          <PileTournament
            choices={playing.choices}
            mini={{ size: MINI_SIZE, room: playing.room }}
            onWinner={(winner) => {
              pile.join(winner)
              answer(playing.key)
            }}
            onOpen={(id) => {
              setPlaying(null)
              onShowBook(id)
            }}
            onClose={() => setPlaying(null)}
          />
        )}
        {pile.node}
      </>
    ) : undefined
  return { node }
}

/**
 * This month's balance under the pile (D-0133): books that joined the pile against books read
 * from it, how full the pile is (D-0138), and a little lemon when the pile shrank.
 */
export function PileBalance({ books, today = localDay() }: { books: Book[]; today?: string }) {
  const balance = useMemo(() => monthBalance(books, today), [books, today])
  const total = useMemo(() => totalBalance(books, today), [books, today])
  return (
    <div className="pile-balance">
      {/* the scale keeps running since 2 December, it never starts over (Hanna, 2 December) */}
      <BalanceScale balance={total} />
      <p className="muted small-text">This month</p>
      <div className="pile-balance-numbers">
        <p>
          <strong>{balance.added}</strong> <span className="muted small-text">added to your pile</span>
        </p>
        <p>
          <strong>{balance.read}</strong> <span className="muted small-text">read from your pile</span>
        </p>
      </div>
      <p className="small-text">{balanceLine(balance)}</p>
      {balance.read > balance.added && <p className="small-text">🍋 Your lemon tree grew this month</p>}
      <PileMeter books={books} />
    </div>
  )
}

/**
 * "Pile 12 / 15" with a little fill bar (Hanna, 10 December 2026, D-0138): on the pile bookcase,
 * the dashboard's pile block and the Add a book dialog.
 */
export function PileMeter({ books, className = '' }: { books: readonly Book[]; className?: string }) {
  const fill = useMemo(() => pileFill(books), [books])
  const share = Math.min(1, fill.count / fill.cap)
  const state = fill.over ? ' over' : fill.room ? '' : ' full'
  return (
    <span
      className={`pile-meter${state}${className ? ` ${className}` : ''}`}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={fill.cap}
      aria-valuenow={fill.count}
      aria-label={`Your pile: ${fill.count} of ${fill.cap} books`}
    >
      <span className="pile-meter-text">{pileMeterText(fill)}</span>
      <span className="pile-meter-bar" aria-hidden>
        <span style={{ width: `${Math.round(share * 100)}%` }} />
      </span>
    </span>
  )
}

/** "Move to my pile" / "Move to Someday" in the book panel (D-0133); joining minds the cap (D-0138). */
export function SomedayMove({ book, onSomeday, full, onMove, onSleep }: { book: Book; onSomeday: boolean; full?: boolean; onMove: () => void; onSleep?: () => void }) {
  return (
    <div className="someday-move">
      {/* a Someday book straight to the Sleep bookcase (Hanna, 5 December 2026) */}
      {onSomeday && onSleep && (
        <button type="button" className="btn small" onClick={onSleep} aria-label={`Move ${book.title} to Sleep`} style={{ marginRight: '0.4rem' }}>
          🌙 Move to Sleep
        </button>
      )}
      <button type="button" className="btn small" onClick={onMove} aria-label={onSomeday ? `Move ${book.title} to my pile` : `Move ${book.title} to Someday`}>
        {onSomeday ? '📚 Move to my pile' : '🌙 Move to Someday'}
      </button>
      {onSomeday && full && <span className="muted small-text"> your pile is full: you choose which book makes room</span>}
    </div>
  )
}

/**
 * A balance scale for this month (Hanna, 2 December 2026): books added to the pile in the left
 * pan, books read from it in the right, drawn as little stacked books; the heavier side goes down.
 */
function BalanceScale({ balance }: { balance: Balance }) {
  const tilt = scaleTilt(balance)
  const rad = (tilt * Math.PI) / 180
  const half = 62
  const cx = 90
  const cy = 30
  const ends = [-1, 1].map((s) => ({ x: cx + s * half * Math.cos(rad), y: cy + s * half * Math.sin(rad) }))
  const pan = (x: number, y: number, n: number, colour: string, key: string) => {
    const shown = Math.min(n, 6)
    return (
      <g key={key}>
        <line x1={x} y1={y} x2={x - 18} y2={y + 34} className="scale-string" />
        <line x1={x} y1={y} x2={x + 18} y2={y + 34} className="scale-string" />
        {Array.from({ length: shown }, (_, i) => (
          <rect key={i} x={x - 12 + (i % 2) * 2} y={y + 30 - (i + 1) * 5} width={22} height={4.5} rx={1} fill={colour} opacity={0.9} />
        ))}
        <path d={`M ${x - 22} ${y + 34} Q ${x} ${y + 46} ${x + 22} ${y + 34} Z`} className="scale-pan" />
        <text x={x} y={y + 60} textAnchor="middle" className="scale-count">
          {n > 6 ? `${n}` : n}
        </text>
      </g>
    )
  }
  return (
    <svg className="balance-scale" viewBox="0 0 180 100" role="img" aria-label={`Balance: ${balance.added} added, ${balance.read} read from your pile this month`}>
      <path d={`M ${cx - 20} 96 L ${cx + 20} 96 L ${cx + 4} 88 L ${cx + 3} ${cy} L ${cx - 3} ${cy} L ${cx - 4} 88 Z`} className="scale-stand" />
      <line x1={ends[0].x} y1={ends[0].y} x2={ends[1].x} y2={ends[1].y} className="scale-beam" />
      <circle cx={cx} cy={cy} r={4} className="scale-pivot" />
      {pan(ends[0].x, ends[0].y, balance.added, '#f4a6c0', 'added')}
      {pan(ends[1].x, ends[1].y, balance.read, '#9fd8b8', 'read')}
    </svg>
  )
}

/**
 * Several Someday books to the 🌙 Sleep bookcase at once (Hanna, 5 December 2026): a list of her
 * Someday books with tick boxes, then one button moves the ticked ones. A sleep read waits on the
 * Sleep bookcase only (shelfFilter.inBookcase), so nothing else changes.
 */
export function SomedayToSleep({ books, onMove, onClose }: { books: readonly Book[]; onMove: (ids: string[]) => void; onClose: () => void }) {
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const toggle = (id: string) =>
    setPicked((p) => {
      const next = new Set(p)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const n = picked.size
  return (
    <div className="quick-backdrop" onClick={onClose}>
      <section className="quick-sheet tournament-sheet" role="dialog" aria-modal="true" aria-label="Move to Sleep" onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          <h2>
            <span aria-hidden>🌙</span> Move to Sleep
          </h2>
          <button className="btn icon small" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        {books.length === 0 ? (
          <p className="muted small-text">There are no books on Someday right now.</p>
        ) : (
          <>
            <p className="muted small-text">Tick the books you want to listen to as sleep reads. They move to the Sleep bookcase; sleep reads don’t count on your pile.</p>
            <ul className="sleep-move-list" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.35rem', maxHeight: '55vh', overflowY: 'auto' }}>
              {books.map((b) => (
                <li key={b.id}>
                  <label className="check" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <input type="checkbox" checked={picked.has(b.id)} onChange={() => toggle(b.id)} />
                    <Cover book={b} small />
                    <span>
                      {b.title}
                      {b.authors?.[0] && <span className="muted small-text"> · {b.authors[0]}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="garden-tools" style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn small primary"
                disabled={n === 0}
                onClick={() => {
                  onMove([...picked])
                  onClose()
                }}
              >
                {n === 0 ? 'Move to Sleep' : `Move ${n} to Sleep`}
              </button>
              <button type="button" className="btn small" onClick={onClose}>
                Cancel
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
