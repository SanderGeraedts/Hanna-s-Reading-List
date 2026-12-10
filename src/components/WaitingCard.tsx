import { useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { FinishCard } from './FinishCard'
import { askedPatch } from '#/lib/ratingAsk'
import { joinSeries, notInSeries } from '#/lib/sleepSeries'
import type { SeriesQuestion, SleepAsk } from '#/lib/sleepSeries'
import type { Badge } from '#/lib/badges'
import type { Egg } from '#/lib/creatures/eggs'
import type { SpeciesId } from '#/lib/creatures/species'
import { eggReason, eggsWaitingLine, speciesWord } from '#/lib/creatures/words'
import { deviceKeepsBooks, troubleLine } from '#/lib/trouble'
import type { TroubleKind } from '#/lib/trouble'
import { NextOfferView } from './NextOffer'
import type { NextOffer } from '#/lib/nextInSeries'
import { Cover } from './common'

/** A finished book's row turned into the next book of its series (T-0134 Design §5); never saved. */
export interface OfferRow {
  /** the book she just finished */
  book: Book
  offer: NextOffer
}

interface Props {
  /**
   * finished books with a finish card waiting (finishCard.ts), newest first: one card each with
   * only what is still missing (stars, stickers, spice)
   */
  toRate: Book[]
  /**
   * Save or Skip on a finish card (T-0134, 3 December 2026): saves what she picked (`patch`, empty
   * for Skip), counts the finish as asked, and may turn the card into the next book of the series.
   * Without it, the patch is saved and the finish counted as asked.
   */
  onAnswered?: (book: Book, patch?: Partial<Book>) => void
  /** Later on a finish card: put away for today on this device; without it there is no Later */
  onLater?: (book: Book) => void
  /** rows turned into the next book of the series, until Start reading, Not now, OK or a wish added */
  offers?: OfferRow[]
  onOfferStart?: (row: OfferRow) => void
  onOfferWish?: (row: OfferRow) => void
  onOfferClose?: (row: OfferRow) => void
  /** new books by a series author, not answered yet */
  questions: SeriesQuestion[]
  onUpdate: (id: string, patch: Partial<Book>) => void
  onShowBook: (id: string) => void
  /** badges earned in the last week, not seen yet on this device */
  newBadges?: Badge[]
  onSeenBadge?: (id: string) => void
  /** in the first week of a month: last month's wrap-up, until opened or put away */
  wrapUp?: { label: string; onOpen: () => void; onDismiss: () => void }
  /** from 1 November of a later year on the old Christmas batch (T-0146): Not now hides it until next November */
  christmasBatch?: { line: string; onDismiss: () => void }
  /** about a month before a celebration day with no keepsake for that year yet: Not now hides it for that year */
  celebrationBatch?: { emoji: string; line: string; onDismiss: () => void }
  /** once a week: the want-to-read book that has waited longest (T-0014), until Not now */
  dustOff?: { book: Book; waited: string; onDismiss: () => void }
  /** new personal records (1 Dec 2026): a gold line until she says Nice */
  newRecord?: { lines: string[]; onNice: () => void }
  /** the welcome egg, until she hatches it (T-0029): Hatch goes to the Creatures tab */
  creatureEgg?: { onHatch: () => void }
  /** milestone eggs waiting, oldest first (T-0030): one line, Hatch hatches the oldest in the Creatures tab */
  creatureEggs?: { eggs: Egg[]; onHatch: () => void }
  /** a series egg earned in the last 3 days (T-0136): Visit opens the Creatures tab, Nice puts it away */
  seriesEgg?: { label: string; onVisit?: () => void; onDismiss: () => void }
  /** a duplicate waiting for her choice (T-0030) */
  creatureDuplicate?: { species: SpeciesId; onChoose: () => void }
  /** her creature's newest level-up, not seen on this device yet (T-0029) */
  creatureLevelUp?: { text: string; onNice: () => void; onVisit: () => void }
  /** what has happened in the garden since this device last looked (T-0066, D-0050 §11) */
  garden?: { line: string; onVisit: () => void }
  /**
   * a wish she already has on her shelf (D-0086): offered, never done for her. It is her
   * list, so it says what will happen and waits for her yes; "Keep it" is remembered.
   */
  wishDone?: { text: string; title: string; onRemove: () => void; onKeep: () => void }
  /**
   * something has gone wrong and is still wrong (D-0088): the shelf hasn't
   * reached the server at Sander's home, or is too big to send. One honest
   * line — what happened, whether her books are safe, what she can do — and
   * Try again where trying again can help. No pop-up (D-0013).
   */
  trouble?: { kind: TroubleKind; onRetry?: () => void; busy?: boolean }
  /**
   * Treat yourself (T-0139): a wishlist book or one of her treats just earned, each once, until
   * Nice (remembered on this device). Nice only hides the line; the treat stays earned.
   */
  treats?: TreatLine[]
  /** Monday ticks (T-0152): "Darts this week?" in a week her darts calendar leaves empty, until she answers */
  dartsWeek?: React.ReactNode
  /** Year awards (2 December 2026): "Award night is open!" from 20 December to 31 January */
  awardNight?: React.ReactNode
  /** the orchestra learned a new piece, or a new music batch is due (Hanna, 5 December 2026) */
  music?: React.ReactNode
  /** the season story of the season just ended (Hanna, 5 December 2026), until seen */
  season?: React.ReactNode
  /** Year awards: the optional "Nominate for an award?" step under a finished book's rating */
  nominate?: (book: Book) => React.ReactNode
  /** 🌳 Choice tree (T-0190): "Choose your bonus" on a finished book's card, when its choice is waiting */
  bonus?: (book: Book) => React.ReactNode
  /**
   * Skip days (30 November 2026): a missed day she can repair with a skip day, on the 3 days
   * after it. "Repair Tuesday? 🛡️ · 3 left". No guilt: Not now hides it, and it goes by itself.
   */
  repair?: { line: string; note: string; onRepair: () => void; onNotNow: () => void }
  /** Holiday mode (30 November 2026): while it is on, her goal and her holiday reads */
  holiday?: { line: string; note: string; reads: Book[] }
  /** the Someday shelf (D-0133): "Still want it?" and the mini tournament after a finish */
  someday?: React.ReactNode
  /** her sleep reads' ids: their finish card asks only for stars (Hanna, 3 December 2026) */
  sleepIds?: ReadonlySet<string>
  /** "Make this a sleep read?" for a book finished 3 times (Hanna, 3 December 2026): the first is shown */
  sleepAsk?: { ask: SleepAsk; onAnswer: (yes: boolean) => void }
}

/** Finish cards shown at once; more are one tap away. */
export const FINISH_CARDS_SHOWN = 3

export interface TreatLine {
  key: string
  text: string
  /** the button before Nice: Open the wishlist, or I had it */
  action?: { label: string; ariaLabel?: string; onClick: () => void }
  /** names what Nice is for, as there can be more than one */
  niceLabel: string
  onNice: () => void
}

/**
 * "Waiting for you": what used to come up in pop-ups, waiting on the dashboard
 * instead. One finish card per finished book (stars, stickers and spice together,
 * only what is missing; Save or Skip takes it off, Later puts it away for today)
 * and new books that might belong to a series.
 * The dashboard leaves the block out when nothing is waiting.
 */
export function WaitingCard({
  toRate,
  onAnswered,
  onLater,
  offers = [],
  onOfferStart,
  onOfferWish,
  onOfferClose,
  questions,
  onUpdate,
  onShowBook,
  newBadges = [],
  onSeenBadge,
  wrapUp,
  christmasBatch,
  celebrationBatch,
  dustOff,
  newRecord,
  creatureEgg,
  creatureEggs,
  seriesEgg,
  creatureDuplicate,
  creatureLevelUp,
  garden,
  wishDone,
  trouble,
  treats = [],
  dartsWeek,
  awardNight,
  music,
  season,
  nominate,
  bonus,
  repair,
  holiday,
  someday,
  sleepIds,
  sleepAsk,
}: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const rateList = useRef<HTMLUListElement>(null)
  /** the row she answered: its offer takes the focus Done or Skip had */
  const [answered, setAnswered] = useState<string | null>(null)
  /** a card gone without an offer in its place: focus to the next card, or the heading */
  const refocus = () =>
    window.setTimeout(() => {
      if (rateList.current?.contains(document.activeElement)) return
      const next = rateList.current?.querySelector<HTMLElement>('li button')
      ;(next ?? heading.current)?.focus()
    }, 0)
  const answer = (b: Book, patch: Partial<Book> = {}) => {
    setAnswered(b.id)
    if (onAnswered) onAnswered(b, patch)
    else onUpdate(b.id, { ...patch, ...askedPatch(b) })
    refocus()
  }
  // several finished books: the newest few, the rest one tap away
  const [allCards, setAllCards] = useState(false)
  const shownCards = allCards ? toRate : toRate.slice(0, FINISH_CARDS_SHOWN)
  const hiddenCards = toRate.length - shownCards.length
  /** an offer gone: focus to the next row's first button, or the heading when nothing is left */
  const closeOffer = (row: OfferRow, act?: (row: OfferRow) => void) => {
    ;(act ?? onOfferClose)?.(row)
    window.setTimeout(() => {
      const next = rateList.current?.querySelector<HTMLElement>('li button')
      ;(next ?? heading.current)?.focus()
    }, 0)
  }
  // "safe on this device" is only said when this browser really is keeping a copy
  const troubleText = trouble && troubleLine(trouble.kind, { deviceKeeps: deviceKeepsBooks() })
  return (
    <section className="dash-card waiting-card" aria-labelledby="waiting-title">
      <h2 id="waiting-title" ref={heading} tabIndex={-1}>
        Waiting for you
      </h2>
      {toRate.length === 0 &&
        offers.length === 0 &&
        questions.length === 0 &&
        newBadges.length === 0 &&
        !wrapUp &&
        !christmasBatch &&
        !celebrationBatch &&
        !dustOff &&
        !newRecord &&
        !creatureEgg &&
        !creatureEggs &&
        !seriesEgg &&
        !creatureDuplicate &&
        !creatureLevelUp &&
        !trouble &&
        treats.length === 0 &&
        !dartsWeek &&
        !awardNight &&
        !music &&
        !season &&
        !repair &&
        !holiday &&
        !someday &&
        !sleepAsk &&
        !wishDone && <p className="muted small-text">Nothing waiting.</p>}
      {dartsWeek}
      {sleepAsk && (
        <ul className="waiting-list">
          <li className="sleep-ask-row">
            <button type="button" className="cover-btn" aria-label={`Open ${sleepAsk.ask.book.title}`} onClick={() => onShowBook(sleepAsk.ask.book.id)}>
              <Cover book={sleepAsk.ask.book} small />
            </button>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>🌙 Make {sleepAsk.ask.series ? `the ${sleepAsk.ask.series.name} series` : 'this'} a sleep read?</strong>
              </p>
              <p className="muted small-text">
                You've finished {sleepAsk.ask.book.title} 3 times{sleepAsk.ask.series ? '; every book of the series would go on the Sleep shelf' : ''}.
              </p>
              <div className="chips">
                <button type="button" className="btn small primary" onClick={() => sleepAsk.onAnswer(true)}>
                  Yes
                </button>
                <button type="button" className="btn small" onClick={() => sleepAsk.onAnswer(false)}>
                  No
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {season}
      {awardNight}
      {music}
      {someday}
      {newRecord && (
        <ul className="waiting-list new-record">
          <li>
            <span className="new-record-medal" aria-hidden>
              🏅
            </span>
            <div className="waiting-info">
              {newRecord.lines.map((l) => (
                <p key={l} className="waiting-title">
                  <strong>New record:</strong> {l}
                </p>
              ))}
            </div>
            <button type="button" className="btn small" onClick={newRecord.onNice}>
              Nice!
            </button>
          </li>
        </ul>
      )}
      {repair && (
        <ul className="waiting-list">
          <li className="repair-row">
            <span className="badge-icon" aria-hidden>
              🛡️
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>{repair.line}</strong>
              </p>
              <p className="muted small-text">{repair.note}</p>
              <div className="chips">
                <button type="button" className="btn small primary" onClick={repair.onRepair}>
                  Repair
                </button>
                <button type="button" className="btn small" onClick={repair.onNotNow}>
                  Not now
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {holiday && (
        <ul className="waiting-list">
          <li className="holiday-row">
            <span className="badge-icon" aria-hidden>
              🏖️
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>{holiday.line}</strong>
              </p>
              <p className="muted small-text">{holiday.note}</p>
              {holiday.reads.length > 0 && (
                <div className="holiday-reads" role="group" aria-label="Your holiday reads">
                  <span className="muted small-text">Your holiday reads</span>
                  <div className="holiday-covers">
                    {holiday.reads.map((b) => (
                      <button key={b.id} type="button" className="holiday-cover" aria-label={`Open ${b.title}`} onClick={() => onShowBook(b.id)}>
                        <Cover book={b} small />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </li>
        </ul>
      )}
      {troubleText && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              ⚠️
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>{troubleText.what}</strong>
              </p>
              <p className="muted small-text">{troubleText.safe}</p>
              <p className="muted small-text">{troubleText.fix}</p>
              {troubleText.retry && trouble?.onRetry && (
                <div className="chips">
                  <button type="button" className="btn small primary" disabled={trouble.busy} onClick={trouble.onRetry}>
                    {trouble.busy ? 'Trying…' : troubleText.retry}
                  </button>
                </div>
              )}
            </div>
          </li>
        </ul>
      )}
      {wishDone && (
        <div className="waiting-row waiting-wish">
          <p className="small-text">{wishDone.text}</p>
          <div className="waiting-actions">
            <button type="button" className="btn small" onClick={wishDone.onRemove}>
              Take it off the wishlist
            </button>
            <button type="button" className="btn small" onClick={wishDone.onKeep}>
              Keep it
            </button>
          </div>
        </div>
      )}
      {treats.length > 0 && (
        <ul className="waiting-list">
          {treats.map((t) => (
            <li key={t.key}>
              <span className="badge-icon" aria-hidden>
                🎁
              </span>
              <div className="waiting-info">
                <p className="waiting-title">
                  <strong>{t.text}</strong>
                </p>
                <div className="chips">
                  {t.action && (
                    <button type="button" className="btn small primary" aria-label={t.action.ariaLabel} onClick={t.action.onClick}>
                      {t.action.label}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn small"
                    aria-label={t.niceLabel}
                    onClick={() => {
                      heading.current?.focus()
                      t.onNice()
                    }}
                  >
                    Nice
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {creatureEgg && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              🥚
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>A welcome egg is waiting for you!</strong>
              </p>
              <div className="chips">
                <button type="button" className="btn small primary" onClick={creatureEgg.onHatch}>
                  Hatch
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {creatureEggs && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              🥚
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>{eggsWaitingLine(creatureEggs.eggs)}</strong>
              </p>
              {creatureEggs.eggs.length === 1 && <p className="muted small-text">{eggReason(creatureEggs.eggs[0])}</p>}
              <div className="chips">
                <button
                  type="button"
                  className="btn small primary"
                  aria-label={creatureEggs.eggs.length === 1 ? `Hatch the ${creatureEggs.eggs[0].tier} egg` : 'Hatch the oldest egg'}
                  onClick={creatureEggs.onHatch}
                >
                  Hatch
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {seriesEgg && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              🥚
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>New series egg: {seriesEgg.label}</strong>
              </p>
              <div className="chips">
                {seriesEgg.onVisit && (
                  <button type="button" className="btn small primary" onClick={seriesEgg.onVisit}>
                    Visit
                  </button>
                )}
                <button
                  type="button"
                  className="btn small"
                  aria-label={`Nice: new series egg for ${seriesEgg.label}`}
                  onClick={() => {
                    heading.current?.focus()
                    seriesEgg.onDismiss()
                  }}
                >
                  Nice
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {creatureDuplicate && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              🐣
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>Your new {speciesWord(creatureDuplicate.species)} is waiting for you to choose</strong>
              </p>
              <div className="chips">
                <button
                  type="button"
                  className="btn small primary"
                  aria-label={`Choose for your new ${speciesWord(creatureDuplicate.species)}`}
                  onClick={creatureDuplicate.onChoose}
                >
                  Choose
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {garden && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              🌱
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>{garden.line}</strong>
              </p>
              <div className="chips">
                <button type="button" className="btn small primary" onClick={garden.onVisit}>
                  Visit garden
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {creatureLevelUp && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              ⭐
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>{creatureLevelUp.text}</strong>
              </p>
              <div className="chips">
                <button
                  type="button"
                  className="btn small primary"
                  onClick={() => {
                    heading.current?.focus()
                    creatureLevelUp.onNice()
                  }}
                >
                  Nice!
                </button>
                <button type="button" className="btn small" onClick={creatureLevelUp.onVisit}>
                  Visit
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {christmasBatch && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              🎄
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>{christmasBatch.line}</strong>
              </p>
              <div className="chips">
                <button type="button" className="btn small" onClick={christmasBatch.onDismiss}>
                  Not now
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {celebrationBatch && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              {celebrationBatch.emoji}
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>{celebrationBatch.line}</strong>
              </p>
              <div className="chips">
                <button type="button" className="btn small" onClick={celebrationBatch.onDismiss}>
                  Not now
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {wrapUp && (
        <ul className="waiting-list">
          <li>
            <span className="badge-icon" aria-hidden>
              ✨
            </span>
            <div className="waiting-info">
              <p className="waiting-title">
                <strong>{wrapUp.label}</strong>
              </p>
              <div className="chips">
                <button type="button" className="btn small primary" onClick={wrapUp.onOpen}>
                  Open
                </button>
                <button type="button" className="btn small" onClick={wrapUp.onDismiss}>
                  Later
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {dustOff && (
        <ul className="waiting-list dust-off">
          <li>
            <button className="cover-btn" aria-label={`Open ${dustOff.book.title}`} onClick={() => onShowBook(dustOff.book.id)}>
              <Cover book={dustOff.book} small />
            </button>
            <div className="waiting-info">
              <p className="waiting-title">
                <button type="button" className="link-btn" onClick={() => onShowBook(dustOff.book.id)}>
                  <strong>{dustOff.book.title}</strong>
                </button>
                {dustOff.book.authors.length > 0 && <span className="muted small-text"> · {dustOff.book.authors.join(', ')}</span>}
              </p>
              <p className="waiting-title">Has waited {dustOff.waited} — give it a go?</p>
              <div className="chips">
                <button
                  type="button"
                  className="btn small primary tall"
                  aria-label={`Maybe, open ${dustOff.book.title}`}
                  onClick={() => onShowBook(dustOff.book.id)}
                >
                  Maybe
                </button>
                <button
                  type="button"
                  className="btn small tall"
                  aria-label={`Not now: ${dustOff.book.title}`}
                  onClick={() => {
                    heading.current?.focus()
                    dustOff.onDismiss()
                  }}
                >
                  Not now
                </button>
              </div>
            </div>
          </li>
        </ul>
      )}
      {newBadges.length > 0 && (
        <ul className="waiting-list">
          {newBadges.map((b) => (
            <li key={b.id}>
              <span className="badge-icon" aria-hidden>
                {b.icon}
              </span>
              <div className="waiting-info">
                <p className="waiting-title">
                  <strong>New badge: {b.name}!</strong>
                </p>
                <p className="muted small-text">{b.how}</p>
                {onSeenBadge && (
                  <div className="chips">
                    <button type="button" className="btn small primary" onClick={() => onSeenBadge(b.id)}>
                      Nice!
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {(toRate.length > 0 || offers.length > 0) && (
        <ul className="waiting-list" ref={rateList}>
          {offers.map((row) => (
            <li key={`next-${row.book.id}`} className="waiting-next">
              <button className="cover-btn" aria-label={`Open ${row.book.title}`} onClick={() => onShowBook(row.book.id)}>
                <Cover book={row.book} small />
              </button>
              <div className="waiting-info">
                <NextOfferView
                  offer={row.offer}
                  autoFocus={answered === row.book.id}
                  onStart={() => closeOffer(row, onOfferStart)}
                  onAddWish={() => onOfferWish?.(row)}
                  onClose={() => closeOffer(row)}
                />
              </div>
            </li>
          ))}
          {shownCards.map((b) => (
            <FinishCard
              key={b.id}
              book={b}
              sleep={sleepIds?.has(b.id)}
              onShowBook={onShowBook}
              nominate={nominate?.(b)}
              bonus={bonus?.(b)}
              onSave={(patch) => answer(b, patch)}
              onSkip={() => answer(b)}
              onLater={
                onLater &&
                (() => {
                  onLater(b)
                  refocus()
                })
              }
            />
          ))}
        </ul>
      )}
      {hiddenCards > 0 && (
        <button type="button" className="link-btn small-text finish-more" onClick={() => setAllCards(true)}>
          {hiddenCards === 1 ? '1 more finished book' : `${hiddenCards} more finished books`}
        </button>
      )}

      {questions.length > 0 && (
        <>
          <h3 className="waiting-subtitle">Part of a series?</h3>
          <ul className="waiting-list">
            {questions.map(({ book, choices }) => (
              <li key={book.id}>
                <button className="cover-btn" aria-label={`Open ${book.title}`} onClick={() => onShowBook(book.id)}>
                  <Cover book={book} small />
                </button>
                <div className="waiting-info">
                  <p className="waiting-title">
                    <button type="button" className="link-btn" onClick={() => onShowBook(book.id)}>
                      <strong>{book.title}</strong>
                    </button>
                    {book.authors.length > 0 && <span className="muted small-text"> · {book.authors.join(', ')}</span>}
                  </p>
                  <div className="chips">
                    {choices.map((c) => (
                      <button key={c.key} type="button" className="btn small" onClick={() => onUpdate(book.id, joinSeries(c))}>
                        {c.sleep && '🌙 '}
                        {c.name}
                      </button>
                    ))}
                    <button type="button" className="btn small" onClick={() => onUpdate(book.id, notInSeries)}>
                      Not in a series
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
