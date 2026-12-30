import { describe, expect, it } from 'vitest'
import { MOST_SEWN, SEWING, sewTimes, sewnText } from './sewing'

describe('sewing on', () => {
  it.each([1, 2, 5, MOST_SEWN])('%i squares share the two seconds, in order and half over each other', (n) => {
    const times = sewTimes(n)
    expect(times).toHaveLength(n)
    expect(times[0].delay).toBe(200)
    expect(times[n - 1].delay + times[n - 1].time).toBeCloseTo(SEWING, 5)
    for (let i = 1; i < n; i++) expect(times[i].delay - times[i - 1].delay).toBeCloseTo(times[i].time / 2, 5)
  })

  it('says what was sewn on', () => {
    expect(sewnText(['Circe'])).toBe('Circe is sewn on')
    expect(sewnText(['Circe', 'Dune', 'Emma'])).toBe('3 new squares are sewn on')
  })
})
