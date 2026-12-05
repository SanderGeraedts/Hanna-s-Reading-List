import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { readingStreak } from '#/lib/insights'
import { challengeRings } from '#/lib/challengeRings'
import type { OwnChallenge } from '#/lib/ownChallenges'
import { dayPart, eveningLine, goodnightLines, morningLines, nudgeLine, readToday, textPart } from '#/lib/dayPart'
import type { DayPart } from '#/lib/dayPart'
import type { Concert } from '#/lib/concerts'
import { ChallengeRings } from './ChallengeRings'
import type { ChallengeSection } from './ChallengesPage'
import { useHoliday, useStreakDays } from './StreakContext'

/**
 * The top of the dashboard (Hanna, 29 November 2026): a short line for this part of the day and
 * the challenge rings (monthly, bingo, A–Z). In the morning today's plan; from 17:00 what she read
 * today, her streak and a gentle "read a bit more?". Not a block, so it is not in Arrange.
 */

/** The ring ids she asked for at the top, in this order (the rest stay on the Challenges page). */
const TOP_RINGS = ['monthly', 'bingo', 'alphabet']

/** Morning or evening, checked once a minute so the dashboard turns at 17:00 by itself. */
export function useDayPart(): DayPart {
  const [part, setPart] = useState<DayPart>(() => dayPart())
  useEffect(() => {
    const t = setInterval(() => setPart(dayPart()), 60_000)
    return () => clearInterval(t)
  }, [])
  return part
}

/** From 22:00 the strip says goodnight (only its words; the dashboard stays the evening's). */
function useNight(): boolean {
  const [night, setNight] = useState(() => textPart() === 'night')
  useEffect(() => {
    const t = setInterval(() => setNight(textPart() === 'night'), 60_000)
    return () => clearInterval(t)
  }, [])
  return night
}

export function DayStrip({
  part,
  books,
  own = [],
  swaps,
  onOpenChallenges,
  dogName,
  dartsDays,
  onOpenNight,
  concerts,
}: {
  /** her concerts: the countdown, "Good luck tonight!" and "How did it go?" in the morning (Hanna, 5 Dec 2026) */
  concerts?: readonly Concert[]
  part: DayPart
  books: Book[]
  own?: OwnChallenge[]
  swaps?: ReadonlyMap<string, string>
  onOpenChallenges?: (section: ChallengeSection) => void
  /** her dog's name, from her own saved data: asleep in the basket in the goodnight lines */
  dogName?: string
  /** her darts days: the darts night nudge in the morning, "Tomorrow: darts night" in the goodnight lines */
  dartsDays?: ReadonlySet<string>
  /** after 22:00 the goodnight line gets a 'Night →' link to the 🌙 Night page (Hanna, 4 Dec 2026) */
  onOpenNight?: () => void
}) {
  const night = useNight() && part === 'evening'
  const today = localDay()
  const year = Number(today.slice(0, 4))
  const streakDays = useStreakDays()
  const { holiday } = useHoliday()
  const rings = useMemo(
    () =>
      challengeRings({ books, year, goal: null, own, swaps, today })
        .filter((r) => TOP_RINGS.includes(r.id))
        .sort((a, b) => TOP_RINGS.indexOf(a.id) - TOP_RINGS.indexOf(b.id)),
    [books, year, own, swaps, today],
  )
  const lines = useMemo(() => {
    if (part === 'morning') return morningLines(books, today, dartsDays, concerts)
    if (night) return goodnightLines({ books, today, dogName, dartsDays })
    const r = readToday(books, today)
    const streak = readingStreak(books, undefined, streakDays, holiday)
    return [eveningLine(r), nudgeLine(r, streak.current)].filter((x): x is string => !!x)
  }, [part, night, books, today, streakDays, dogName, dartsDays, holiday, concerts])

  return (
    <section className={`day-strip ${part}`} aria-label={part === 'morning' ? 'This morning' : 'This evening'}>
      <div className="day-strip-text">
        <p className="day-strip-hello">
          {part === 'morning' ? 'Good morning ☀️' : night ? 'Goodnight 🌙' : 'Good evening 🌙'}
          {night && onOpenNight && (
            <>
              {' '}
              <button type="button" className="link-btn day-strip-night" onClick={onOpenNight}>
                Night →
              </button>
            </>
          )}
        </p>
        {lines.map((l) => (
          <p key={l} className="small-text">
            {l}
          </p>
        ))}
      </div>
      {rings.length > 0 && <ChallengeRings rings={rings} year={year} onGo={(id) => onOpenChallenges?.(id as ChallengeSection)} />}
    </section>
  )
}
