import { createContext, useContext } from 'react'
import type { HerInstrument } from '#/lib/music/seat'

/**
 * Her seat in the orchestra (T-0281, D-0150): oboe or clarinet per year, and the one way to pick.
 * The shelf page provides it from the extras entry; the Orchestra, the wrap-up, the garden, the
 * tickets and the dashboard's ▶ Listen read it. Without a provider every year is oboe and there is
 * nothing to pick (`ready` false).
 */
export interface SeatState {
  /** the saved changes (`seatIn` tells a year's instrument); left out = oboe */
  seat?: string
  /** sets this year's instrument, on the extras as they are now */
  pick: (instrument: HerInstrument) => void
  /** false while her saved values are loading (or couldn't be read): nothing to pick yet */
  ready: boolean
  /** kept in her account, so on every device */
  everywhere: boolean
}

const NONE: SeatState = { pick: () => {}, ready: false, everywhere: false }

export const SeatContext = createContext<SeatState>(NONE)

export const useSeat = () => useContext(SeatContext)
