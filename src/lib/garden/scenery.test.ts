import { describe, expect, it } from 'vitest'
import { ITEM_IDS } from './numbers'
import { SCENERY, SCENERY_IDS, arrivalLines, isSceneryId, readingSoFar, sceneryFor, scenerySpec } from './scenery'

/**
 * The scenery that arrives with her reading (D-0083 §2). It is never bought
 * and never placed: it turns up, and then it stays.
 */

describe('scenery arrives with her reading', () => {
  it('gives a brand new reader an empty garden to fill', () => {
    expect(sceneryFor(readingSoFar(0, 0))).toEqual([])
  })

  it('puts up a fence once she has finished twelve books', () => {
    expect(sceneryFor(readingSoFar(11, 11))).not.toContain('fence')
    expect(sceneryFor(readingSoFar(12, 12))).toContain('fence')
  })

  it('leaves out the hedge: on the map it is always there (T-0288)', () => {
    expect(SCENERY_IDS as readonly string[]).not.toContain('hedge')
    // also on a device that once noted it
    expect(isSceneryId('hedge')).toBe(false)
  })

  it('calls the stones "Garden stones", not stepping stones, and keeps their id (T-0147)', () => {
    const stones = scenerySpec('stones')
    expect(stones?.name).toBe('Garden stones')
    expect(stones?.line.toLowerCase()).not.toContain('stepping')
  })

  it('lays garden stones for the days she reads, not the books she finishes', () => {
    // a long slow book: no finishes at all, but she has read on 25 days
    expect(sceneryFor(readingSoFar(0, 25))).toEqual(['stones'])
  })

  it('never takes a piece away again once it has arrived', () => {
    const early = sceneryFor(readingSoFar(12, 30))
    const later = sceneryFor(readingSoFar(60, 200))
    for (const id of early) expect(later).toContain(id)
  })

  it('has everything by the time she is a long way in', () => {
    expect(sceneryFor(readingSoFar(60, 120))).toEqual([...SCENERY_IDS])
  })

  it('is between five and seven pieces, each with its own line', () => {
    expect(SCENERY.length).toBeGreaterThanOrEqual(5)
    expect(SCENERY.length).toBeLessThanOrEqual(7)
    for (const s of SCENERY) {
      expect(s.line.endsWith('.')).toBe(true)
      expect(s.books + s.days).toBeGreaterThan(0)
    }
  })

  it('never shares an id with a garden item she places herself (D-0052)', () => {
    for (const id of SCENERY_IDS) expect(ITEM_IDS as readonly string[]).not.toContain(id)
  })
})

describe('saying that something has arrived', () => {
  it('says nothing at all when nothing has arrived', () => {
    expect(arrivalLines([])).toBe('')
  })

  it('uses the piece’s own quiet line for one or two', () => {
    expect(arrivalLines(['shed'])).toBe(scenerySpec('shed').line)
    expect(arrivalLines(['stones', 'fence'])).toContain('fence')
  })

  it('counts them instead of listing them when a lot arrive at once', () => {
    expect(arrivalLines(['stones', 'fence', 'brook'])).toBe('3 new things have arrived in the garden.')
  })
})
