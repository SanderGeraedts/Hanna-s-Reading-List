import { useMemo } from 'react'
import { bracketOf, bracketOn, picksForTomorrow, scores, toFill, winnersToEnter } from '#/lib/darts/predict'
import type { Bracket, BracketWindow } from '#/lib/darts/predict'
import { dayDiff, decodeWindows, tournamentOf } from '#/lib/darts/tournaments'
import { nickOf } from '#/lib/darts/store'
import type { DartsState } from '../useDarts'
import { usePredict } from './usePredict'

/**
 * The dashboard's bracket line (T-0170), under the darts line in Reading today while the 🔮 tab
 * shows: "🔮 Worlds: 12 picks to fill in · you lead 41–37", or "… starts in 5 days · fill in the
 * draw". The whole line opens the tab.
 */
export function bracketText(w: BracketWindow, b: Bracket | undefined, nick: string, today: string): string {
  const name = tournamentOf(w.code)?.short ?? 'Darts'
  const days = dayDiff(today, w.start)
  if (!b?.go) return `🔮 ${name}: ${days > 0 ? `starts in ${days === 1 ? '1 day' : `${days} days`} · ` : ''}fill in the draw`
  const parts: string[] = []
  // the morning after a match day: the winners to fill in come first (Hanna, 6 Dec 2026)
  const due = winnersToEnter(b, today)
  if (due.n > 0) parts.push(due.yesterday ? `fill in yesterday's ${due.n === 1 ? 'winner' : `${due.n} winners`}` : `${due.n} ${due.n === 1 ? 'winner' : 'winners'} to fill in`)
  // tomorrow's games without everyone's picks: they close at midnight (Hanna, 6 Dec 2026)
  const soon = picksForTomorrow(b, today)
  if (soon > 0) parts.push(`pick tomorrow's ${soon === 1 ? 'game' : `${soon} games`} before midnight`)
  const n = toFill(b, 0, today)
  if (n > 0) parts.push(`${n} ${n === 1 ? 'pick' : 'picks'} to fill in`)
  const lines = scores(b, nick)
  if (lines[0].of > 0) {
    const her = lines[0]
    // right picks only (Hanna, 6 Dec 2026)
    const best = lines.slice(1).sort((x, y) => y.ok - x.ok)[0]
    if (!best) parts.push(`${her.ok} of ${her.of} right`)
    else if (her.ok > best.ok) parts.push(`you lead ${her.ok}–${best.ok}`)
    else if (her.ok === best.ok) parts.push(`level at ${her.ok}`)
    else parts.push(`${best.n} leads ${best.ok}–${her.ok}`)
  }
  return `🔮 ${name}${parts.length ? `: ${parts.join(' · ')}` : ' bracket'}`
}

export function BracketLine({ state, onOpen }: { state: DartsState; onOpen: () => void }) {
  const [p] = usePredict()
  const windows = useMemo(() => decodeWindows(state.darts.t), [state.darts.t])
  const w = bracketOn(p, windows, state.today)
  if (!w) return null
  const text = bracketText(w, bracketOf(p, w), nickOf(state.darts), state.today)
  return (
    <button type="button" className="darts-line small-text" onClick={onOpen} aria-label={`${text.slice(3)}. Open the bracket`}>
      <span aria-hidden>{text}</span>
    </button>
  )
}
