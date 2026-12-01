import type { ReactNode } from 'react'
import type { Book } from '#/lib/library'
import type { Darts } from '#/lib/darts/store'
import type { DartsState } from './useDarts'

/**
 * What every darts slot gets (T-0150 Notes). Part 1 leaves the slots empty; part 2 fills the
 * board slot (`BoardSlot.tsx`) and its settings (`LookSetting.tsx`), part 3 the tournaments slot
 * (`TournamentsSlot.tsx`), its settings (`CalendarSetting.tsx`) and the kick-off's calendar step
 * (`CalendarStep.tsx`). Each part edits only its own files, so the three branches merge cleanly.
 */
export interface DartsSlotProps {
  books: Book[]
  state: DartsState
  nick: string
  worm: string
  onShowBook?: (id: string) => void
}

/** A kick-off step a later part adds after "Meet your opponent" (part 3: "Your darts calendar"). */
export interface KickoffStepProps {
  /** the settings being picked, not saved yet */
  draft: Darts
  onDraft: (next: Darts) => void
}

export interface KickoffStep {
  id: string
  title: string
  render: (props: KickoffStepProps) => ReactNode
}
