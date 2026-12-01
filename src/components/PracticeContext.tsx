import { createContext, useContext } from 'react'

/**
 * Her music practice (T-0156, D-0125): the days she ticked "Practised today", and the one way to
 * tick or untick today. The shelf page provides it from the extras entry; the Reading today line,
 * the music corner, Your week, the Calendar, the garden and the wrap-up read it. Without a
 * provider there is nothing ticked and nothing to tick (`ready` false).
 */
export interface PracticeState {
  /** practised days, `yyyy-mm-dd` */
  days: ReadonlySet<string>
  /** sets or clears only today's bit, on the extras as they are now */
  tick: (on: boolean) => void
  /** false while the shelf is loading: the line shows unticked and disabled */
  ready: boolean
}

const NONE: PracticeState = { days: new Set(), tick: () => {}, ready: false }

export const PracticeContext = createContext<PracticeState>(NONE)

export const usePractice = () => useContext(PracticeContext)
