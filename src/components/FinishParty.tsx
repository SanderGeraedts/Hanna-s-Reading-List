import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { ChoiceEvent } from '#/lib/creatures/choices'
import type { OwnChallenge } from '#/lib/ownChallenges'
import { deriveCreatures } from '#/lib/creatures/creature'
import { nextEggLine } from '#/lib/creatures/words'
import { deriveBookshop } from '#/lib/bookshop/shop'
import {
  earnedLine,
  earnedParts,
  fanBooks,
  finishCopies,
  finishedSeries,
  partyFinishes,
  partyHeading,
  partyKey,
  partySaid,
} from '#/lib/finishParty'
import type { EarnedPart } from '#/lib/finishParty'
import { askedPatch, lastFinish } from '#/lib/ratingAsk'
import { nextInSeries } from '#/lib/nextInSeries'
import type { NextOffer } from '#/lib/nextInSeries'
import type { SeriesRow } from '#/lib/seriesPage'
import { confetti } from './Confetti'
import { cheerShelfPet } from './creatures/useShelfPet'
import { Cover } from './common'

/**
 * The finishing party (T-0134, D-0102, Design §1–4, §8–10): a card at the top of the screen,
 * confetti, the shelf pet's hop and one line of what the finish earned, before the rating
 * question. It asks nothing, takes no focus and ends by itself (4 s, 6 s for a series), so it is
 * not a pop-up (D-0013). A tap on it or Escape ends it at once; then the rating row or the
 * panel's Rating field glows once.
 *
 * Which finishes: `partyFinishes` (the rating question's list, no sleep reads), one at a time,
 * the earliest first. This device remembers which parties played, so a reload doesn't replay one;
 * nothing new is saved on her shelf.
 */

export const PARTY_MS = 4000
export const SERIES_PARTY_MS = 6000
const LEAVE_MS = 300
const PLAYED_KEY = 'hannas-reading-list:finish-parties'
const MOST_REMEMBERED = 200

