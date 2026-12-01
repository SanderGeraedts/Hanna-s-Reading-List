import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { ChoiceEvent } from '#/lib/creatures/choices'
import type { OwnChallenge } from '#/lib/ownChallenges'
import { deriveCreatures, hatchOf, isShinyEgg } from '#/lib/creatures/creature'
import { nextEggLine, seriesHatchWords } from '#/lib/creatures/words'
import { isSeriesEggId, seriesComplete, seriesEggs } from '#/lib/creatures/seriesEggs'
import type { SpeciesId } from '#/lib/creatures/species'
import type { Stage } from '#/lib/creatures/creature'
import { allSeries } from '#/lib/seriesPage'
import { notOutYet } from '#/lib/upcoming'
import { deriveBookshop } from '#/lib/bookshop/shop'
import {
  comingLine,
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
import type { EarnedPart, SeriesEggPart } from '#/lib/finishParty'
import { askedPatch, lastFinish } from '#/lib/ratingAsk'
import { nextInSeries } from '#/lib/nextInSeries'
import type { NextOffer } from '#/lib/nextInSeries'
import type { SeriesRow } from '#/lib/seriesPage'
import { confetti } from './Confetti'
import { finishWithNotes } from '#/lib/music/concert'
import { PARTY_ENDED, cheerShelfPet } from './creatures/useShelfPet'
import { useCreaturesApi } from './creatures/CreaturesContext'
import { SeriesEggPicture } from './creatures/SeriesEgg'
import { creatureStill } from './creatures/stillPaths'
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
/** A series party with a series egg hatching in it (T-0136 Design §5). */
export const HATCH_PARTY_MS = 8000
/** The fan (0.6 s) and three hard rocks (1.2 s) before the egg opens and the hatch is written. */
export const HATCH_OPENS_MS = 1800
const HATCH_OPENS_STILL_MS = 1200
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
  /** "All caught up!": the line about the book that comes next (T-0136) */
  coming: string | null
  /** a series egg hatching in this party: its id and what comes out (T-0136 Design §5) */
  hatch: { egg: string; species: SpeciesId; shiny: boolean; stage: Stage } | null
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
  /** the creature has popped up: only now does the `🐣` part show (T-0136 review) */
  const [revealed, setRevealed] = useState(false)
  /** goes up while something is on top, so the party tries again */
  const [retry, setRetry] = useState(0)
  const queue = useMemo(() => partyFinishes(books), [books])
  const hatchEgg = useCreaturesApi().choices.hatchEgg
  /** the series egg this party hatches, until its hatch is written: never twice (Design §5) */
  const hatchDue = useRef<{ egg: string; species: SpeciesId } | null>(null)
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
  const writeHatch = useCallback(() => {
    const due = hatchDue.current
    hatchDue.current = null
    if (due && !hatchOf(latest.current.log, due.egg)) hatchEgg(due.egg, due.species)
  }, [hatchEgg])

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
    let order = 0
    try {
      order = deriveBookshop(all, events, Date.now()).orders.find((o) => o.id === candidate.id && o.filled === day)?.tip ?? 0
    } catch {
      /* no shop: no order part */
    }
    const complete = !!series && seriesComplete(series)
    let egg: { kind: 'new' } | { kind: 'next'; line: string } | null = null
    let seriesEgg: SeriesEggPart | null = null
    let growth: string[] = []
    let hatch: Party['hatch'] = null
    try {
      const c = deriveCreatures(all, events, new Date(), { challenges: own })
      if (c.earnedEggs.some((e) => e.day === day && (e.kind === 'books' || e.kind === 'series'))) egg = { kind: 'new' }
      else if (c.next) egg = { kind: 'next', line: nextEggLine(c.next) }
      // the series egg of this book's series (T-0136 Design §4): its wobble, its wait, or its hatch
      const row = series ?? allSeries(all).find((r) => r.slots.some((s) => s.book?.id === candidate.id))
      const mine = row ? seriesEggs(all, today).find((e) => e.key === row.key) : undefined
      if (mine && !hatchOf(events, mine.id)) {
        if (mine.ready && complete) {
          const duplicate = c.found.has(mine.species)
          const shiny = isShinyEgg(mine.id, duplicate)
          seriesEgg = { kind: 'hatch', words: seriesHatchWords(mine.species, shiny, duplicate) }
          hatch = { egg: mine.id, species: mine.species, shiny, stage: 'baby' }
        } else if (mine.waitingFor) seriesEgg = { kind: 'waiting', index: mine.waitingFor.index }
        else if (!mine.ready) seriesEgg = { kind: 'wobble', read: mine.read, out: mine.out }
      }
      // every series pet that hatched before today grows a level in the big party
      if (complete) growth = c.pets.filter((p) => isSeriesEggId(p.id) && p.hatchDay < today).map((p) => p.name)
    } catch {
      /* no creatures: no egg part */
    }
    // a finish with a day lays a gold stone on the garden path, and a finished series a lantern by it (T-0135)
    const goldStone = !!lastFinish(candidate)
    const parts = earnedParts({ order, copies: finishCopies(candidate, all, day), rescued, seriesEgg, growth, egg, goldStone, lantern: !!series })
    const still = reducedMotion()
    if (!still) {
      confetti({ gold: !!series })
      cheerShelfPet(!!series)
    }
    setLeaving(false)
    hatchDue.current = hatch ? { egg: hatch.egg, species: hatch.species } : null
    setRevealed(false)
    setParty({
      book: candidate,
      series,
      coming: series ? comingLine(series, today) : null,
      hatch,
      fan: series ? fanBooks(series).filter((b) => complete || !notOutYet(b, today)) : [],
      parts,
      still,
      ms: hatch ? HATCH_PARTY_MS : series ? SERIES_PARTY_MS : PARTY_MS,
    })
    setSaid(partySaid(candidate, series, parts))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidate])

  const current = useRef<Party | null>(null)
  current.current = party
  // the hatch is written when the egg starts to open; ending the party early still hatches it
  useEffect(() => {
    if (!party?.hatch) return
    const t = window.setTimeout(
      () => {
        writeHatch()
        setRevealed(true)
      },
      party.still ? HATCH_OPENS_STILL_MS : HATCH_OPENS_MS,
    )
    return () => window.clearTimeout(t)
  }, [party, writeHatch])
  const end = useCallback(() => {
    writeHatch()
    const p = current.current
    current.current = null
    setParty(null)
    // the rating waits under it: it glows once the card has gone
    if (p) window.setTimeout(() => glowRating(p.book.id, p.still), 0)
    // her dog brings the next book after the party (T-0154, D-0121 §5)
    if (p) window.dispatchEvent(new CustomEvent(PARTY_ENDED))
    setLeaving(false)
    setSaid('')
  }, [writeHatch])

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

  // the hatch part waits for the creature to pop up, so the line never gives it away early
  const shownParts = party ? party.parts.filter((p) => !(party.hatch && !revealed && p.icon === '🐣')) : []
  const line = party ? earnedLine(shownParts) : ''
  return (
    <>
      <p className="visually-hidden" role="status" aria-live="polite">
        {said}
      </p>
      {/* her shelf companion lets three lilac notes float up, one finish in three (T-0156 Design B3); silent, none with reduce motion */}
      {party && !party.still && finishWithNotes(party.book.id) && (
        <div className="finish-notes" aria-hidden="true">
          <span>♪</span>
          <span>♪</span>
          <span>♪</span>
        </div>
      )}
      {party && (
        <div
          className={[
            'finish-party',
            party.series ? 'series' : '',
            party.series && !seriesComplete(party.series) ? 'caught-up' : '',
            party.hatch ? 'hatching' : '',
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
              {party.hatch && (
                <span className="party-hatch">
                  <SeriesEggPicture size={64} ready className="party-egg" />
                  <img className="party-baby" src={creatureStill(party.hatch.species, party.hatch.stage, party.hatch.shiny)} alt="" width={64} height={64} />
                </span>
              )}
            </div>
          ) : (
            <Cover book={party.book} small />
          )}
          <div className="party-text">
            <p className="party-heading">{partyHeading(party.book, party.series)}</p>
            <p className="party-title">{party.series ? cut(party.series.name) : party.book.title}</p>
            {party.coming && <p className="party-coming small-text">{party.coming}</p>}
            {line && (
              <p className="party-line small-text">
                {/* each part stays whole on one line; the line wraps between parts (T-0134 review) */}
                {shownParts.map((part, i) => (
                  <span key={part.key}>
                    {i > 0 && ' · '}
                    <span className={part.icon === '🐣' ? 'party-part hatch-part' : 'party-part'}>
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
