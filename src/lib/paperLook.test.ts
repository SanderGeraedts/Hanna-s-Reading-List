import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_LAYOUT } from './dashboardLayout'
import { CANDLE_PREVIEW_KEY, candlePreview, previewClockScript } from './devPreview'
import { BLOCK_TINT, candleOn } from './paperLook'

describe('candlelight (T-0275, Hanna 28 December 2026: when it gets dark)', () => {
  const winter = (t: string) => new Date(`2026-12-28T${t}+01:00`)
  const summer = (t: string) => new Date(`2026-06-21T${t}+02:00`)

  it('follows the season: from sunset to sunrise', () => {
    expect([winter('08:00'), winter('12:00'), winter('16:20'), winter('16:50'), winter('23:59')].map((d) => candleOn(d, false))).toEqual([true, false, false, true, true])
    expect([summer('00:01'), summer('04:00'), summer('06:59'), summer('17:00'), summer('21:45'), summer('22:20')].map((d) => candleOn(d, false))).toEqual([true, true, false, false, false, true])
  })
  it('is there at noon in night mode', () => expect(candleOn(winter('12:00'), true)).toBe(true))
  it('a preview wins over the clock and over night mode', () => {
    expect(candleOn(winter('12:00'), false, 'candle')).toBe(true)
    expect(candleOn(winter('23:00'), true, 'cream')).toBe(false)
  })
})

describe('?preview=candle and ?preview=cream', () => {
  const open = (search: string) => {
    window.history.replaceState(null, '', `/${search}`)
    // the page's own inline script
    new Function(previewClockScript())()
  }
  afterEach(() => {
    window.history.replaceState(null, '', '/')
    localStorage.clear()
  })
  it('stay until ?preview=off, and leave the clock alone', () => {
    const RealDate = Date
    open('?preview=candle')
    expect(candlePreview()).toBe('candle')
    open('')
    expect(candlePreview()).toBe('candle')
    open('?preview=cream')
    expect(candlePreview()).toBe('cream')
    expect(Date).toBe(RealDate)
    open('?preview=off')
    expect(localStorage.getItem(CANDLE_PREVIEW_KEY)).toBeNull()
    expect(candlePreview()).toBeNull()
  })
})

it('every kind of card on the dashboard has its pastel', () => {
  for (const id of Object.values(DEFAULT_LAYOUT.sections).flat(2)) expect(BLOCK_TINT[id], id).toBeTruthy()
})