function readPlayed(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(PLAYED_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function writePlayed(list: string[]) {
  try {
    localStorage.setItem(PLAYED_KEY, JSON.stringify(list.slice(-MOST_REMEMBERED)))
  } catch {
    /* storage blocked: it still holds for this visit */
  }
}

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Something she opened is on top (a dialog, Quick update): the party waits until it closes. */
const somethingOnTop = () => !!document.querySelector('dialog[open], .quick-sheet')

/**
 * After the party: the rating row in Waiting for you, or the panel's Rating field, glows once and
 * is scrolled into view. With reduced motion it is outlined, still, until she touches it.
 */
export function glowRating(id: string, still: boolean) {
  const els = [...document.querySelectorAll<HTMLElement>('[data-rating-for]')].filter((el) => el.dataset.ratingFor === id)
  for (const el of els) {
    el.scrollIntoView?.({ block: 'nearest' })
    if (still) {
      el.classList.add('rating-glow-still')
      const off = () => {
        el.classList.remove('rating-glow-still')
        el.removeEventListener('pointerdown', off)
        el.removeEventListener('focusin', off)
      }
      el.addEventListener('pointerdown', off)
      el.addEventListener('focusin', off)
    } else {
      el.classList.remove('rating-glow')
      void el.offsetWidth
      el.classList.add('rating-glow')
      window.setTimeout(() => el.classList.remove('rating-glow'), 1600)
    }
  }
}

interface Party {
  book: Book
  series: SeriesRow | null
  fan: Book[]
  parts: EarnedPart[]
  still: boolean
  ms: number
}

const cut = (text: string, most = 30) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text)

interface Props {
  books: Book[]
  log: readonly ChoiceEvent[]
  challenges?: readonly OwnChallenge[]
  /** on the dashboard every waiting finish plays; elsewhere only today's (Quick update, the panel) */
  onDashboard: boolean
  /** the book open in the panel: a finish she just made there plays first */
  selectedId: string | null
  /** on a computer with the book panel open: the card keeps to the part left of the panel */
  besidePanel?: boolean
}

export function FinishParty({ books, log, challenges = [], onDashboard, selectedId, besidePanel = false }: Props) {
  const [played, setPlayed] = useState<string[]>(readPlayed)
  /** parties played this visit: one still waiting for its answer holds the next one back */
  const thisVisit = useRef(new Set<string>())
  const [party, setParty] = useState<Party | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [said, setSaid] = useState('')
  /** goes up while something is on top, so the party tries again */
  const [retry, setRetry] = useState(0)
  const queue = useMemo(() => partyFinishes(books), [books])
  const today = localDay()

  const candidate = useMemo(() => {
    if (party) return null
    const unplayed = (b: Book) => !played.includes(partyKey(b))
    const mine = selectedId ? queue.find((b) => b.id === selectedId && unplayed(b)) : undefined
    if (mine) return mine
    if (queue.some((b) => thisVisit.current.has(partyKey(b)))) return null
    return queue.find((b) => unplayed(b) && (onDashboard || lastFinish(b) === today)) ?? null
    // `retry` makes it look again once whatever was on top has closed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [party, played, queue, selectedId, onDashboard, today, retry])

  // the latest books and log, for working out what the finish earned at the moment it plays
  const latest = useRef({ books, log, challenges })
  latest.current = { books, log, challenges }

  useEffect(() => {
    if (!candidate) return
    if (somethingOnTop()) {
      const t = window.setTimeout(() => setRetry((n) => n + 1), 500)
      return () => window.clearTimeout(t)
    }
    const { books: all, log: events, challenges: own } = latest.current
    const key = partyKey(candidate)
    thisVisit.current.add(key)
    const next = [...played.filter((k) => k !== key), key]
    setPlayed(next)
    writePlayed(next)

    const day = lastFinish(candidate) ?? today
    const series = finishedSeries(candidate, all, today)
    let rescued = false
    try {
      rescued = deriveBookshop(all, events, Date.now()).rescues.some((r) => r.id === candidate.id && r.day === day)
    } catch {
      /* the shop can't be worked out: the party just doesn't name a rescue */
    }
    let egg: { kind: 'new' } | { kind: 'next'; line: string } | null = null
    try {
      const c = deriveCreatures(all, events, new Date(), { challenges: own })
      if (c.earnedEggs.some((e) => e.day === day && (e.kind === 'books' || e.kind === 'series'))) egg = { kind: 'new' }
      else if (c.next) egg = { kind: 'next', line: nextEggLine(c.next) }
    } catch {
      /* no creatures: no egg part */
    }
    const parts = earnedParts({ copies: finishCopies(candidate, all, day), rescued, egg })
    const still = reducedMotion()
    if (!still) {
      confetti({ gold: !!series })
      cheerShelfPet()
    }
    setLeaving(false)
    setParty({ book: candidate, series, fan: series ? fanBooks(series) : [], parts, still, ms: series ? SERIES_PARTY_MS : PARTY_MS })
    setSaid(partySaid(candidate, series, parts))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidate])

  const current = useRef<Party | null>(null)
  current.current = party
  const end = useCallback(() => {
    const p = current.current
    current.current = null
    setParty(null)
    // the rating waits under it: it glows once the card has gone
    if (p) window.setTimeout(() => glowRating(p.book.id, p.still), 0)
    setLeaving(false)
    setSaid('')
  }, [])

  // it ends by itself, and waits while the pointer is over it
  const left = useRef(0)
  const startedAt = useRef(0)
  const timer = useRef<number | null>(null)
  const stopTimer = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
  }
  const runTimer = useCallback(
    (ms: number, still: boolean) => {
      stopTimer()
      left.current = ms
      startedAt.current = Date.now()
      const leave = still ? 0 : LEAVE_MS
      timer.current = window.setTimeout(() => {
        if (!leave) return end()
        setLeaving(true)
        timer.current = window.setTimeout(end, leave)
      }, Math.max(0, ms - leave))
    },
    [end],
  )
  useEffect(() => {
    if (!party) return
    runTimer(party.ms, party.still)
    return stopTimer
  }, [party, runTimer])
  const pause = () => {
    if (!party || leaving) return
    stopTimer()
    left.current = Math.max(0, left.current - (Date.now() - startedAt.current))
  }
  const resume = () => {
    if (!party || leaving) return
    runTimer(Math.max(left.current, LEAVE_MS + 200), party.still)
  }

  // Escape ends it wherever focus is, unless a dialog she opened is on top; it doesn't also
  // close the book panel
  useEffect(() => {
    if (!party) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      e.stopImmediatePropagation()
      stopTimer()
      end()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [party, end])

  const line = party ? earnedLine(party.parts) : ''
  return (
    <>
      <p className="visually-hidden" role="status" aria-live="polite">
        {said}
      </p>
      {party && (
        <div
          className={[
            'finish-party',
            party.series ? 'series' : '',
            party.still ? 'still' : '',
            leaving ? 'leaving' : '',
            besidePanel ? 'beside-panel' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden="true"
          onClick={() => {
            stopTimer()
            end()
          }}
          onMouseEnter={pause}
          onMouseLeave={resume}
        >
          {party.series ? (
            <div className="party-fan" style={{ '--n': party.fan.length } as React.CSSProperties}>
              {party.fan.map((b, i) => (
                <span key={b.id} className="party-fan-cover" style={{ '--i': i } as React.CSSProperties}>
                  <Cover book={b} small />
                </span>
              ))}
            </div>
          ) : (
            <Cover book={party.book} small />
          )}
          <div className="party-text">
            <p className="party-heading">{partyHeading(party.book, party.series)}</p>
            <p className="party-title">{party.series ? cut(party.series.name) : party.book.title}</p>
            {line && (
              <p className="party-line small-text">
                {/* each part stays whole on one line; the line wraps between parts (T-0134 review) */}
                {party.parts.map((part, i) => (
                  <span key={part.key}>
                    {i > 0 && ' · '}
                    <span className="party-part">
                      {part.icon} {part.text}
                    </span>
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  )
}

/**
 * Marking a book *Read* in the book panel (T-0134 Design §4–5): the panel then offers the next
 * book of the series under Spice, and closing the panel or switching to another book counts the
 * finish as asked, so it doesn't come back in Waiting for you (D-0102 §1).
 */
export function usePanelFinish(
  selected: Book | null,
  shelf: Book[],
  wishes: Book[],
  updateBook: (id: string, patch: Partial<Book>) => void,
) {
  const [finishedHere, setFinishedHere] = useState<string | null>(null)
  const prev = useRef<string | null>(null)
  const latest = useRef(shelf)
  latest.current = shelf
  const selectedId = selected?.id ?? null
  useEffect(() => {
    const was = prev.current
    prev.current = selectedId
    if (!was || was === selectedId || was !== finishedHere) return
    const b = latest.current.find((x) => x.id === was)
    const last = b && lastFinish(b)
    if (b && b.status === 'read' && last && !(b.ratingAsked && b.ratingAsked >= last)) updateBook(was, askedPatch(b))
    setFinishedHere(null)
  }, [selectedId, finishedHere, updateBook])
  const next: NextOffer | null = useMemo(
    () => (selected && finishedHere === selected.id && selected.status === 'read' ? nextInSeries(selected, shelf, wishes) : null),
    [selected, finishedHere, shelf, wishes],
  )
  return { markedRead: setFinishedHere, next }
}
