import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { readingStreak } from '#/lib/insights'
import { challengeRings } from '#/lib/challengeRings'
import type { OwnChallenge } from '#/lib/ownChallenges'
import { dayPart, eveningLine, morningPlan, nudgeLine, readToday } from '#/lib/dayPart'
import type { DayPart } from '#/lib/dayPart'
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

export function DayStrip({
  part,
  books,
  own = [],
  swaps,
  onOpenChallenges,
}: {
  part: DayPart
  books: Book[]
  own?: OwnChallenge[]
  swaps?: ReadonlyMap<string, string>
  onOpenChallenges?: (section: ChallengeSection) => void
}) {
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
    if (part === 'morning') {
      const plan = morningPlan(books)
      return plan ? [plan] : []
    }
    const r = readToday(books, today)
    const streak = readingStreak(books, undefined, streakDays, holiday)
    return [eveningLine(r), nudgeLine(r, streak.current)].filter((x): x is string => !!x)
  }, [part, books, today, streakDays, holiday])

  return (
    <section className={`day-strip ${part}`} aria-label={part === 'morning' ? 'This morning' : 'This evening'}>
      <div className="day-strip-text">
        <p className="day-strip-hello">{part === 'morning' ? 'Good morning ☀️' : 'Good evening 🌙'}</p>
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
