import { useMemo, useState } from 'react'
import { keptDaySet } from '#/lib/keptDays'
import type { Book } from '#/lib/library'
import type { OwnChallenge } from '#/lib/ownChallenges'
import type { Extras } from '#/lib/extras'
import { earnedNow } from '#/lib/treats'
import type { TreatLine } from './WaitingCard'

const seenKey = (accountId: string | null) => `hannas-reading-list:treats-seen:${accountId ?? 'local'}`

function readSeen(key: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/**
 * Treat yourself in "Waiting for you" (T-0139): one line per wishlist book or treat just
 * earned. "Nice" is remembered on this device, like new badges; "I had it" ticks the treat off.
 */
export function useTreatsWaiting({
  accountId,
  books,
  challenges,
  extras,
  onExtras,
  goals,
  onOpenWishlist,
}: {
  accountId: string | null
  books: Book[]
  challenges: OwnChallenge[]
  extras: Extras
  onExtras: (next: Extras) => void
  goals: Record<number, number>
  onOpenWishlist?: () => void
}): TreatLine[] {
  const key = seenKey(accountId)
  const [seen, setSeen] = useState(() => readSeen(key))
  const earned = useMemo(
    () => earnedNow(books, extras, { challenges, goals, kept: keptDaySet(extras.keptDays) }),
    [books, extras, challenges, goals],
  )
  const see = (k: string) => {
    // the newest 100 are plenty: an old key never comes back
    const next = [...seen.filter((x) => x !== k), k].slice(-100)
    setSeen(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* storage blocked: it stays put away for this visit */
    }
  }
  return earned
    .filter((e) => !seen.includes(e.key))
    .map(({ key: k, treat }) =>
      treat
        ? {
            key: k,
            text: `Treat earned: ${treat.text}`,
            action: {
              label: 'I had it',
              ariaLabel: `I had it: ${treat.text}`,
              onClick: () =>
                onExtras({
                  ...extras,
                  treats: (extras.treats ?? []).map((t) => (t.id === treat.id ? { ...t, had: (t.had ?? 0) + 1 } : t)),
                }),
            },
            niceLabel: `Nice: ${treat.text}`,
            onNice: () => see(k),
          }
        : {
            key: k,
            text: 'You earned a wishlist book!',
            ...(onOpenWishlist && { action: { label: 'Open the wishlist ›', onClick: onOpenWishlist } }),
            niceLabel: 'Nice: wishlist book',
            onNice: () => see(k),
          },
    )
}
