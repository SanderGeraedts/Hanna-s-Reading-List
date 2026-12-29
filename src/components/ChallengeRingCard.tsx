import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { challengeRings } from '#/lib/challengeRings'
import type { ChallengeSection } from './ChallengesPage'
import { ChallengeRings } from './ChallengeRings'
import { OpenLink } from './OpenLink'

const WHAT = {
  bingo: { title: 'Book bingo', counts: 'squares' },
  alphabet: { title: 'A–Z challenge', counts: 'letters' },
} as const

/**
 * Book bingo and the A–Z challenge as two small blocks in Fun & extras (Hanna, 28 December 2026:
 * their rings left the greeting card, T-0275): the ring, the count, and "Open ›" to the challenge
 * itself on the Challenges page. The count is the same one the Challenges page shows.
 */
export function ChallengeRingCard({ id, books, swaps, onOpen }: { id: keyof typeof WHAT; books: Book[]; swaps?: ReadonlyMap<string, string>; onOpen?: (section: ChallengeSection) => void }) {
  const today = localDay()
  const year = Number(today.slice(0, 4))
  const rings = useMemo(() => challengeRings({ books, year, goal: null, swaps, today }).filter((r) => r.id === id), [books, year, swaps, today, id])
  const { title, counts } = WHAT[id]
  const ring = rings[0]
  return (
    <section className="dash-card ring-card" aria-labelledby={`${id}-ring-title`}>
      <div className="dash-card-head">
        <h2 id={`${id}-ring-title`}>{title}</h2>
        <OpenLink onOpen={onOpen && (() => onOpen(id))} label={title} />
      </div>
      {ring ? (
        <div className="ring-card-body">
          <ChallengeRings rings={rings} year={year} onGo={() => onOpen?.(id)} />
          <p>
            <strong>{ring.done}</strong> of {ring.goal} {counts}
            {ring.complete && ' 🎉'}
          </p>
        </div>
      ) : (
        <p className="muted small-text">No {counts} yet this year.</p>
      )}
    </section>
  )
}
