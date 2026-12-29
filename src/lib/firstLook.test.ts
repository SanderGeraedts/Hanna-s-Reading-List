import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ROOM_KEY, barColour, firstLookScript, setBarColour } from './firstLook'
import { candleOn } from './paperLook'

/** The page's look before the app has started: no paler page first in bed, no brown one by day. */

const html = document.documentElement
const NOON = '2026-12-29T12:00:00+01:00'
const NIGHT = '2026-12-29T23:00:00+01:00'
const run = (room: unknown, { at = NOON, darkPhone = false }: { at?: string; darkPhone?: boolean } = {}) => {
  vi.setSystemTime(new Date(at))
  localStorage.clear()
  document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.remove())
  if (room !== undefined) localStorage.setItem(ROOM_KEY, typeof room === 'string' ? room : JSON.stringify(room))
  vi.stubGlobal('matchMedia', () => ({ matches: darkPhone }))
  new Function(firstLookScript())()
  return [html.dataset.night, html.dataset.wallpaper, html.dataset.candle, document.querySelector<HTMLMetaElement>('meta[name=theme-color]')?.content]
}
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  for (const k of ['night', 'wallpaper', 'candle']) delete html.dataset[k]
  document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.remove())
})

describe('the first moment', () => {
  it('is the look this browser kept: day, candlelight, midnight, night mode', () => {
    expect(run(undefined)).toEqual(['off', 'lavender', 'off', barColour(false, false, false)])
    expect(run({ night: 'off' }, { at: NIGHT, darkPhone: true })).toEqual(['off', 'lavender', 'on', barColour(false, false, true)])
    expect(run({ night: 'off', wallpaper: 'midnight' })).toEqual(['off', 'midnight', 'off', barColour(false, true, false)])
    expect(run({ night: 'on' })).toEqual(['on', 'lavender', 'on', barColour(true, false, true)])
    expect(run({ night: 'phone' }, { darkPhone: true })[0]).toBe('on')
  })
  it('after sunset it is candlelight at once: last opened by day, and the first opening after an update (T-0290)', () => {
    const lit = ['off', 'lavender', 'on', barColour(false, false, true)]
    // nothing kept at all, and a room kept from before
    expect(run(undefined, { at: NIGHT })).toEqual(lit)
    expect(run({ night: 'off', theme: 'forest' }, { at: NIGHT })).toEqual(lit)
    expect(run({ wallpaper: 'midnight' }, { at: NIGHT })).toEqual(['off', 'midnight', 'on', barColour(false, true, true)])
    // the last state of an older version doesn't count, either way
    vi.setSystemTime(new Date(NIGHT))
    localStorage.setItem('hannas-reading-list:candle', 'off')
    new Function(firstLookScript())()
    expect(html.dataset.candle).toBe('on')
    vi.setSystemTime(new Date(NOON))
    localStorage.setItem('hannas-reading-list:candle', 'on')
    new Function(firstLookScript())()
    expect(html.dataset.candle).toBe('off')
  })
  it('says the same as the app, on ordinary days and on both clock changes', () => {
    for (const day of ['2026-12-29', '2027-03-27', '2027-03-28', '2027-06-21', '2027-10-30', '2027-10-31'])
      for (let h = 0; h < 24; h++) {
        const at = `${day}T${String(h).padStart(2, '0')}:30:00Z`
        expect(run({ night: 'off' }, { at })[2], at).toBe(candleOn(new Date(at), false) ? 'on' : 'off')
      }
  })
  it('stays small: it is in every page', () => expect(firstLookScript().length).toBeLessThan(1500))
  it('never fails on a broken saved room', () => {
    expect(run('{oops')).toEqual(['off', 'lavender', 'off', barColour(false, false, false)])
    expect(run('null')[1]).toBe('lavender')
  })
  it('leaves one theme-color, which the app then keeps up to date', () => {
    run({})
    setBarColour(barColour(true, false, true))
    const metas = document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')
    expect([...metas].map((m) => m.content)).toEqual(['#2a2230'])
  })
  it('the bar has the header’s own colour in every state (--header-fade)', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8')
    for (const n of [true, false]) for (const m of [true, false]) for (const c of [true, false]) {
      const v = parseInt(barColour(n, m, c).slice(1), 16)
      expect(css).toContain(`--header-fade: ${v >> 16}, ${(v >> 8) & 255}, ${v & 255};`)
    }
  })
})
