import { useMemo } from 'react'
import { part2 } from '#/lib/darts/part2'
import { chosenFlight } from '#/lib/darts/rewards'
import type { DartsSlotProps } from './slots'
import { DartboardCard } from './Board'
import { AroundTheClockCard, CheckoutCard } from './BoardGames'

/** Slot: the board (darts part 2, T-0151 Design §1): Dartboard, then Around the clock and the Checkout of the day. */
export function BoardSlot({ books, state }: DartsSlotProps) {
  const { darts, byDay, game, today } = state
  const p = useMemo(() => part2(books, darts, byDay, game, today), [books, darts, byDay, game, today])
  const fromYear = Number((darts.k ?? today).slice(0, 4))
  return (
    <>
      <DartboardCard
        books={books}
        sleep={p.sleep}
        swaps={darts.b}
        onSwap={(b) => state.save({ ...darts, b })}
        dart={chosenFlight(darts.f, p.record).colours[0]}
        today={today}
        fromYear={fromYear}
      />
      <AroundTheClockCard clock={p.clock} today={today} />
      <CheckoutCard today={today} />
    </>
  )
}
