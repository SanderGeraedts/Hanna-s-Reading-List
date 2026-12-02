import { describe, expect, it } from 'vitest'
import type { Badge } from './badges'
import { almostThere, leftText } from './almostThere'

const badge = (id: string, done: number, goal: number, extra: Partial<Badge> = {}): Badge => ({
  id,
  icon: '📚',
  name: id,
  how: 'Do it',
  earned: false,
  progress: { done, goal },
  tier: 'silver',
  ...extra,
})

describe('Almost there (Hanna, 2 Dec 2026)', () => {
  it('lists the three closest locked badges, closest first, with what is left', () => {
    const all = [
      badge('books-50', 48, 50),
      badge('pages-1000', 500, 1000),
      badge('streak-7', 6, 7),
      badge('countries-10', 9, 10),
      badge('genres-5', 1, 5),
    ]
    const list = almostThere(all)
    expect(list.map((a) => a.badge.id)).toEqual(['books-50', 'countries-10', 'streak-7'])
    expect(list.map((a) => a.text)).toEqual(['2 more books', '1 more country', '1 more day in a row'])
  })

  it('never shows earned, secret, untouched or step-less badges', () => {
    const all = [
      badge('books-5', 5, 5, { earned: true }),
      badge('spice-5', 4, 5, { secret: true }),
      badge('books-10', 0, 10),
      { ...badge('winter-warmer', 0, 1), progress: undefined },
    ]
    expect(almostThere(all)).toEqual([])
  })

  it('on a tie, the one with fewer left comes first', () => {
    const list = almostThere([badge('pages-1000', 500, 1000), badge('books-10', 5, 10)])
    expect(list.map((a) => a.badge.id)).toEqual(['books-10', 'pages-1000'])
    expect(list[1].text).toBe('500 more pages')
  })

  it('says "N to go" for a family it has no word for', () => {
    expect(leftText(badge('darts-thing-3', 1, 3), 2)).toBe('2 to go')
    expect(leftText(badge('pages-25000', 1, 25_000), 12_000)).toBe('12,000 more pages')
    expect(leftText(badge('bingo-3', 1, 3), 1)).toBe('1 more bingo card')
  })
})
