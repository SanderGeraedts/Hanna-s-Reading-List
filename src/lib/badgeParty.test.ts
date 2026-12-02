import { describe, expect, it } from 'vitest'
import type { Badge } from './badges'
import { MAX_PARTIES, badgePartyKey, badgePartyNow, bigParty, partyLine } from './badgeParty'

const badge = (id: string, on: string, extra: Partial<Badge> = {}): Badge => ({ id, icon: '📚', name: id, how: 'Do it', earned: true, on, tier: 'bronze', ...extra })

describe('the badge party (Hanna, 2 Dec 2026)', () => {
  const earned = [badge('books-1', '2026-01-02'), badge('books-5', '2026-03-02', { tier: 'silver' })]

  it('records everything and parties for nothing on a device’s first look (also right after the update)', () => {
    const now = badgePartyNow(earned, null)
    expect(now.show).toEqual([])
    expect(now.remember).toEqual(['books-1', 'books-5'])
  })

  it('parties once for a newly earned badge, then remembers it', () => {
    const now = badgePartyNow(earned, ['books-1'])
    expect(now.show.map((b) => b.id)).toEqual(['books-5'])
    expect(now.remember).toEqual(['books-1', 'books-5'])
    expect(badgePartyNow(earned, now.remember).show).toEqual([])
  })

  it('keeps a badge remembered after it stops being earned, so earning it again is quiet', () => {
    const now = badgePartyNow([earned[0]], ['books-1', 'books-5'])
    expect(now.remember).toContain('books-5')
    expect(badgePartyNow(earned, now.remember).show).toEqual([])
  })

  it('parties for at most three in a row, the newest three, in the order they were earned', () => {
    const many = [1, 2, 3, 4, 5].map((n) => badge(`b-${n}`, `2026-0${n}-01`))
    const now = badgePartyNow(many, [])
    expect(now.show.map((b) => b.id)).toEqual(['b-3', 'b-4', 'b-5'])
    expect(now.show).toHaveLength(MAX_PARTIES)
    expect(now.remember).toHaveLength(5)
  })

  it('ignores badges that are not earned', () => {
    expect(badgePartyNow([badge('x', '2026-01-01', { earned: false })], []).show).toEqual([])
  })

  it('gives silver and gold the bigger party', () => {
    expect(bigParty({ tier: 'bronze' })).toBe(false)
    expect(bigParty({ tier: 'silver' })).toBe(true)
    expect(bigParty({ tier: 'gold' })).toBe(true)
  })

  it('says what kind of badge it is', () => {
    expect(partyLine({ id: 'books-5', tier: 'silver' })).toBe('Silver badge unlocked!')
    expect(partyLine({ id: 'dusty', tier: 'gold', secret: true })).toBe('Secret badge unlocked!')
    expect(partyLine({ id: 'own:c1', tier: 'gold' })).toBe('Your own badge!')
  })

  it('has a key of its own per account, not the old toast key', () => {
    expect(badgePartyKey(null)).toBe('hannas-reading-list:badge-party:local')
    expect(badgePartyKey('u1')).toBe('hannas-reading-list:badge-party:u1')
  })
})
