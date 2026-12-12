import { opponentOf } from '#/lib/darts/store'
import type { DartsState } from './useDarts'
import { lineBitsCalendar } from './lineCalendar'
import { checkoutOfTheDay } from '#/lib/darts/checkout'
import { useCheckoutSolved } from './CheckoutPuzzle'
import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { season } from '#/lib/darts/season'
import { liveScore, newsOfTheDay, roundResult } from '#/lib/darts/news'
import { useEntries } from './useEntries'
import { useRepairedDays } from '../StreakContext'

/**
 * The one darts line inside Reading today (T-0150 Design §6, D-0093): "🎯 132 left · The Bookworm
 * 210", or "🎯 Darts: walk on!" before the kick-off; the whole line opens the Darts tab. Parts 2
 * and 3 add bits after " · " (`lineBoard.ts`, `lineCalendar.ts`); never a block.
 */
export function DartsLine({ state, onOpen, books }: { state: DartsState; onOpen?: () => void; books?: Book[] }) {
  const worm = opponentOf(state.darts)
  // darts extras (Hanna, 3 December 2026): the live match score, yesterday's round, or the day's news
  const [entries] = useEntries()
  const repaired = useRepairedDays()
  const news = useMemo(() => {
    if (!books || !state.darts.k) return null
    try {
      const s = season(books, state.darts, state.today, [], entries, repaired, state.dog, state.podcast)
      return liveScore(s) ?? roundResult(s, state.today)?.line ?? newsOfTheDay(s, state.today)
    } catch {
      return null
    }
  }, [books, state.darts, state.today, entries, repaired, state.dog])
  // the checkout puzzle (Hanna, 29 November): "Checkout 121" until solved, then "Checkout ✓"
  const checkoutSolved = useCheckoutSolved(state.today)
  const extra = [...lineBitsCalendar(state), ...(news ? [news] : []), checkoutSolved ? 'Checkout ✓' : `Checkout ${checkoutOfTheDay(state.today).score}`]
  const leg = state.game?.current
  const playing = leg && leg.start <= state.today ? leg : state.game?.legs.filter((l) => l.start <= state.today).at(-1)
  let text: string
  let name: string
  // a new match not answered yet (T-0207): ask on its first day; the line opens the darts room to choose
  if (state.matchLevel?.open && !state.matchLevel.level) {
    return (
      <button type="button" className="darts-line small-text" onClick={onOpen} aria-label="Darts: new match! Easy, normal or hard? Open Darts to choose">
        <span aria-hidden>🎯 New match! Easy, normal or hard?</span>
      </button>
    )
  }
  if (!state.game || !playing) {
    text = `🎯 Darts: walk on! · ${extra.at(-1)}`
    name = `Darts: walk on! ${extra.at(-1)}. Open Darts`
  } else {
    const her =
      playing.herLeft <= 0 && !playing.winner
        ? state.next
          ? `Check out at p. ${state.next.page} of ${state.next.title}!`
          : 'Check out!'
        : `${Math.max(0, playing.herLeft)} left`
    const theirs = Math.max(0, playing.wormLeft)
    text = `🎯 ${her} · `
    name = `Darts: ${her}, ${worm} ${theirs}${extra.length ? `, ${extra.join(', ')}` : ''}. Open Darts`
    return (
      <button type="button" className={`darts-line small-text${extra.length ? ' wraps' : ''}`} onClick={onOpen} aria-label={name}>
        <span aria-hidden>{text}</span>
        <span className="darts-line-worm" aria-hidden>
          {worm}
        </span>
        <span aria-hidden>
          {' '}
          {theirs}
        </span>
        {/* part 2's bits (T-0151): with them the line wraps between bits, each bit kept whole */}
        {extra.map((b) => (
          <span key={b} className="darts-line-bit" aria-hidden>
            {` · ${b}`}
          </span>
        ))}
      </button>
    )
  }
  return (
    <button type="button" className="darts-line small-text" onClick={onOpen} aria-label={name}>
      <span aria-hidden>{text}</span>
    </button>
  )
}
