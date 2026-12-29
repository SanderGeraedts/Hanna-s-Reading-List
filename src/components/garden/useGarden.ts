import { useCallback, useMemo } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { deriveGarden } from '#/lib/garden/garden'
import type { Garden, Plant } from '#/lib/garden/garden'
import type { Season } from '#/lib/garden/seasons'
import type { GardenWeather } from '#/lib/garden/weather'
import { doKindness } from '#/lib/garden/kindness'
import type { KindnessId } from '#/lib/garden/kindness'
import { useCreaturesApi } from '../creatures/CreaturesContext'
import { useKeptDays } from '../KeptDaysContext'
import { useRepairedDays } from '../StreakContext'
import { usePractice } from '../PracticeContext'
import { useSeat } from '../SeatContext'

/**
 * The garden for a page or a block (T-0060 … T-0065, D-0071): worked out from
 * her books and her choice log. Nothing in it can be moved or put away (D-0156);
 * what she can do is a small kindness. The log is the one the creatures already
 * keep (D-0052) — the same storage and the same route, with garden keys — so
 * nothing of the creatures' own game is read here.
 */

export interface GardenHandle {
  garden: Garden
  /** a small kindness (D-0083 §3): never needed, and nothing is saved when it is already done today */
  beKind: (id: KindnessId) => string
}

export function useGarden(
  books: Book[],
  opts: { today?: string; season?: Season; weather?: GardenWeather; now?: boolean } = {},
): GardenHandle {
  const api = useCreaturesApi()
  const log = api.choices.log
  const today = opts.today ?? localDay()
  const season = opts.season
  const weather = opts.weather
  const now = opts.now
  const kept = useKeptDays()
  const practice = usePractice().days
  const seat = useSeat().seat
  const repaired = useRepairedDays()
  // the Choice tree's garden path steps (T-0190)
  const tree = api.tree
  const garden = useMemo(
    () => deriveGarden(books, log, { today, season, weather, now, kept, practice, repaired, tree, seat }),
    [books, log, today, season, weather, now, kept, practice, repaired, tree, seat],
  )

  /**
   * A small kindness: one `place` event with a `g:k:` key, the way a swapped
   * bingo square is saved (D-0067). Done already today, nothing at all is
   * saved and nothing is said — there is no way to fall behind at this.
   */
  const beKind = useCallback(
    (id: KindnessId) => {
      const r = doKindness(log, id, today, garden.season)
      if (!r.ok) return ''
      api.choices.record(r.event as unknown as Parameters<typeof api.choices.record>[0])
      return r.say
    },
    [api, log, today, garden.season],
  )

  return { garden, beKind }
}

export type { Plant }
