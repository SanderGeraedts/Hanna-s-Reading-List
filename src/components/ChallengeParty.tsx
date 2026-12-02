import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { partyItems, partyNow } from '#/lib/challengeParty'
import type { PartyItem } from '#/lib/challengeParty'
import { confetti } from './Confetti'

const partyKey = (accountId: string | null) => `hannas-reading-list:challenge-party:${accountId ?? 'local'}`

/**
 * A full bingo card or a finished alphabet: a big burst of confetti and a
 * line saying a fresh one has started (Hanna, 29 Nov 2026). Once per device.
 */
export function ChallengeParty({ books, accountId, swaps }: { books: Book[]; accountId: string | null; swaps?: ReadonlyMap<string, string> }) {
  const items = useMemo(() => partyItems(books, undefined, swaps), [books, swaps])
  const [show, setShow] = useState<PartyItem[]>([])
  const key = partyKey(accountId)
  useEffect(() => {
    let seen: string[] | null = null
    try {
      const raw = localStorage.getItem(key)
      seen = raw ? (JSON.parse(raw) as string[]) : null
    } catch {
      return
    }
    const now = partyNow(items, Array.isArray(seen) ? seen : null)
    try {
      localStorage.setItem(key, JSON.stringify(now.remember))
    } catch {
      // storage blocked: no party, rather than the same one every visit
      return
    }
    if (now.show.length) {
      setShow((old) => [...old, ...now.show.filter((i) => !old.some((o) => o.id === i.id))])
      confetti({ gold: true })
    }
  }, [items, key])
  if (show.length === 0) return null
  return (
    <div className="challenge-party" role="status">
      {show.map((i) => (
        <p key={i.id}>
          <span aria-hidden>🎉 </span>
          {i.text}
        </p>
      ))}
      <button type="button" className="btn small primary" onClick={() => setShow([])}>
        Yay!
      </button>
    </div>
  )
}
