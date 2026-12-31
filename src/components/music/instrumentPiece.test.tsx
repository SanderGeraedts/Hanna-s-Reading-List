import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { YearMusic } from '#/lib/garden/music'
import type { Instrument } from '#/lib/music/instruments'

/** The instruments' pictures on the stage (T-0282, D-0171): a plain shape first, and only what is near sight is fetched. */

let asked: { src: string; onload?: () => void; onerror?: () => void }[] = []
let see: (() => void) | null = null
let root: Element | null | undefined
let watched: Element[] = []
beforeEach(() => {
  vi.resetModules()
  asked = []
  see = null
  watched = []
  vi.stubGlobal(
    'Image',
    class {
      src = ''
      onload?: () => void
      onerror?: () => void
      constructor() {
        asked.push(this)
      }
    },
  )
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(tell: (e: { isIntersecting: boolean }[]) => void, how: { root: Element | null }) {
        root = how.root
        see = () => tell([{ isIntersecting: true }])
      }
      own: Element[] = []
      observe(el: Element) {
        this.own.push(el)
        watched.push(el)
      }
      disconnect() {
        watched = watched.filter((el) => !this.own.includes(el))
      }
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const player = (id: string, instrument: Instrument, family: string) => ({ id, series: id, day: '2026-05-01', genre: null, instrument, family })
const music = { year: 2026, bandstand: null, practiceDays: 0, her: 'oboe', musicians: [player('a', 'violin', 'strings'), player('b', 'violin', 'strings'), player('c', 'tuba', 'brass')] } as unknown as YearMusic
const files = () => asked.map((i) => i.src.replace(/.*\/|\?.*/g, '')).sort()

describe('the instruments on the stage', () => {
  it('fetches nothing until the stage is near sight, and then each kind that stands there once', async () => {
    const { ConcertSlide } = await import('./ConcertSlides')
    const { container } = render(<ConcertSlide music={music} />)
    expect(asked).toHaveLength(0)
    expect(container.querySelectorAll('.instrument-plain')).toHaveLength(4)
    act(() => see!())
    expect(files()).toEqual(['oboe.webp', 'tuba.webp', 'violin.webp'])
  })

  it('watches a stage that only appears later: an earlier year after an empty one, or the first musician joining', async () => {
    const { ConcertSlide } = await import('./ConcertSlides')
    const empty = { ...music, year: 2027, musicians: [] } as YearMusic
    const { container, rerender, unmount } = render(<ConcertSlide music={empty} />)
    expect([container.innerHTML, watched.length]).toEqual(['', 0])
    rerender(<ConcertSlide music={music} />)
    // still only near sight
    expect([watched, asked.length]).toEqual([[container.querySelector('.concert-slide')], 0])
    // away again before it was seen: nothing is watched, and back it starts anew
    rerender(<ConcertSlide music={empty} />)
    expect(watched).toEqual([])
    rerender(<ConcertSlide music={{ ...empty, musicians: music.musicians.slice(0, 1) }} />)
    expect(watched).toEqual([container.querySelector('.concert-slide')])
    act(() => see!())
    expect(files()).toEqual(['oboe.webp', 'violin.webp'])
    expect(watched).toEqual([])
    unmount()
  })

  it('watches the page it scrolls in, but the window in the wrap-up story that lies over the page', async () => {
    const { ConcertSlide } = await import('./ConcertSlides')
    const { container } = render(<div className="dashboard"><ConcertSlide music={music} /></div>)
    expect(root).toBe(container.querySelector('.dashboard'))
    render(<div className="dashboard"><div className="story-backdrop"><ConcertSlide music={music} /></div></div>)
    expect(root).toBeNull()
  })

  it('shows the plain shape until the picture is in, and keeps it when the picture fails', async () => {
    const { ConcertSlide } = await import('./ConcertSlides')
    const { container } = render(<ConcertSlide music={music} />)
    act(() => see!())
    const one = (id: string) => container.querySelector(`[data-instrument="${id}"]`)!
    act(() => {
      asked.find((i) => i.src.includes('oboe'))!.onload!()
      asked.find((i) => i.src.includes('tuba'))!.onerror!()
    })
    expect(one('oboe').querySelector('.instrument-plain')).toBeNull()
    expect(one('oboe').querySelector('image')?.getAttribute('href')).toContain('/instruments/oboe.webp')
    expect(one('tuba').querySelector('image')).toBeNull()
    expect(one('tuba').querySelector('.instrument-plain')?.getAttribute('d')).toMatch(/^M/)
    // the ribbon hangs there either way
    expect(container.querySelectorAll('.concert-ribbon')).toHaveLength(4)
  })

  it('has a smaller ribbon on the oboe and the clarinet, also when one of them is hers', async () => {
    const { ribbonSize } = await import('./ConcertInstruments')
    const { INSTRUMENT_NAMES } = await import('#/lib/music/instruments')
    for (const her of [true, false])
      for (const id of Object.keys(INSTRUMENT_NAMES) as Instrument[]) expect(ribbonSize(id, her) / ribbonSize('violin', her), id).toBeCloseTo(id === 'oboe' || id === 'clarinet' ? 0.62 : 1)
  })

  it('leaves the share copy’s pictures for the tap on Share, with the plain shape just before them', async () => {
    const { NightInstrumentIcon } = await import('./NightStage')
    const { withPieces } = await import('#/lib/night/nightShare')
    const { container } = render(<svg><NightInstrumentIcon id="harp" share /></svg>)
    expect(asked).toHaveLength(0)
    const svg = container.querySelector('svg')!
    const src = svg.querySelector('image')!.getAttribute('data-src')!
    const with_ = withPieces(svg, new Map([[src, 'data:image/webp;base64,x']]))
    expect([with_.querySelectorAll('.instrument-plain').length, with_.querySelector('image')?.getAttribute('href')]).toEqual([0, 'data:image/webp;base64,x'])
    const without = withPieces(svg, new Map())
    expect([without.querySelectorAll('.instrument-plain').length, without.querySelectorAll('image').length]).toEqual([1, 0])
  })
})
