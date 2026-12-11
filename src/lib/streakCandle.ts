import type { Streak } from './insights'

/**
 * The streak candle on the weather window's sill (Hanna, 11 December 2026, T-0195): one candle,
 * lit while her reading streak runs (the streak the app already counts, with kept and repaired
 * days and holiday sleep reads), out after a missed day. Never scolds. A tap shows the number.
 */
export interface StreakCandle {
  lit: boolean
  label: string
}

const days = (n: number) => (n === 1 ? '1 day' : `${n} days`)

export function streakCandle(s: Streak): StreakCandle {
  if (s.current <= 0) {
    return {
      lit: false,
      label: s.best > 0 ? `🕯️ Your candle is waiting. A page today lights it again. (Your best: ${days(s.best)})` : '🕯️ Your candle is waiting. A page today lights it.',
    }
  }
  const run = `🕯️ ${days(s.current)} in a row`
  const best = s.current >= s.best && s.current > 1 ? ' · your best ever!' : ''
  return { lit: true, label: s.today ? `${run}${best}` : `${run}${best}. Still burning: a page today keeps it lit.` }
}
