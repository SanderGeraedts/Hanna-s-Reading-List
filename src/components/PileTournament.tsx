import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { wishOptions } from '#/lib/wish'
import type { Length, Wish } from '#/lib/wish'
import { champion, currentMatch, matchText, pick, roundName, sizesFor, startBracket, tournamentPool } from '#/lib/pileTournament'
import type { Bracket } from '#/lib/pileTournament'
import { Cover } from './common'

/**
 * The pile tournament (Hanna, 29 November): pick 4, 8 or 16 books (optionally a length or genre,
 * like Make a wish), then tap the one she wants more, two at a time, until a winner is left; the
 * winner goes to the top of Up next. Always this calm, plain look (never the darts look).
 */
export function PileTournament({
  choices,
  onWinner,
  onOpen,
  onClose,
  mini,
  someday,
}: {
  /** what she could read next (readNextChoices), or her Someday books for the mini tournament */
  choices: Book[]
  /**
   * The mini tournament after a finish (D-0133): four Someday books straight away, no choosing;
   * the winner joins her pile, free (D-0138). `room`: the pile had room when it started; when
   * it was full, the winner asks which book makes room.
   */
  mini?: { size: number; room: boolean }
  /**
   * The Someday tournament from the Someday bookcase (Hanna, 5 December 2026): she chooses the
   * size like a pile tournament, but it plays her Someday books and the winner joins her pile,
   * free (D-0138). `room`: whether the pile has room now (read again for each new tournament).
   */
  someday?: { room: boolean }
  /** the winner: to the top of Up next */
  onWinner: (book: Book) => void
  onOpen: (id: string) => void
  onClose: () => void
}) {
  const options = useMemo(() => wishOptions(choices), [choices])
  const sizes = sizesFor(choices.length)
  const [size, setSize] = useState<number>(sizes.includes(8) ? 8 : (sizes.at(-1) ?? 4))
  const [wish, setWish] = useState<Wish>({})
  const [bracket, setBracket] = useState<Bracket | null>(() => (mini ? startBracket(tournamentPool(choices, {}, mini.size)) : null))
  // whether the pile had room, fixed when it starts (the winner's move changes the live count)
  const [roomAtStart, setRoomAtStart] = useState(() => mini?.room ?? someday?.room ?? true)
  const forPile = !!(mini || someday)
  const start = (next: Bracket) => {
    setRoomAtStart(mini?.room ?? someday?.room ?? true)
    setBracket(next)
  }
  const winner = bracket ? champion(bracket) : undefined
  const match = bracket ? currentMatch(bracket) : undefined

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const choose = (id: string) => {
    if (!bracket) return
    const next = pick(bracket, id)
    setBracket(next)
    const won = champion(next)
    if (won) onWinner(won)
  }

  return (
    <div className="quick-backdrop" onClick={onClose}>
      <section className="quick-sheet tournament-sheet" role="dialog" aria-modal="true" aria-label={forPile ? 'Someday tournament' : 'Pile tournament'} onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          <h2>
            <span aria-hidden>🏆</span> {forPile ? 'Someday tournament' : 'Pile tournament'}
          </h2>
          <button className="btn icon small" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>

        {!bracket && sizes.length === 0 && (
          <p className="muted small-text">{someday ? 'You need at least 4 books on Someday.' : 'You need at least 4 books on your pile that you could read next.'}</p>
        )}

        {!bracket && sizes.length > 0 && (
          <div className="wish-form">
            <div className="wish-row" role="group" aria-label="How many books">
              <span className="muted small-text">Books</span>
              <div className="segmented">
                {sizes.map((n) => (
                  <button key={n} className={size === n ? 'active' : ''} aria-pressed={size === n} onClick={() => setSize(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="wish-row" role="group" aria-label="Length">
              <span className="muted small-text">Length</span>
              <div className="segmented">
                {([undefined, 'short', 'long'] as Array<Length | undefined>).map((l) => (
                  <button key={l ?? 'any'} className={wish.length === l ? 'active' : ''} aria-pressed={wish.length === l} onClick={() => setWish((w) => ({ ...w, length: l }))}>
                    {l === 'short' ? 'Short' : l === 'long' ? 'Long' : 'Any'}
                  </button>
                ))}
              </div>
            </div>
            {options.genres.length > 0 && (
              <label className="wish-row">
                <span className="muted small-text">Genre</span>
                <select className="input" value={wish.genre ?? ''} onChange={(e) => setWish((w) => ({ ...w, genre: e.target.value || undefined }))}>
                  <option value="">Any genre</option>
                  {options.genres.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button className="btn primary wish-grant" onClick={() => start(startBracket(tournamentPool(choices, wish, size)))}>
              Start the tournament
            </button>
            {someday && <p className="muted small-text">{someday.room ? 'The winner joins your pile, free.' : 'Your pile is full: the winner asks which book makes room.'}</p>}
          </div>
        )}

        {bracket && match && (
          <div className="tournament-match">
            <p className="small-text tournament-round">
              <strong>{roundName(bracket)}</strong> · {matchText(bracket)}
            </p>
            <p className="muted small-text">{forPile ? 'Which one do you want on your pile more?' : 'Which one do you want to read more?'}</p>
            <div className="tournament-pair">
              {match.map((b) => (
                <button key={b.id} className="tournament-book" onClick={() => choose(b.id)}>
                  <Cover book={b} />
                  <strong>{b.title}</strong>
                  {b.authors[0] && <span className="muted small-text">{b.authors[0]}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {winner && (
          <div className="tournament-winner">
            <p className="tournament-round">
              <strong>🏆 The winner</strong>
            </p>
            <button className="tournament-book" onClick={() => onOpen(winner.id)}>
              <Cover book={winner} />
              <strong>{winner.title}</strong>
              {winner.authors[0] && <span className="muted small-text">{winner.authors[0]}</span>}
            </button>
            {mini ? (
              <p className="small-text">{winnerLine(roomAtStart)}</p>
            ) : someday ? (
              <>
                <p className="small-text">{winnerLine(roomAtStart)}</p>
                <button className="btn small" onClick={() => setBracket(null)}>
                  Another tournament
                </button>
              </>
            ) : (
              <>
                <p className="small-text">It’s at the top of Up next 🎀</p>
                <button className="btn small" onClick={() => setBracket(null)}>
                  Another tournament
                </button>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

/** Under the Someday winner: on the pile, or the swap question when the pile was full (D-0138). */
const winnerLine = (room: boolean) => (room ? 'It’s on your pile now 🎉' : 'Your pile is full: pick which book goes back to Someday to make room.')
