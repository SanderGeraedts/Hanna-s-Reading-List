import { useMemo } from 'react'
import type { BadgeOptions } from '#/lib/badges'
import { bingoSwaps } from '#/lib/bingoSwap'
import { useOwnChallenges } from './OwnChallenges'
import { useCreatureChoices } from './useCreatureChoices'
import { useAllGoals } from './useYearGoal'
import { useEntries } from './darts/useEntries'
import { repairedDaySet } from '#/lib/repair'
import { podcastPagesByDay } from '#/lib/podcasts/listening'
import { withLevels } from '#/lib/darts/levels'
import { useMatchLevels } from './darts/useMatchLevels'

/**
 * What the badges need beyond her books (D-0064 §6, D-0067): her own
 * challenges, her bingo swaps and her reading goals. All three already sync on
 * their own; this hook only puts them in one object so the `challenges-N`
 * medals count the same on the dashboard as on the Challenges page. Her darts
 * settings (from the same extras) and this device's "How many players?"
 * choices come along for the darts badges.
 */
export function useChallengeExtras(accountId: string | null): BadgeOptions {
  const [challenges, , , extras] = useOwnChallenges(accountId)
  // her dog's friendship, for the Best friend badge (T-0154): only once she has met her dog
  const dogPoints = extras.dog?.n ? (extras.dog.p ?? 0) : undefined
  const dogFinished = extras.dog?.n ? extras.dog.f : undefined
  const dogName = extras.dog?.n
  const choices = useCreatureChoices(accountId)
  const goals = useAllGoals(accountId)
  const [dartsEntries] = useEntries()
  const swaps = useMemo(() => bingoSwaps(choices.log), [choices.log])
  // her easy / normal / hard matches (T-0207): easy wins don't count for the darts badges
  const levels = useMatchLevels(accountId).levels
  const darts = useMemo(() => (extras?.darts ? withLevels(extras.darts, levels) : undefined), [extras?.darts, levels])
  // skip days keep the streak badges going; holiday mode gives the beach badge
  const repaired = useMemo(() => repairedDaySet(extras.repaired), [extras.repaired])
  const holiday = extras.holiday
  // podcasts count in tournament games (Hanna, 12 December 2026)
  const podcast = useMemo(() => podcastPagesByDay(extras.listen), [extras.listen])
  return useMemo(
    () => ({ challenges, swaps, goals, dogPoints, dogFinished, dogName, darts, dartsEntries, repaired, holiday, podcast }),
    [challenges, swaps, goals, dogPoints, dogFinished, dogName, darts, dartsEntries, repaired, holiday, podcast],
  )
}
