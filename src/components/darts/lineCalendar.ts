import { countdownText, decodeWindows } from '#/lib/darts/tournaments'
import { dartsDays } from '#/lib/darts/store'
import type { DartsState } from './useDarts'

/**
 * The bits darts part 3 adds to the dashboard's darts line (T-0152 Design §3, §5): "Darts day ✓"
 * on a darts day, and "Worlds start in 12 days" from 30 days before a tournament.
 */
export function lineBitsCalendar(state: DartsState): string[] {
  const days = dartsDays(state.darts)
  const bits: string[] = []
  if (days.has(state.today)) bits.push('Darts day ✓')
  const countdown = countdownText(decodeWindows(state.darts.t, days), state.today)
  if (countdown) bits.push(countdown)
  return bits
}
