import { useRef } from 'react'
import type { DartsSlotProps } from './slots'
import { CalendarLink } from './CalendarLink'
import { forgetDartsCalendar } from './useDartsCalendar'

/**
 * "Darts calendar" in Darts settings (T-0152 Design §1). Remove takes the link out at once (the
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
          last.current = state.darts.c
          forgetDartsCalendar()
          state.save(without())
        }}
        onUndo={() => last.current && state.save({ ...state.darts, c: last.current })}
      />
    </div>
  )
}
