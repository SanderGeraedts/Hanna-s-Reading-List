import type { KickoffStep } from './slots'
import { CalendarLink } from './CalendarLink'

/**
 * The kick-off step "Your darts calendar" (T-0152 Design §1), after "Meet your opponent". The link
 * goes into the draft, saved with "Game on!"; "Skip for now" leaves it out (Monday ticks then do
 * the work), and the step's Next or Game on! moves on as before.
 */
export const CALENDAR_STEPS: KickoffStep[] = [
  {
    id: 'calendar',
    title: 'Your darts calendar',
    render: ({ draft, onDraft }) => {
      const { c: _c, ...rest } = draft
      return (
        <>
          <CalendarLink linked={!!draft.c} guideOpen onLink={(c) => onDraft({ ...draft, c })} onRemove={() => onDraft(rest)} />
          {!draft.c && <p className="muted small-text">Skip for now: Game on! works without it, and Monday asks which days you play.</p>}
        </>
      )
    },
  },
]
