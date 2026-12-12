import { useEntries } from './useEntries'
import { useEffect, useMemo, useState } from 'react'
import { dartsRecord } from '#/lib/darts/part2'
import { solvedCount } from '#/lib/darts/puzzleStats'
import { earnedFlights } from '#/lib/darts/rewards'
import { season } from '#/lib/darts/season'
import { tournamentWins } from '#/lib/darts/tournamentRewards'
import type { DartsSlotProps } from './slots'
import { FlightsPicker } from './BoardGames'

const SEEN_KEY = 'darts-flights-seen'

function readSeen(): Set<string> | undefined {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    return raw ? new Set(JSON.parse(raw) as string[]) : undefined
  } catch {
    return undefined
  }
}

/**
 * Slot in Darts settings (T-0151 Design §3): flights to choose and the barrels earned. A newly
 * earned flight has a "New" dot until the settings are opened on this device. (The Darts look
 * switch lives in 🎨 Make the room yours.)
 */
export function LookSetting({ state, books }: DartsSlotProps) {
  const [entries] = useEntries()
  // tournament winners' flights come from her darts calendar's tournaments (T-0152)
  const record = useMemo(
    () => ({ ...dartsRecord(state.game), tournamentWins: tournamentWins(season(books, state.darts, state.today, [], entries, undefined, state.dog, state.podcast).tournaments), puzzlesSolved: solvedCount() }),
    [state.game, books, state.darts, state.today, entries, state.dog, state.podcast],
  )
  const [seen] = useState(readSeen)
  useEffect(() => {
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(earnedFlights(record).map((f) => f.id)))
    } catch {
      // private window: the dot just shows again next time
    }
  }, [record])
  return <FlightsPicker record={record} chosen={state.darts.f} onChoose={(f) => state.save({ ...state.darts, f })} seen={seen ?? new Set(earnedFlights(record).map((f) => f.id))} />
}
