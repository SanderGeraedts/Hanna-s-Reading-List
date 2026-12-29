import { useRef } from 'react'
import type { DartsSlotProps } from './slots'
import { CalendarLink } from './CalendarLink'
import { forgetDartsCalendar } from './useDartsCalendar'

/**
 * "Darts calendar" with the darts settings on ⚙️ Settings (T-0152 Design §1). Remove takes the link out at once (the
 * darts days already saved stay) with a short Undo; nothing asks.
 */
export function CalendarSetting({ state }: DartsSlotProps) {
  const last = useRef<string | undefined>(undefined)
  const without = () => {
    const { c: _c, ...rest } = state.darts
    return rest
  }
  return (
    <div className="darts-field">
      <span className="darts-field-label">Darts calendar</span>
      <CalendarLink
        linked={!!state.darts.c}
        onLink={(c) => state.save({ ...state.darts, c })}
        onRemove={() => {
          const was = state.darts.c
          // not saved (offline): the link is still there, and so is what the app read from it
          if (!state.save(without())) return false
          last.current = was
          forgetDartsCalendar()
        }}
        onUndo={() => last.current && state.save({ ...state.darts, c: last.current })}
      />
    </div>
  )
}
