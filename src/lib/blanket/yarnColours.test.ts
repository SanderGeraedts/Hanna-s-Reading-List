import { describe, expect, it } from 'vitest'
import { PASTELS as SWEETS } from '../sweetShop'
import { BACKING, BACKING_UNDER_DARK, CREAM, PASTELS, contrast, hexOfLight, lightOf, luminance, patchColours, yarnColours } from './yarnColours'

const SNOW = '#fbfbff'
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

describe('yarnColours', () => {
  // the table in §2 of docs/task-notes/T-0293.md, with the white snowflake, ± 2 per channel
  it.each([
    ['red', '#d8433f', '#f2b04a', ['#f98684', '#f2b04a', '#d8433f', '#bc3531']],
    ['navy', '#24396b', '#7fa8dc', ['#486cc2', '#7fa8dc', '#24396b', '#172951']],
    ['almost black', '#1b1c26', '#8a2f3c', ['#737695', '#8a2f3c', '#1b1c26', '#323344']],
    ['pale pink', '#efc9cf', '#c98fa6', ['#b37f93', '#c98fa6', '#efc9cf', '#eaafb9']],
    ['cream', '#f0e6d2', '#7f9c86', ['#677e6c', '#7f9c86', '#f0e6d2', '#dacbaa']],
    ['black, no second', '#000000', undefined, ['#747474', '#8f8f8f', '#1e1e1e', '#3c3b3b']],
    ['navy, no second', '#24396b', undefined, ['#486cc2', '#929cb5', '#24396b', '#172951']],
    ['teal, no second', '#2f8f9d', undefined, ['#87b2b9', '#97c7ce', '#2f8f9d', '#1b636d']],
    ['mint, no second', '#b8e0d2', undefined, ['#5d716a', '#789289', '#b8e0d2', '#9dd8c4']],
    ['white, no second', '#ffffff', undefined, ['#828282', '#9a9a9a', '#ededed', '#cdcccc']],
    ['red, second too alike', '#d8433f', '#dc4a44', ['#e67d7a', '#eca19f', '#d8433f', '#bc3531']],
  ])('%s', (_name, color, accent, expected) => {
    const { rings } = yarnColours({ id: 'a', color, accent }, SNOW)
    rings.forEach((hex, r) => {
      const [got, want] = [channels(hex), channels(expected[r])]
      for (let c = 0; c < 3; c++) expect(Math.abs(got[c] - want[c]), `ring ${r + 1}: ${hex} for ${expected[r]}`).toBeLessThanOrEqual(2)
    })
  })

  it('uses the second colour, then a pastel, when the main one is no colour', () => {
    expect(yarnColours({ id: 'a', color: 'red', accent: '#2f8f9d' }).main).toBe('#2f8f9d')
    expect(PASTELS).toEqual(SWEETS)
    expect(PASTELS).toContain(yarnColours({ id: 'a' }).main)
    expect(yarnColours({ id: 'a' })).toEqual(yarnColours({ id: 'a', color: '', accent: 'x' }))
  })

  it('keeps every ring apart from the cream and the holes visible', () => {
    for (const color of ['#ffffff', '#f0e6d2', '#f7f0dc', '#fde2a7', '#efe4cd']) {
      const { rings } = yarnColours({ id: 'a', color }, SNOW)
      expect(contrast(rings[3], CREAM)).toBeGreaterThanOrEqual(1.25)
    }
    expect(yarnColours({ id: 'a', color: '#1b1c26' }).backing).toBe(BACKING_UNDER_DARK)
    expect(yarnColours({ id: 'a', color: '#d8433f' }).backing).toBe(BACKING)
  })

  it("a day's patch is one colour, a step lighter and a step darker, round a cream middle", () => {
    const { rings } = patchColours('#c96a6c')
    expect([rings[0], rings[2]]).toEqual([CREAM, '#c96a6c'])
    expect(luminance(rings[1])).toBeGreaterThan(luminance(rings[2]))
    expect(luminance(rings[3])).toBeLessThan(luminance(rings[2]))
  })

  it('goes to linear light and back', () => {
    for (const hex of ['#000000', '#ffffff', '#1b1c26', '#d8433f']) expect(hexOfLight(lightOf(hex))).toBe(hex)
    expect(luminance('#ffffff')).toBeCloseTo(1, 5)
  })
})
