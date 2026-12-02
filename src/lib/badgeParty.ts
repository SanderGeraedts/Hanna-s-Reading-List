import type { Badge } from './badges'

/**
 * Earning a badge (Hanna, 2 Dec 2026): the medal flies onto the screen with a little confetti,
 * then settles on the Badges block; silver and gold get a bigger party. Each device remembers
 * which badges it has partied for. The first time a device runs this (also right after this
 * update, since it has a key of its own) it only records what is earned already, so there is
 * no wave of old confetti.
 */

export const badgePartyKey = (accountId: string | null) => `hannas-reading-list:badge-party:${accountId ?? 'local'}`

/** at most this many parties in a row; the rest are simply remembered */
export const MAX_PARTIES = 3

export interface BadgePartyNow {
  /** the badges to party for now, in the order they were earned */
  show: Badge[]
  /** the ids this device remembers from now on */
  remember: string[]
}

/**
 * @param earned every badge earned now
 * @param seen the ids this device has partied for already, or null on its first run
 */
export function badgePartyNow(earned: readonly Badge[], seen: readonly string[] | null): BadgePartyNow {
  // a badge that stops being earned (a book removed) stays remembered, so earning it again is quiet
  const remember = [...new Set([...(seen ?? []), ...earned.filter((b) => b.earned).map((b) => b.id)])].sort()
  if (seen === null) return { show: [], remember }
  const known = new Set(seen)
  const show = earned
    .filter((b) => b.earned && !known.has(b.id))
    .sort((a, b) => (a.on ?? '').localeCompare(b.on ?? ''))
    .slice(-MAX_PARTIES)
  return { show, remember }
}

/** Silver and gold get the bigger party. */
export const bigParty = (b: Pick<Badge, 'tier'>) => b.tier === 'silver' || b.tier === 'gold'

/** The line over the medal: "Secret badge unlocked!", "Gold badge unlocked!". */
export function partyLine(b: Pick<Badge, 'tier' | 'secret' | 'id'>): string {
  if (b.secret) return 'Secret badge unlocked!'
  if (b.id.startsWith('own:')) return 'Your own badge!'
  return `${b.tier[0].toUpperCase()}${b.tier.slice(1)} badge unlocked!`
}
